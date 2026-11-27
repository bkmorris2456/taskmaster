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
    const heading = document.querySelector<HTMLHeadingElement>('main h1');
    document.title = `${heading?.textContent ?? 'Taskmaster'} · Taskmaster`;
    if (previousPath.current !== pathname) {
      heading?.focus();
      previousPath.current = pathname;
    }
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-3 sm:px-8">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="border-b border-line py-3 sm:py-4">
        <Link
          to="/list"
          aria-label="Taskmaster home"
          className="brand inline-flex min-h-11 items-center gap-3 text-xl"
        >
          <span aria-hidden="true" className="text-accent">
            &gt;_
          </span>
          taskmaster
        </Link>
      </header>
      <div className="flex flex-1 flex-col gap-4 py-4 md:flex-row md:gap-6 md:py-6">
        <nav aria-label="Primary" className="shrink-0 md:w-44">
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
        <main
          id="main-content"
          tabIndex={-1}
          className="workspace-panel min-w-0 flex-1 self-stretch wrap-anywhere"
        >
          <Routes>
            <Route path="/" element={<Navigate to="/list" replace />} />
            <Route path="/list" element={<TaskView kind="list" />} />
            <Route
              path="/categories"
              element={<TaskView kind="categories" />}
            />
            <Route path="/date" element={<TaskView kind="date" />} />
            <Route
              path="*"
              element={
                <div className="route-enter p-5 sm:p-8">
                  <h1 tabIndex={-1} className="view-heading">
                    View not found
                  </h1>
                  <p className="my-4 text-muted">
                    This address doesn’t lead to a Taskmaster view.
                  </p>
                  <Link className="action inline-flex" to="/list">
                    Open Big List
                  </Link>
                </div>
              }
            />
          </Routes>
          <RouteFocus />
          <PwaStatus />
        </main>
      </div>
      <footer className="border-t border-line py-5 text-xs leading-6 text-muted">
        Local task preview · Cloud sync is not available yet.
      </footer>
    </div>
  );
}
