import { useId, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

export function TaskDialog({
  open,
  title,
  children,
  error,
  trigger,
  fallback,
  cancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  error: string | null;
  trigger: HTMLElement | null;
  fallback: () => HTMLElement | null;
  cancel: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    dialog.showModal();
    return () => {
      dialog.close();
      // Wait for the save commit to re-enable the trigger or remove its row.
      queueMicrotask(() => {
        if (!dialog.isConnected || dialog.open) return;
        if (trigger?.isConnected && !trigger.matches(':disabled')) {
          trigger.focus({ preventScroll: true });
        }
        if (!trigger || document.activeElement !== trigger) {
          fallback()?.focus({ preventScroll: true });
        }
      });
    };
  }, [open, trigger, fallback]);

  return (
    <dialog
      ref={dialogRef}
      className="task-dialog"
      aria-labelledby={headingId}
      aria-hidden={!open}
      inert={!open}
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
    >
      <h2 id={headingId} className="section-heading mb-3">
        {title}
      </h2>
      {children}
      {error && (
        <p role="alert" className="mt-3 text-error">
          {error}
        </p>
      )}
    </dialog>
  );
}
