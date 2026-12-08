import { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';
import type { Task } from '../../domain/task';

type ExitFrame = { row: HTMLElement; bounds: DOMRect; clip: string };
type Change = {
  task: Task;
  kind: 'enter' | 'toggle' | 'exit';
  frame?: ExitFrame;
};

function findRow(list: HTMLElement, taskId: string) {
  return list.querySelector<HTMLElement>(
    `[data-task-id="${CSS.escape(taskId)}"]`,
  );
}

export function captureTaskExit(list: HTMLElement | null, taskId: string) {
  if (!list || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const row = findRow(list, taskId);
  const pane = list.closest('.task-scroll');
  if (!row || !pane) return;
  const bounds = row.getBoundingClientRect();
  const viewport = pane.getBoundingClientRect();
  if (bounds.bottom <= viewport.top || bounds.top >= viewport.bottom) return;
  const ghost = row.cloneNode(true);
  if (!(ghost instanceof HTMLElement)) return;
  ghost.removeAttribute('data-task-id');
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  return {
    row: ghost,
    bounds,
    clip: `inset(${Math.max(0, viewport.top - bounds.top)}px 0 ${Math.max(0, bounds.bottom - viewport.bottom)}px 0)`,
  };
}

export function useTaskMotion(
  listRef: RefObject<HTMLDivElement | null>,
  snapshot: Task[] | undefined,
  route: string,
) {
  const [pending, setPending] = useState<{ route: string; changes: Change[] }>({
    route,
    changes: [],
  });
  if (pending.route !== route) setPending({ route, changes: [] });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (
      !list ||
      !snapshot ||
      !pending.changes.length ||
      pending.route !== route
    )
      return;
    const remaining = pending.changes.filter(({ task, kind, frame }) => {
      if (
        !snapshot.some(
          (row) =>
            row.id === task.id && row.localRevision >= task.localRevision,
        )
      )
        return true;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      const style = getComputedStyle(list);
      const duration = Number.parseFloat(
        style.getPropertyValue('--motion-standard'),
      );
      const easing = style.getPropertyValue('--ease-interaction').trim();
      if (!duration) return false;
      const row = findRow(list, task.id);
      if (row && kind !== 'exit') {
        const target =
          kind === 'toggle' ? row.querySelector('input[type="checkbox"]') : row;
        target?.animate(
          kind === 'toggle'
            ? [{ scale: '0.88' }, { scale: '1' }]
            : [
                { opacity: 0.5, translate: '0 2px' },
                { opacity: 1, translate: '0 0' },
              ],
          { duration, easing },
        );
      } else if (!row && frame) {
        const { row: ghost, bounds, clip } = frame;
        Object.assign(ghost.style, {
          position: 'fixed',
          zIndex: '1',
          top: `${bounds.top}px`,
          left: `${bounds.left}px`,
          width: `${bounds.width}px`,
          height: `${bounds.height}px`,
          clipPath: clip,
          pointerEvents: 'none',
          listStyle: 'none',
          background: 'var(--surface-panel)',
        });
        const overlay = list.querySelector('.task-motion-overlay');
        if (!overlay) return false;
        overlay.append(ghost);
        const animation = ghost.animate([{ opacity: 0.8 }, { opacity: 0 }], {
          duration,
          easing,
        });
        void animation.finished.then(
          () => ghost.remove(),
          () => ghost.remove(),
        );
      }
      return false;
    });
    if (remaining.length !== pending.changes.length) {
      setPending({ route, changes: remaining });
    }
  }, [listRef, pending, route, snapshot]);

  return (task: Task, kind: Change['kind'], frame?: ExitFrame) => {
    setPending((previous) => ({
      route,
      changes: [
        ...previous.changes.filter((change) => change.task.id !== task.id),
        {
          task,
          kind,
          ...(frame ? { frame } : {}),
        },
      ],
    }));
  };
}
