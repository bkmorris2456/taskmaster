import { useEffect, useRef } from 'react';
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from 'react-router';
import { TaskView } from '../features/views/TaskView';
import { PwaStatus } from './PwaStatus';

function RouteFocus() {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);

  useEffect(() => {
    const currentView = document.querySelector<HTMLAnchorElement>(
      'nav[aria-label="Primary"] [aria-current="page"]',
    );
    const fallback =
      document.querySelector<HTMLHeadingElement>('#missing-view');
    document.title = `${currentView?.textContent ?? fallback?.textContent ?? 'Taskmaster'} · Taskmaster`;
    if (previousPath.current !== pathname) {
      (currentView ?? fallback)?.focus({ preventScroll: true });
      previousPath.current = pathname;
    }
  }, [pathname]);
  return null;
}

export function App() {
  const navigation = (
    <nav aria-label="Primary">
      <ul className="nav-track">
        {[
          { path: '/categories', label: 'Categories' },
          { path: '/date', label: 'Date' },
          { path: '/list', label: 'Big List' },
        ].map(({ path, label }) => (
          <li key={path}>
            <NavLink to={path} className="nav-link">
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <div className="workspace">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <main id="main-content" tabIndex={-1} className="min-w-0 wrap-anywhere">
        <h1 className="brand workspace-title">
          <Link to="/list" aria-label="Taskmaster">
            <span aria-hidden="true" className="mr-2 text-accent">
              &gt;_
            </span>
            taskmaster
          </Link>
        </h1>
        <Routes>
          <Route path="/" element={<Navigate to="/list" replace />} />
          <Route
            path="*"
            element={
              <TaskView
                navigation={navigation}
                missing={
                  <>
                    {navigation}
                    <div className="workspace-panel mt-3 p-5 sm:p-8">
                      <h2
                        id="missing-view"
                        tabIndex={-1}
                        className="section-heading"
                      >
                        View not found
                      </h2>
                      <p className="my-4 text-muted">
                        This address doesn’t lead to a Taskmaster view.
                      </p>
                      <Link className="action inline-flex" to="/list">
                        Open Big List
                      </Link>
                    </div>
                  </>
                }
              />
            }
          />
        </Routes>
        <RouteFocus />
        <PwaStatus />
      </main>
    </div>
  );
}
