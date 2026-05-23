import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge, PriorityBadge } from '../components/ui.jsx';

const StatCard = ({ label, value, accent, sub }) => (
  <div className="card fade-up" style={{ padding: '1.25rem 1.4rem' }}>
    <p className="eyebrow" style={{ marginBottom: '0.6rem' }}>
      {label}
    </p>
    <div className="row" style={{ alignItems: 'baseline', gap: '0.5rem' }}>
      <span
        className="display"
        style={{ fontSize: '2.4rem', color: accent || 'var(--ink)' }}
      >
        {value}
      </span>
      {sub && <span className="muted" style={{ fontSize: '0.8rem' }}>{sub}</span>}
    </div>
  </div>
);

export const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/dashboard')
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: 300 }}>
        <div className="spinner" />
      </div>
    );

  if (error) return <p className="muted">Couldn't load dashboard: {error}</p>;

  const { stats, myTasks } = data;

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <p className="eyebrow">
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </p>
        <h1 className="display" style={{ fontSize: '2.2rem', marginTop: '0.3rem' }}>
          Hello, {user?.name?.split(' ')[0]}.
        </h1>
      </div>

      {/* Stats grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <StatCard label="Projects" value={stats.projects} />
        <StatCard label="Total Tasks" value={stats.total} />
        <StatCard label="In Progress" value={stats.in_progress} accent="var(--amber)" />
        <StatCard label="Overdue" value={stats.overdue} accent="var(--red)" />
        <StatCard label="Assigned to me" value={stats.assignedToMe} accent="var(--accent)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '1.5rem' }} className="dash-grid">
        {/* My tasks */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="row between" style={{ marginBottom: '1.25rem' }}>
            <h2 className="display" style={{ fontSize: '1.3rem' }}>
              My open tasks
            </h2>
            <span className="muted" style={{ fontSize: '0.82rem' }}>
              {myTasks.length} item{myTasks.length !== 1 ? 's' : ''}
            </span>
          </div>

          {myTasks.length === 0 ? (
            <p className="muted center" style={{ padding: '2rem 0' }}>
              Nothing assigned to you right now. 🎉
            </p>
          ) : (
            <div className="stack" style={{ gap: '0.6rem' }}>
              {myTasks.map((t) => (
                <Link
                  key={t.id}
                  to={`/projects/${t.project_id}`}
                  className="row between"
                  style={{
                    padding: '0.75rem 0.9rem',
                    border: '1px solid var(--line)',
                    borderRadius: 'var(--radius)',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--paper-2)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <div className="stack" style={{ gap: '0.2rem', minWidth: 0 }}>
                    <span style={{ fontWeight: 500, fontSize: '0.92rem' }}>{t.title}</span>
                    <span className="muted" style={{ fontSize: '0.76rem' }}>
                      {t.project_name}
                    </span>
                  </div>
                  <div className="row" style={{ gap: '0.4rem', flexShrink: 0 }}>
                    {t.overdue && <span className="badge badge-overdue">overdue</span>}
                    {t.due_date && !t.overdue && (
                      <span className="muted" style={{ fontSize: '0.76rem' }}>
                        {new Date(t.due_date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    )}
                    <PriorityBadge priority={t.priority} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Progress panel */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 className="display" style={{ fontSize: '1.3rem', marginBottom: '1.25rem' }}>
            Progress
          </h2>

          <div className="center" style={{ marginBottom: '1.5rem' }}>
            <div
              style={{
                width: 140,
                height: 140,
                borderRadius: '50%',
                margin: '0 auto',
                display: 'grid',
                placeItems: 'center',
                background: `conic-gradient(var(--green) ${stats.completionRate * 3.6}deg, var(--paper-2) 0deg)`,
              }}
            >
              <div
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: '50%',
                  background: 'var(--card)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <div className="stack center">
                  <span className="display" style={{ fontSize: '1.8rem' }}>
                    {stats.completionRate}%
                  </span>
                  <span className="muted" style={{ fontSize: '0.7rem' }}>
                    complete
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="stack" style={{ gap: '0.7rem' }}>
            <ProgressRow label="To Do" value={stats.todo} total={stats.total} color="var(--blue)" />
            <ProgressRow
              label="In Progress"
              value={stats.in_progress}
              total={stats.total}
              color="var(--amber)"
            />
            <ProgressRow label="Done" value={stats.done} total={stats.total} color="var(--green)" />
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 760px) {
          .dash-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};

const ProgressRow = ({ label, value, total, color }) => {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="row between" style={{ marginBottom: '0.3rem' }}>
        <span style={{ fontSize: '0.85rem' }}>{label}</span>
        <span className="muted" style={{ fontSize: '0.82rem' }}>
          {value}
        </span>
      </div>
      <div style={{ height: 7, background: 'var(--paper-2)', borderRadius: 999 }}>
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: color,
            borderRadius: 999,
            transition: 'width 0.5s ease',
          }}
        />
      </div>
    </div>
  );
};
