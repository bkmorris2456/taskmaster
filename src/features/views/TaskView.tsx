import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { LocalTasks } from '../tasks/LocalTasks';
import {
  getLocalWorkspace,
  localWorkspaceEnabled,
} from '../../data/local/workspace';
import { EmptyState } from '../../components/EmptyState';

type ViewKind = 'list' | 'categories' | 'date';

export function TaskView({
  navigation,
  missing,
}: {
  navigation: ReactNode;
  missing: ReactNode;
}) {
  const path = useLocation().pathname.replace(/\/+$/, '').toLowerCase();
  const kind: ViewKind | null =
    path === '/list'
      ? 'list'
      : path === '/categories'
        ? 'categories'
        : path === '/date'
          ? 'date'
          : null;
  if (!kind) return missing;
  return localWorkspaceEnabled ? (
    <LocalTasks
      kind={kind}
      repository={getLocalWorkspace()}
      navigation={navigation}
    />
  ) : (
    <>
      {navigation}
      <div className="workspace-panel mt-3">
        <EmptyState
          title="Local workspace disabled"
          description="Use the development server or an explicit local-preview build to try local task management. Account access is not available yet."
        />
      </div>
    </>
  );
}
