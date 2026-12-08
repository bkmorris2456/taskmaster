import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaStatus() {
  const [updateBlocked, setUpdateBlocked] = useState(false);
  const [registrationFailed, setRegistrationFailed] = useState(false);
  const {
    offlineReady: [offlineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisterError: () => setRegistrationFailed(true) });

  return (
    <aside
      aria-label="Application availability"
      className="px-2 py-2 text-xs leading-5"
    >
      {registrationFailed ? (
        <p role="alert" className="text-error">
          Offline setup unavailable. Reopen online to try again.
        </p>
      ) : offlineReady ? (
        <p role="status" className="text-muted">
          Application shell ready offline.
        </p>
      ) : null}
      {updateBlocked && (
        <p role="alert" className="text-error">
          Save or discard drafts and wait for local writes before updating.
        </p>
      )}
      {needRefresh && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p>A new version is available.</p>
          <button
            className="action action-primary"
            onClick={() => {
              if (
                !window.dispatchEvent(
                  new Event('taskmaster:before-update', { cancelable: true }),
                )
              ) {
                setUpdateBlocked(true);
                return;
              }
              setUpdateBlocked(false);
              void updateServiceWorker(true).catch(() =>
                setRegistrationFailed(true),
              );
            }}
          >
            Reload to update
          </button>
          <button className="action" onClick={() => setNeedRefresh(false)}>
            Later
          </button>
        </div>
      )}
    </aside>
  );
}
