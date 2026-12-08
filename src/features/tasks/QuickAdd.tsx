import { useEffect, useRef, useState } from 'react';

export function QuickAdd({
  busy,
  view,
  save,
  dirtyChanged,
}: {
  busy: boolean;
  view: string;
  save: (title: string) => Promise<boolean>;
  dirtyChanged: (dirty: boolean) => void;
}) {
  const [{ title, route }, setDraft] = useState({ title: '', route: view });
  if (route !== view) setDraft({ title: '', route: view });
  const setTitle = (value: string) => setDraft({ title: value, route: view });
  const [confirmation, confirm] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const dirty = title !== '';

  useEffect(() => {
    dirtyChanged(dirty);
    return () => dirtyChanged(false);
  }, [dirty, dirtyChanged]);

  return (
    <form
      aria-label="Create task"
      className="quick-add"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (submitting.current || busy) return;
        submitting.current = true;
        void save(title)
          .then((saved) => {
            if (saved) {
              setTitle('');
              confirm((value) => value + 1);
              input.current?.focus();
            }
          })
          .finally(() => {
            submitting.current = false;
          });
      }}
    >
      {confirmation > 0 && (
        <span
          key={confirmation}
          className="capture-confirmation"
          aria-hidden="true"
        />
      )}
      <input
        ref={input}
        aria-label="Task title"
        placeholder="What needs doing?"
        maxLength={240}
        value={title}
        readOnly={busy}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy && dirty) {
            event.preventDefault();
            if (window.confirm('Discard this unsaved draft?')) setTitle('');
          }
        }}
      />
      <button
        className="action action-primary"
        type="submit"
        aria-label="Create task"
        disabled={busy}
      >
        Add
      </button>
    </form>
  );
}
