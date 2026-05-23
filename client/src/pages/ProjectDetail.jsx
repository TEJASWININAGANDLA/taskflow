import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { StatusBadge, PriorityBadge, Modal } from '../components/ui.jsx';
import { TaskModal } from '../components/TaskModal.jsx';
import { MembersPanel } from '../components/MembersPanel.jsx';

const COLUMNS = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

export const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { show } = useToast();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [taskModal, setTaskModal] = useState({ open: false, task: null });
  const [editProject, setEditProject] = useState(false);
  const [projForm, setProjForm] = useState({ name: '', description: '' });

  const loadProject = useCallback(async () => {
    const d = await api.get(`/projects/${id}`);
    setProject(d.project);
    setMembers(d.members);
    setIsAdmin(d.isProjectAdmin);
    setProjForm({ name: d.project.name, description: d.project.description || '' });
  }, [id]);

  const loadTasks = useCallback(async () => {
    const d = await api.get(`/projects/${id}/tasks`);
    setTasks(d.tasks);
  }, [id]);

  useEffect(() => {
    Promise.all([loadProject(), loadTasks()])
      .catch((e) => {
        show(e.message, 'error');
        if (e.status === 403 || e.status === 404) navigate('/projects');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const canEditTask = (task) =>
    isAdmin || task.created_by === user.id || task.assignee_id === user.id;

  const submitTask = async (payload) => {
    try {
      if (taskModal.task) {
        await api.put(`/projects/${id}/tasks/${taskModal.task.id}`, payload);
        show('Task updated.');
      } else {
        await api.post(`/projects/${id}/tasks`, payload);
        show('Task created.');
      }
      setTaskModal({ open: false, task: null });
      await loadTasks();
    } catch (err) {
      show(err.message, 'error');
    }
  };

  const quickStatus = async (task, status) => {
    try {
      await api.put(`/projects/${id}/tasks/${task.id}`, { status });
      await loadTasks();
    } catch (err) {
      show(err.message, 'error');
    }
  };

  const deleteTask = async (task) => {
    if (!confirm(`Delete "${task.title}"?`)) return;
    try {
      await api.del(`/projects/${id}/tasks/${task.id}`);
      show('Task deleted.');
      await loadTasks();
    } catch (err) {
      show(err.message, 'error');
    }
  };

  const saveProject = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/projects/${id}`, projForm);
      show('Project updated.');
      setEditProject(false);
      await loadProject();
    } catch (err) {
      show(err.message, 'error');
    }
  };

  const deleteProject = async () => {
    if (!confirm('Delete this entire project and all its tasks? This cannot be undone.')) return;
    try {
      await api.del(`/projects/${id}`);
      show('Project deleted.');
      navigate('/projects');
    } catch (err) {
      show(err.message, 'error');
    }
  };

  if (loading)
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: 300 }}>
        <div className="spinner" />
      </div>
    );

  if (!project) return null;

  return (
    <div>
      <Link to="/projects" className="muted" style={{ fontSize: '0.85rem' }}>
        ← All projects
      </Link>

      <div className="row between wrap" style={{ margin: '0.75rem 0 2rem', gap: '1rem' }}>
        <div style={{ minWidth: 0 }}>
          <h1 className="display" style={{ fontSize: '2.1rem' }}>
            {project.name}
          </h1>
          {project.description && (
            <p className="soft" style={{ marginTop: '0.4rem', maxWidth: 620 }}>
              {project.description}
            </p>
          )}
        </div>
        <div className="row" style={{ gap: '0.6rem' }}>
          <button className="btn btn-primary" onClick={() => setTaskModal({ open: true, task: null })}>
            + New Task
          </button>
          {isAdmin && (
            <button className="btn btn-ghost" onClick={() => setEditProject(true)}>
              Settings
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.5rem' }} className="proj-grid">
        {/* Board */}
        <div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '1rem',
            }}
            className="board"
          >
            {COLUMNS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.key);
              return (
                <div key={col.key}>
                  <div className="row between" style={{ marginBottom: '0.8rem', padding: '0 0.2rem' }}>
                    <span className="eyebrow">{col.label}</span>
                    <span
                      className="muted"
                      style={{
                        fontSize: '0.72rem',
                        fontFamily: 'var(--font-mono)',
                        background: 'var(--paper-2)',
                        borderRadius: 999,
                        padding: '0.05rem 0.5rem',
                      }}
                    >
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="stack" style={{ gap: '0.7rem', minHeight: 60 }}>
                    {colTasks.map((t) => (
                      <TaskCard
                        key={t.id}
                        task={t}
                        canEdit={canEditTask(t)}
                        canDelete={isAdmin || t.created_by === user.id}
                        onEdit={() => setTaskModal({ open: true, task: t })}
                        onDelete={() => deleteTask(t)}
                        onMove={(status) => quickStatus(t, status)}
                      />
                    ))}
                    {colTasks.length === 0 && (
                      <div
                        className="muted center"
                        style={{
                          fontSize: '0.8rem',
                          padding: '1.5rem 0.5rem',
                          border: '1px dashed var(--line-strong)',
                          borderRadius: 'var(--radius)',
                        }}
                      >
                        Empty
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Side panel */}
        <MembersPanel
          projectId={id}
          members={members}
          isAdmin={isAdmin}
          currentUserId={user.id}
          onChange={loadProject}
        />
      </div>

      <TaskModal
        open={taskModal.open}
        onClose={() => setTaskModal({ open: false, task: null })}
        onSubmit={submitTask}
        members={members}
        initial={taskModal.task}
        canReassign={isAdmin}
      />

      {/* Project settings modal */}
      <Modal open={editProject} onClose={() => setEditProject(false)} title="Project Settings">
        <form onSubmit={saveProject}>
          <div className="field">
            <label>Project name</label>
            <input
              className="input"
              value={projForm.name}
              onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea
              className="textarea"
              value={projForm.description}
              onChange={(e) => setProjForm({ ...projForm, description: e.target.value })}
            />
          </div>
          <div className="row between" style={{ marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-danger" onClick={deleteProject}>
              Delete project
            </button>
            <div className="row" style={{ gap: '0.6rem' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setEditProject(false)}>
                Cancel
              </button>
              <button className="btn btn-primary">Save</button>
            </div>
          </div>
        </form>
      </Modal>

      <style>{`
        @media (max-width: 860px) {
          .proj-grid { grid-template-columns: 1fr !important; }
          .board { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};

const TaskCard = ({ task, canEdit, canDelete, onEdit, onDelete, onMove }) => {
  const [menu, setMenu] = useState(false);
  const nextStatus = { todo: 'in_progress', in_progress: 'done', done: 'todo' };
  const nextLabel = { todo: 'Start', in_progress: 'Complete', done: 'Reopen' };

  return (
    <div
      className="card"
      style={{
        padding: '0.9rem',
        borderLeft: `3px solid ${
          task.priority === 'high'
            ? 'var(--red)'
            : task.priority === 'medium'
            ? 'var(--amber)'
            : 'var(--line-strong)'
        }`,
      }}
    >
      <div className="row between" style={{ alignItems: 'flex-start', marginBottom: '0.5rem' }}>
        <span style={{ fontWeight: 500, fontSize: '0.92rem', lineHeight: 1.3 }}>{task.title}</span>
        {(canEdit || canDelete) && (
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <button
              className="muted"
              style={{ padding: '0 0.3rem', fontSize: '1.1rem', lineHeight: 1 }}
              onClick={() => setMenu((m) => !m)}
              onBlur={() => setTimeout(() => setMenu(false), 150)}
            >
              ⋯
            </button>
            {menu && (
              <div
                className="card"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '1.5rem',
                  zIndex: 10,
                  padding: '0.3rem',
                  boxShadow: 'var(--shadow-md)',
                  minWidth: 120,
                }}
              >
                {canEdit && (
                  <button
                    className="menu-item"
                    style={menuStyle}
                    onMouseDown={onEdit}
                  >
                    Edit
                  </button>
                )}
                {canDelete && (
                  <button
                    className="menu-item"
                    style={{ ...menuStyle, color: 'var(--red)' }}
                    onMouseDown={onDelete}
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {task.description && (
        <p
          className="muted"
          style={{
            fontSize: '0.8rem',
            marginBottom: '0.6rem',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {task.description}
        </p>
      )}

      <div className="row wrap" style={{ gap: '0.35rem', marginBottom: '0.6rem' }}>
        <PriorityBadge priority={task.priority} />
        {task.overdue && <span className="badge badge-overdue">overdue</span>}
        {task.due_date && (
          <span className="muted" style={{ fontSize: '0.74rem' }}>
            {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        )}
      </div>

      <div className="row between" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--line)' }}>
        <span className="muted" style={{ fontSize: '0.76rem' }}>
          {task.assignee_name || 'Unassigned'}
        </span>
        {canEdit && (
          <button
            className="btn btn-ghost btn-sm"
            style={{ padding: '0.2rem 0.5rem', fontSize: '0.74rem' }}
            onClick={() => onMove(nextStatus[task.status])}
          >
            {nextLabel[task.status]} →
          </button>
        )}
      </div>
    </div>
  );
};

const menuStyle = {
  display: 'block',
  width: '100%',
  textAlign: 'left',
  padding: '0.4rem 0.6rem',
  fontSize: '0.85rem',
  borderRadius: 'var(--radius)',
};
