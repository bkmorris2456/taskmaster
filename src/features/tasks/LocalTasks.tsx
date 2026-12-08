import { captureTaskExit, useTaskMotion } from './useTaskMotion';
import type { ReactNode } from 'react';
import { QuickAdd } from './QuickAdd';
import { TaskDialog } from './TaskDialog';
import type { RecurrenceSeries } from '../../domain/recurrence';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useBlocker } from 'react-router';
import type { TaskRepository } from '../../data/local/taskRepository';
import type { Category, Group } from '../../domain/organization';
import { CategoryTree } from '../views/CategoryTree';
import { DateGroups } from '../views/DateGroups';
import { OrganizationForm } from './OrganizationForm';
import { OrganizationRepository } from '../../data/local/organizationRepository';
import { useTaskQuery } from '../query/useTaskQuery';
import { QueryControls } from '../query/QueryControls';
import { CompletionHistory } from './CompletionHistory';
import type { Task, TaskInput } from '../../domain/task';
import { persistenceMessage } from '../../domain/task';
import { EmptyState } from '../../components/EmptyState';
import { TaskForm } from './TaskForm';
import { TaskRow } from './TaskRow';
import type { TaskAction } from './TaskRow';
import { useWorkspace } from './useWorkspace';

export function LocalTasks({
  repository,
  kind = 'list',
  navigation,
}: {
  repository: TaskRepository;
  navigation: ReactNode;
  kind?: 'list' | 'categories' | 'date';
}) {
  const organizationRepository = new OrganizationRepository(
    repository.db,
    repository.ownerId,
  );

  const [createTarget, setCreateTarget] = useState<{
    categoryId: string | null;
    groupId: string | null;
  } | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorGeneration, setEditorGeneration] = useState(0);
  const [dialogTrigger, setDialogTrigger] = useState<HTMLElement | null>(null);
  const [organizationEditor, setOrganizationEditor] = useState<
    | { kind: 'create-category' }
    | { kind: 'create-group'; parent: Category }
    | { kind: 'rename-category'; row: Category }
    | { kind: 'rename-group'; row: Group }
    | null
  >(null);
  const [organizationGeneration, setOrganizationGeneration] = useState(0);
  const [editingSeries, setEditingSeries] = useState<
    RecurrenceSeries | undefined
  >();
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [retry, setRetry] = useState(0);
  const state = useWorkspace(repository, retry);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState({ text: '', visible: false });
  const [undo, setUndo] = useState<{ task: Task; available: boolean } | null>(
    null,
  );
  const [dirty, setDirty] = useState(false);
  const drafts = useRef(new Set<string>());
  const listRef = useRef<HTMLDivElement>(null);
  const listFallback = useCallback(() => listRef.current, []);
  const markDirty = useCallback((key: string, value: boolean) => {
    if (value) drafts.current.add(key);
    else drafts.current.delete(key);
    setDirty(drafts.current.size > 0);
  }, []);
  const quickDirty = useCallback(
    (value: boolean) => markDirty('quick-add', value),
    [markDirty],
  );
  const editDirty = useCallback(
    (value: boolean) => markDirty('edit', value),
    [markDirty],
  );
  const organizationDirty = useCallback(
    (value: boolean) => markDirty('organization', value),
    [markDirty],
  );
  const [previousKind, setPreviousKind] = useState(kind);
  if (previousKind !== kind) {
    setPreviousKind(kind);
    setDeleted(false);
    setOrganizationEditor(null);
    setEditorOpen(false);
    setEditing(null);
    setCreateTarget(null);
    setUndo(null);
    setNotice({ text: '', visible: false });
    setError(null);
  }
  const scrollPositions = useRef<Partial<Record<typeof kind, number>>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const pane = scrollRef.current;
    if (pane) pane.scrollTop = scrollPositions.current[kind] ?? 0;
  }, [kind]);

  const blocker = useBlocker(dirty || busy);
  useEffect(() => {
    if (blocker.state === 'blocked') {
      if (
        !busyRef.current &&
        window.confirm('Leave this view and discard unsaved drafts?')
      )
        blocker.proceed();
      else blocker.reset();
    }
  }, [blocker]);
  useEffect(() => {
    if (!dirty && !busy) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty, busy]);
  // Do not let a service-worker update reload over drafts or an in-flight write.
  useEffect(() => {
    const preventUpdate = (event: Event) => {
      if (dirty || busyRef.current) event.preventDefault();
    };
    window.addEventListener('taskmaster:before-update', preventUpdate);
    return () =>
      window.removeEventListener('taskmaster:before-update', preventUpdate);
  }, [dirty]);

  async function run(
    operation: () => Promise<unknown>,
    message: string,
  ): Promise<boolean> {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice((previous) => ({ ...previous, visible: false }));
    try {
      await operation();
      setNotice({ text: message, visible: true });
      return true;
    } catch (failure) {
      setError(persistenceMessage(failure));
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const snapshot = state.kind === 'ready' ? state.value : null;
  const animateChange = useTaskMotion(listRef, snapshot?.tasks, kind);

  function createTask(input: TaskInput) {
    return run(async () => {
      animateChange(await repository.create(input), 'enter');
    }, 'Task saved locally.');
  }

  async function act(task: Task, action: TaskAction) {
    if (
      action === 'reopenStandalone' &&
      !window.confirm(
        'Reopen this historical occurrence as a standalone task? The current recurring series will continue unchanged.',
      )
    )
      return false;

    const frame = captureTaskExit(listRef.current, task.id);
    const saved = await run(
      async () => {
        const updated = await repository[action](task);
        animateChange(
          updated,
          action === 'delete'
            ? 'exit'
            : action === 'complete'
              ? 'toggle'
              : 'enter',
          frame,
        );
        if (action === 'complete') setUndo({ task: updated, available: true });
        if (action === 'reopen' && undo?.task.id === task.id)
          setUndo({ ...undo, available: false });
      },
      action === 'delete'
        ? 'Task deleted. You can restore it from Deleted.'
        : action === 'complete'
          ? 'Task completed. Undo is available.'
          : action === 'restore'
            ? 'Task restored.'
            : 'Task reopened.',
    );
    if (saved) listRef.current?.focus({ preventScroll: true });
    return saved;
  }

  const { query, change, tasks, issue, preferenceNotice, status, calendar } =
    useTaskQuery(
      `taskmaster:preferences:${repository.db.name}:${repository.ownerId}:${kind}:v1`,
      snapshot,
      kind === 'date',
      deleted,
    );
  const dateMode = query.dateMode;
  const visibleCount =
    kind === 'date' && dateMode === 'completed' && !deleted
      ? tasks.filter((task) => task.completed).length
      : tasks.length;
  const view = deleted ? 'deleted' : status;

  function startEdit(task: Task, trigger: HTMLButtonElement) {
    setDialogTrigger(trigger);
    setError(null);
    setEditingSeries(snapshot?.series.find((row) => row.id === task.seriesId));
    setCreateTarget(null);
    setEditing(task);
    setEditorGeneration((value) => value + 1);
    setEditorOpen(true);
  }
  function renderRows(items: Task[]) {
    return items.length ? (
      <ul className="task-list">
        {items.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            busy={busy}
            act={act}
            startEdit={startEdit}
            series={snapshot?.series.find((row) => row.id === task.seriesId)}
          />
        ))}
      </ul>
    ) : (
      <p className="px-4 py-3 text-xs text-muted">No tasks here.</p>
    );
  }
  function addTask(
    categoryId: string | null,
    groupId: string | null,
    trigger: HTMLButtonElement,
  ) {
    setDialogTrigger(trigger);
    setError(null);
    setEditing(null);
    setCreateTarget({ categoryId, groupId });
    setEditorGeneration((value) => value + 1);
    setEditorOpen(true);
  }

  function cancelTaskEditor() {
    if (
      busyRef.current ||
      (drafts.current.has('edit') &&
        !window.confirm('Discard this unsaved draft?'))
    )
      return;
    setEditorOpen(false);
    editDirty(false);
    setError(null);
  }

  function selectStatus(mode: typeof view) {
    setDeleted(mode === 'deleted');
    if (mode !== 'deleted')
      change({ ...query, status: mode, statusExplicit: true });
  }
  function manage(
    entityKind: 'category' | 'group',
    row: Category | Group,
    action: 'rename' | 'delete' | 'create-group',
  ) {
    if (action === 'delete') {
      if (
        window.confirm(
          `Delete ${entityKind} “${row.name}”? Tasks and completion history will be preserved; assignments will be removed.`,
        )
      ) {
        void run(async () => {
          if (entityKind === 'category')
            await organizationRepository.deleteCategory(row);
          else if ('categoryId' in row)
            await organizationRepository.deleteGroup(row);
        }, 'Organization deleted. Tasks were preserved.');
      }
      return;
    }
    if (
      drafts.current.has('organization') &&
      !window.confirm('Discard this unsaved organizational name?')
    )
      return;
    setOrganizationGeneration((value) => value + 1);
    if (action === 'create-group')
      setOrganizationEditor({ kind: 'create-group', parent: row });
    else if (entityKind === 'category')
      setOrganizationEditor({ kind: 'rename-category', row });
    else if ('categoryId' in row)
      setOrganizationEditor({ kind: 'rename-group', row });
  }

  return (
    <div className="text-sm">
      <QuickAdd
        view={kind}
        busy={busy || !snapshot}
        dirtyChanged={quickDirty}
        save={(title) => createTask({ title })}
      />
      {navigation}
      <section
        className="workspace-panel task-workspace"
        aria-label="Local tasks"
      >
        <QueryControls
          kind={kind}
          query={query}
          change={change}
          categories={snapshot?.categories ?? []}
          groups={snapshot?.groups ?? []}
          view={view}
          busy={busy}
          selectStatus={selectStatus}
          createWithDetails={(trigger) => addTask(null, null, trigger)}
          canCreate={Boolean(snapshot)}
        />
        <p
          role="status"
          aria-label="Matching task count"
          className="task-count"
        >
          {visibleCount} {visibleCount === 1 ? 'task' : 'tasks'}
        </p>
        {kind === 'date' && (
          <div className="px-4 pt-3 sm:px-6">
            <label className="block text-xs text-muted">
              Group dates by
              <select
                aria-label="Group dates by"
                className="field ml-2 max-w-full"
                value={dateMode}
                disabled={busy}
                onChange={(event) => {
                  const value = event.target.value;
                  if (
                    value === 'due' ||
                    value === 'created' ||
                    value === 'completed'
                  ) {
                    change({ ...query, dateMode: value });
                  }
                }}
              >
                <option value="due">Due date</option>
                <option value="created">Creation date</option>
                <option value="completed">Completion date</option>
              </select>
            </label>
          </div>
        )}
        {preferenceNotice && (
          <p role="status" className="p-4 text-xs text-muted">
            {preferenceNotice}
          </p>
        )}
        {issue && (
          <p role="alert" className="p-4 text-error">
            {issue}
          </p>
        )}
        {kind === 'date' &&
          dateMode === 'completed' &&
          !deleted &&
          status === 'active' && (
            <p className="p-4 text-xs text-muted">
              Active tasks have no current completion date. Select Completed or
              All to see completion-date groups.
            </p>
          )}
        {kind === 'categories' && (
          <button
            className="action action-primary mx-4 mt-4 sm:mx-6"
            disabled={busy || !snapshot}
            onClick={() => {
              if (
                !drafts.current.has('organization') ||
                window.confirm('Discard this unsaved organizational name?')
              ) {
                setOrganizationGeneration((value) => value + 1);
                setOrganizationEditor({ kind: 'create-category' });
              }
            }}
          >
            New category
          </button>
        )}
        {organizationEditor && (
          <OrganizationForm
            key={organizationGeneration}
            label={
              organizationEditor.kind === 'create-category'
                ? 'Category name'
                : organizationEditor.kind === 'create-group'
                  ? `Group name in ${organizationEditor.parent.name}`
                  : 'Rename name'
            }
            initialName={
              'row' in organizationEditor ? organizationEditor.row.name : ''
            }
            busy={busy}
            dirtyChanged={organizationDirty}
            cancel={() => setOrganizationEditor(null)}
            save={async (name) => {
              const saved = await run(async () => {
                switch (organizationEditor.kind) {
                  case 'create-category':
                    await organizationRepository.createCategory(name);
                    break;
                  case 'create-group':
                    await organizationRepository.createGroup(
                      organizationEditor.parent,
                      name,
                    );
                    break;
                  case 'rename-category':
                    await organizationRepository.renameCategory(
                      organizationEditor.row,
                      name,
                    );
                    break;
                  case 'rename-group':
                    await organizationRepository.renameGroup(
                      organizationEditor.row,
                      name,
                    );
                    break;
                }
              }, 'Organization saved locally.');
              if (saved) {
                setOrganizationEditor(null);
                listRef.current?.focus({ preventScroll: true });
              }
              return saved;
            }}
          />
        )}
        {(editing || createTarget) && (
          <TaskDialog
            open={editorOpen}
            title={editing ? 'Edit task' : 'Create task with details'}
            trigger={dialogTrigger}
            fallback={listFallback}
            cancel={cancelTaskEditor}
            error={editorOpen ? error : null}
          >
            <TaskForm
              key={editorGeneration}
              {...(editing ? { task: editing } : {})}
              {...(editingSeries && editing ? { series: editingSeries } : {})}
              initialCategoryId={createTarget?.categoryId ?? null}
              initialGroupId={createTarget?.groupId ?? null}
              categories={snapshot?.categories ?? []}
              groups={snapshot?.groups ?? []}
              busy={busy}
              dirtyChanged={editDirty}
              save={async (input) => {
                const saved = editing
                  ? await run(
                      () => repository.edit(editing, input),
                      'Task changes saved locally.',
                    )
                  : await createTask(input);
                if (saved) {
                  setEditorOpen(false);
                  editDirty(false);
                }
              }}
              cancel={cancelTaskEditor}
            />
          </TaskDialog>
        )}
        <div className="px-4 sm:px-6">
          <p
            role="status"
            aria-live="polite"
            className="text-xs leading-6 text-accent"
          >
            {notice.text && (
              <span
                key={notice.text}
                className="task-feedback task-notice"
                data-visible={notice.visible}
                aria-hidden={!notice.visible}
              >
                {notice.text}
              </span>
            )}
          </p>
          {undo && (
            <button
              key={undo.task.id}
              className="action task-feedback my-2"
              data-visible={undo.available}
              aria-hidden={!undo.available}
              disabled={busy || !undo.available}
              onClick={() => {
                void act(undo.task, 'reopen');
              }}
            >
              Undo completion: {undo.task.title}
            </button>
          )}
          {error && !editorOpen && (
            <p role="alert" className="py-2 text-sm text-error">
              {error}
            </p>
          )}
          {state.kind === 'loading' && (
            <p
              role="status"
              className="flex items-center gap-2 py-2 text-muted"
            >
              <span className="spinner" aria-hidden="true" />
              Opening local storage…
            </p>
          )}
          {state.kind === 'error' && (
            <div role="alert" className="py-3 text-error">
              <p>{persistenceMessage(state.error)}</p>
              <button
                className="action mt-2"
                onClick={() => setRetry((value) => value + 1)}
              >
                Retry storage
              </button>
            </div>
          )}
        </div>
        <div
          ref={scrollRef}
          className="task-scroll"
          tabIndex={0}
          role="region"
          aria-label="Scrollable task list"
          onScroll={(event) => {
            scrollPositions.current[kind] = event.currentTarget.scrollTop;
          }}
        >
          <div
            key={kind}
            ref={listRef}
            tabIndex={-1}
            role="region"
            aria-label={`${view} tasks`}
            className="task-content mx-2 my-2 sm:mx-3"
          >
            <ul className="task-motion-overlay" aria-hidden="true" inert />
            {state.kind === 'ready' &&
              tasks.length === 0 &&
              (query.search.trim() ||
                query.category !== '*' ||
                query.group !== '*' ||
                query.priority !== '*' ||
                Object.values(query.dates).some(
                  ({ preset }) => preset !== 'all',
                )) && (
                <p className="py-2 text-xs text-muted" role="status">
                  No tasks match the current query.
                </p>
              )}
            {state.kind === 'ready' &&
              (kind === 'categories' && view !== 'deleted' ? (
                <CategoryTree
                  categories={state.value.categories}
                  groups={state.value.groups}
                  tasks={tasks}
                  busy={busy}
                  rows={renderRows}
                  addTask={addTask}
                  manage={manage}
                />
              ) : kind === 'date' && view !== 'deleted' ? (
                <DateGroups
                  tasks={tasks}
                  mode={dateMode}
                  today={calendar.today}
                  zone={calendar.zone}
                  rows={renderRows}
                />
              ) : tasks.length ? (
                renderRows(tasks)
              ) : (
                <EmptyState
                  title={
                    view === 'active'
                      ? 'Nothing on your list.'
                      : view === 'completed'
                        ? 'No completed tasks.'
                        : view === 'all'
                          ? 'No tasks.'
                          : 'No deleted tasks.'
                  }
                  description={
                    view === 'active'
                      ? 'Enter a title above to capture a task.'
                      : view === 'completed'
                        ? 'Completed tasks stay here until reopened or deleted. Completion records remain in history.'
                        : view === 'all'
                          ? 'All nondeleted tasks appear here. Enter a title above to capture a task.'
                          : 'Deleted tasks can be restored here. Nothing is permanently removed.'
                  }
                />
              ))}
          </div>
        </div>
        {snapshot && <CompletionHistory key={kind} events={snapshot.events} />}
      </section>
      <details className="workspace-status">
        <summary className="disclosure">Workspace status</summary>
        <p>
          Local-only test workspace. Use test data only. No account or cloud
          backup.
        </p>
        {snapshot && (
          <p>{snapshot.pendingCount} changes retained locally · Not synced</p>
        )}
      </details>
    </div>
  );
}
