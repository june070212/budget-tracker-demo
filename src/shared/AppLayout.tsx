import { NavLink, Outlet } from 'react-router-dom';

const LINKS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budgets', label: 'Budgets' },
  { to: '/reports', label: 'Reports' },
  { to: '/settings', label: 'Settings' },
];

export function AppLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Budget Tracker overview">
          <span className="brand-mark" aria-hidden="true">
            ▥
          </span>
          Budget Tracker
        </a>
        <nav className="primary-nav" aria-label="Main navigation">
          {LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <p className="device-note">
          <span aria-hidden="true">●</span> Stored on this device
        </p>
      </aside>
      <div className="mobile-header">
        <a className="brand" href="/" aria-label="Budget Tracker overview">
          <span className="brand-mark" aria-hidden="true">
            ▥
          </span>
          Budget Tracker
        </a>
        <span>Stored on this device</span>
      </div>
      <main className="app-main" id="main-content">
        <Outlet />
      </main>
      <nav className="bottom-nav" aria-label="Main navigation">
        {LINKS.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => (isActive ? 'bottom-link active' : 'bottom-link')}
          >
            <span aria-hidden="true">
              {label === 'Overview'
                ? '⌂'
                : label === 'Transactions'
                  ? '↕'
                  : label === 'Budgets'
                    ? '▤'
                    : label === 'Reports'
                      ? '▥'
                      : '⚙'}
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
