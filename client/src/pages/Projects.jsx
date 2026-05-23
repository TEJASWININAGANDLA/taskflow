import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { Modal } from '../components/ui.jsx';

export const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [busy, setBusy] = useState(false);
  const { show } = useToast();

  const load = () =>
    api
      .get('/projects')
      .then((d) => setProjects(d.projects))
      .catch((e) => show(e.message, 'error'))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/projects', form);
      show('Project created.');
      setShowCreate(false);
      setForm({ name: '', description: '' });
      setLoading(true);
      load();
    } catch (err) {
      show(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="row between" style={{ marginBottom: '1.75rem' }}>
        <div>
          <p className="eyebrow">Workspace</p>
          <h1 className="display" style={{ fontSize: '2.2rem', marginTop: '0.3rem' }}>
            Projects
          </h1>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New Project
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 200 }}>
          <div className="spinner" />
        </div>
      ) : projects.length === 0 ? (
        <div className="card center" style={{ padding: '3.5rem 2rem' }}>
          <h3 className="display" style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>
            No projects yet
          </h3>
          <p className="muted" style={{ marginBottom: '1.5rem' }}>
            Create your first project to start organizing work.
          </p>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            + New Project
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '1.1rem',
          }}
        >
          {projects.map((p, i) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className="card fade-up"
              style={{
                padding: '1.4rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.8rem',
                animationDelay: `${i * 0.04}s`,
                transition: 'transform 0.15s, box-shadow 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = 'var(--shadow-md)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  background: 'var(--accent-soft)',
                  color: 'var(--accent-dark)',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                }}
              >
                {p.name.charAt(0).toUpperCase()}
              </div>
              <div className="grow">
                <h3 className="display" style={{ fontSize: '1.2rem', marginBottom: '0.3rem' }}>
                  {p.name}
                </h3>
                <p
                  className="muted"
                  style={{
                    fontSize: '0.85rem',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    minHeight: '2.4em',
                  }}
                >
                  {p.description || 'No description.'}
                </p>
              </div>
              <div
                className="row"
                style={{
                  gap: '1rem',
                  paddingTop: '0.8rem',
                  borderTop: '1px solid var(--line)',
                  fontSize: '0.78rem',
                }}
              >
                <span className="muted">{p.task_count} tasks</span>
                <span className="muted">{p.member_count} members</span>
                <span className="muted grow" style={{ textAlign: 'right' }}>
                  {p.owner_name}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Project">
        <form onSubmit={create}>
          <div className="field">
            <label>Project name</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Q3 Website Redesign"
              required
              autoFocus
            />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea
              className="textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What's this project about?"
            />
          </div>
          <div className="row" style={{ justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Creating…' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
