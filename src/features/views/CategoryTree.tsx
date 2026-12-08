import type { ReactNode } from 'react';
import type { Category, Group } from '../../domain/organization';
import type { Task } from '../../domain/task';

interface Props {
  categories: Category[];
  groups: Group[];
  tasks: Task[];
  busy: boolean;
  rows: (tasks: Task[]) => ReactNode;
  addTask: (
    categoryId: string | null,
    groupId: string | null,
    trigger: HTMLButtonElement,
  ) => void;
  manage: (
    kind: 'category' | 'group',
    row: Category | Group,
    action: 'rename' | 'delete' | 'create-group',
  ) => void;
}

export function CategoryTree({
  categories,
  groups,
  tasks,
  busy,
  rows,
  addTask,
  manage,
}: Props) {
  const count = (items: Task[]) =>
    `${items.filter((task) => task.completed).length}/${items.length} completed (shown)`;
  return (
    <div className="grid gap-3">
      <section aria-label="Uncategorized" className="section-card">
        <div className="flex flex-wrap items-center justify-between px-4 py-2">
          <h2 className="section-heading">
            Uncategorized{' '}
            <span className="ml-1 text-xs font-normal text-muted">
              {count(tasks.filter((task) => !task.categoryId))}
            </span>
          </h2>
          <button
            className="row-action"
            disabled={busy}
            onClick={(event) => addTask(null, null, event.currentTarget)}
          >
            Add task
          </button>
        </div>
        {rows(tasks.filter((task) => !task.categoryId))}
      </section>
      {categories
        .filter((category) => !category.deletedAt)
        .map((category) => {
          const assigned = tasks.filter(
            (task) => task.categoryId === category.id,
          );
          return (
            <details
              key={category.id}
              open
              className="section-card"
              aria-label={`Category: ${category.name}`}
            >
              <summary className="section-heading min-h-11 cursor-pointer px-4 py-3">
                {category.name}{' '}
                <span className="ml-1 text-xs font-normal text-muted">
                  {count(assigned)}
                </span>
              </summary>
              <div className="flex flex-wrap gap-1 px-4">
                <button
                  className="row-action"
                  disabled={busy}
                  onClick={(event) =>
                    addTask(category.id, null, event.currentTarget)
                  }
                >
                  Add task
                </button>
                <button
                  className="row-action"
                  disabled={busy}
                  onClick={() => manage('category', category, 'create-group')}
                >
                  New group
                </button>
                <button
                  className="row-action"
                  disabled={busy}
                  onClick={() => manage('category', category, 'rename')}
                >
                  Rename category
                </button>
                <button
                  className="row-action"
                  disabled={busy}
                  onClick={() => manage('category', category, 'delete')}
                >
                  Delete category
                </button>
              </div>
              <div className="space-y-2 px-2 pb-2 sm:px-3">
                {rows(assigned.filter((task) => !task.groupId))}
                {groups
                  .filter(
                    (group) =>
                      !group.deletedAt && group.categoryId === category.id,
                  )
                  .map((group) => {
                    const members = assigned.filter(
                      (task) => task.groupId === group.id,
                    );
                    return (
                      <details
                        key={group.id}
                        open
                        aria-label={`Group: ${group.name}`}
                        className="section-card bg-panel"
                      >
                        <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-bold">
                          {group.name}{' '}
                          <span className="ml-1 text-xs font-normal text-muted">
                            {count(members)}
                          </span>
                        </summary>
                        <div className="flex flex-wrap gap-1 px-4">
                          <button
                            className="row-action"
                            disabled={busy}
                            onClick={(event) =>
                              addTask(
                                category.id,
                                group.id,
                                event.currentTarget,
                              )
                            }
                          >
                            Add task
                          </button>
                          <button
                            className="row-action"
                            disabled={busy}
                            onClick={() => manage('group', group, 'rename')}
                          >
                            Rename group
                          </button>
                          <button
                            className="row-action"
                            disabled={busy}
                            onClick={() => manage('group', group, 'delete')}
                          >
                            Delete group
                          </button>
                        </div>
                        {rows(members)}
                      </details>
                    );
                  })}
              </div>
            </details>
          );
        })}
      {categories.every((category) => category.deletedAt) && (
        <p className="px-4 py-4 text-xs text-muted">
          No categories yet. Create a category to organize tasks.
        </p>
      )}
    </div>
  );
}
