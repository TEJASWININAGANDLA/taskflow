import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { RoleBadge } from './ui.jsx';

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const nav = [
    { to: '/', label: 'Dashboard' },
    { to: '/projects', label: 'Projects' },
  ];

  const isActive = (to) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          borderBottom: '1px solid var(--line)',
          background: 'rgba(251,249,244,0.85)',
          backdropFilter: 'blur(8px)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: 1100,
            margin: '0 auto',
            padding: '0.85rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '2rem',
          }}
        >
          <Link to="/" className="row" style={{ gap: '0.6rem' }}>
            <div
              style={{
                width: 30,
                height: 30,
                background: 'var(--accent)',
                borderRadius: 6,
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '1.05rem',
                transform: 'rotate(-4deg)',
              }}
            >
              T
            </div>
            <span className="display" style={{ fontSize: '1.25rem' }}>
              TaskFlow
            </span>
          </Link>

          <nav className="row" style={{ gap: '0.25rem' }}>
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                style={{
                  padding: '0.4rem 0.8rem',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  color: isActive(n.to) ? 'var(--ink)' : 'var(--ink-faint)',
                  background: isActive(n.to) ? 'var(--paper-2)' : 'transparent',
                }}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="row grow" style={{ justifyContent: 'flex-end' }}>
            <div className="stack" style={{ alignItems: 'flex-end', lineHeight: 1.2 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.name}</span>
              <span className="row" style={{ gap: '0.4rem' }}>
                <span className="muted" style={{ fontSize: '0.72rem' }}>
                  {user?.email}
                </span>
                {user?.role === 'admin' && <RoleBadge role="admin" />}
              </span>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          padding: '2rem 1.5rem 4rem',
          width: '100%',
          flex: 1,
        }}
      >
        {children}
      </main>
    </div>
  );
};
