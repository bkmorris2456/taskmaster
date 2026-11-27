import { LocalTasks } from '../tasks/LocalTasks';
import {
  getLocalWorkspace,
  localWorkspaceEnabled,
} from '../../data/local/workspace';
import { EmptyState } from '../../components/EmptyState';

type ViewKind = 'list' | 'categories' | 'date';

const titles = {
  list: 'Big List',
  categories: 'Categories',
  date: 'Date',
} satisfies Record<ViewKind, string>;

export function TaskView({ kind }: { kind: ViewKind }) {
  return (
    <div key={kind} className="route-enter">
      <header className="border-b border-line px-4 py-5 sm:px-6 sm:py-6">
        <h1 tabIndex={-1} className="view-heading">
          {titles[kind]}
        </h1>
      </header>
      {localWorkspaceEnabled ? (
        <LocalTasks kind={kind} repository={getLocalWorkspace()} />
      ) : (
        <EmptyState
          title="Local workspace disabled"
          description="Use the development server or an explicit local-preview build to try local task management. Account access is not available yet."
        />
      )}
    </div>
  );
}
