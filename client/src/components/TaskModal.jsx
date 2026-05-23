import { useState, useEffect } from 'react';
import { Modal } from './ui.jsx';

const empty = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  assignee_id: '',
  due_date: '',
};

export const TaskModal = ({ open, onClose, onSubmit, members, initial, canReassign }) => {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(
        initial
          ? {
              title: initial.title || '',
              description: initial.description || '',
              status: initial.status || 'todo',
              priority: initial.priority || 'medium',
              assignee_id: initial.assignee_id ? String(initial.assignee_id) : '',
              due_date: initial.due_date ? initial.due_date.slice(0, 10) : '',
            }
          : empty
      );
    }
  }, [open, initial]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const payload = {
      title: form.title,
      description: form.description,
      status: form.status,
      priority: form.priority,
      assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
      due_date: form.due_date || null,
    };
    try {
      await onSubmit(payload);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Task' : 'New Task'}>
      <form onSubmit={submit}>
        <div className="field">
          <label>Title</label>
          <input className="input" value={form.title} onChange={set('title')} required autoFocus />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea className="textarea" value={form.description} onChange={set('description')} />
        </div>
        <div className="row" style={{ gap: '0.75rem' }}>
          <div className="field grow">
            <label>Status</label>
            <select className="select" value={form.status} onChange={set('status')}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div className="field grow">
            <label>Priority</label>
            <select className="select" value={form.priority} onChange={set('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>
        <div className="row" style={{ gap: '0.75rem' }}>
          <div className="field grow">
            <label>Assignee {!canReassign && <span className="muted">(admin only)</span>}</label>
            <select
              className="select"
              value={form.assignee_id}
              onChange={set('assignee_id')}
              disabled={!canReassign}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field grow">
            <label>Due date</label>
            <input className="input" type="date" value={form.due_date} onChange={set('due_date')} />
          </div>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : initial ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
