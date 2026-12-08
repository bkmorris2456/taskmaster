import type { RecurrenceSeries } from '../../domain/recurrence';
import type { Task } from '../../domain/task';

export type TaskAction =
  'complete' | 'reopen' | 'delete' | 'restore' | 'reopenStandalone';

interface Props {
  task: Task;
  series?: RecurrenceSeries | undefined;
  busy: boolean;
  act: (task: Task, action: TaskAction) => Promise<boolean>;
  startEdit: (task: Task, trigger: HTMLButtonElement) => void;
}

export function TaskRow({ task, series, busy, act, startEdit }: Props) {
  return (
    <li
      className="task-row"
      data-task-id={task.id}
      aria-label={`Task: ${task.title}`}
    >
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start sm:gap-x-1">
        {!task.deletedAt && (
          <label className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              checked={task.completed}
              disabled={busy}
              aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`}
              className="size-5 accent-accent"
              onChange={() => {
                void act(task, task.completed ? 'reopen' : 'complete');
              }}
            />
          </label>
        )}
        <div
          className={`min-w-0 self-center py-2 ${task.deletedAt ? 'col-start-2' : ''}`}
        >
          <p
            className={
              task.completed
                ? 'task-title text-sm font-bold text-muted line-through'
                : 'task-title text-sm font-bold'
            }
          >
            {task.title}
          </p>
          {task.description && (
            <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-muted">
              {task.description}
            </p>
          )}
          {task.priority && (
            <p className="mt-0.5 text-xs text-muted">
              Priority:{' '}
              {task.priority === 'normal'
                ? 'Medium'
                : task.priority === 'high'
                  ? 'High'
                  : 'Low'}
            </p>
          )}
          {task.seriesId && (
            <p className="mt-0.5 text-xs text-muted">
              {!task.completed &&
              series?.enabled &&
              series.activeTaskId === task.id
                ? `Repeats ${series.frequency} · ${series.timeZone} · Scheduled ${task.occurrenceDate}`
                : `Recurring occurrence · Scheduled ${task.occurrenceDate}`}{' '}
              {series?.enabled && series.activeTaskId === task.id
                ? task.dueDate
                  ? `· Next due ${task.dueDate}`
                  : '· No due date'
                : ''}
            </p>
          )}
          {task.dueDate && (
            <p className="mt-0.5 text-xs text-muted">
              Due <time dateTime={task.dueDate}>{task.dueDate}</time>
            </p>
          )}
          {task.completedAt && (
            <p className="mt-0.5 text-xs text-muted">
              Completed{' '}
              <time dateTime={task.completedAt}>
                {new Date(task.completedAt).toLocaleString()}
              </time>
            </p>
          )}
          {task.completed && task.seriesId && !task.deletedAt && (
            <button
              className="row-action mt-1 text-xs"
              disabled={busy}
              onClick={() => {
                void act(task, 'reopenStandalone');
              }}
            >
              Reopen as standalone
            </button>
          )}
        </div>
        <div className="flex items-start">
          {task.deletedAt ? (
            <button
              className="row-action max-w-32"
              disabled={busy}
              onClick={() => {
                void act(task, 'restore');
              }}
            >
              {task.seriesId && !task.completed
                ? 'Restore as standalone'
                : 'Restore'}
            </button>
          ) : (
            <>
              <button
                className="row-action"
                disabled={busy}
                onClick={(event) => startEdit(task, event.currentTarget)}
              >
                Edit
              </button>
              <button
                className="row-action"
                disabled={busy}
                onClick={() => {
                  void act(task, 'delete');
                }}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
