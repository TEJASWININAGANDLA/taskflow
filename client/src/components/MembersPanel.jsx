import { useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { RoleBadge, Modal } from './ui.jsx';

export const MembersPanel = ({ projectId, members, isAdmin, currentUserId, onChange }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ email: '', role: 'member' });
  const [busy, setBusy] = useState(false);
  const { show } = useToast();

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/projects/${projectId}/members`, form);
      show('Member added.');
      setShowAdd(false);
      setForm({ email: '', role: 'member' });
      onChange();
    } catch (err) {
      show(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (userId, role) => {
    try {
      await api.put(`/projects/${projectId}/members/${userId}`, { role });
      show('Role updated.');
      onChange();
    } catch (err) {
      show(err.message, 'error');
    }
  };

  const remove = async (userId) => {
    if (!confirm('Remove this member from the project?')) return;
    try {
      await api.del(`/projects/${projectId}/members/${userId}`);
      show('Member removed.');
      onChange();
    } catch (err) {
      show(err.message, 'error');
    }
  };

  return (
    <div className="card" style={{ padding: '1.5rem' }}>
      <div className="row between" style={{ marginBottom: '1.25rem' }}>
        <h2 className="display" style={{ fontSize: '1.3rem' }}>
          Team
        </h2>
        {isAdmin && (
          <button className="btn btn-ghost btn-sm" onClick={() => setShowAdd(true)}>
            + Add member
          </button>
        )}
      </div>

      <div className="stack" style={{ gap: '0.7rem' }}>
        {members.map((m) => (
          <div key={m.user_id} className="row between">
            <div className="row" style={{ gap: '0.7rem', minWidth: 0 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'var(--paper-2)',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  flexShrink: 0,
                }}
              >
                {m.name.charAt(0).toUpperCase()}
              </div>
              <div className="stack" style={{ minWidth: 0, lineHeight: 1.25 }}>
                <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>
                  {m.name}
                  {m.user_id === currentUserId && (
                    <span className="muted" style={{ fontWeight: 400 }}> (you)</span>
                  )}
                </span>
                <span
                  className="muted"
                  style={{
                    fontSize: '0.76rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {m.email}
                </span>
              </div>
            </div>

            <div className="row" style={{ gap: '0.5rem', flexShrink: 0 }}>
              {isAdmin && m.user_id !== currentUserId ? (
                <>
                  <select
                    className="select"
                    style={{ padding: '0.25rem 0.4rem', fontSize: '0.78rem', width: 'auto' }}
                    value={m.role}
                    onChange={(e) => changeRole(m.user_id, e.target.value)}
                  >
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                  </select>
                  <button
                    className="btn btn-danger btn-sm"
                    style={{ padding: '0.25rem 0.5rem' }}
                    onClick={() => remove(m.user_id)}
                    title="Remove"
                  >
                    ✕
                  </button>
                </>
              ) : (
                <RoleBadge role={m.role} />
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add team member">
        <p className="muted" style={{ fontSize: '0.85rem', marginTop: '-0.75rem', marginBottom: '1rem' }}>
          Enter the email of a registered user to add them to this project.
        </p>
        <form onSubmit={add}>
          <div className="field">
            <label>Email</label>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="teammate@company.com"
              required
              autoFocus
            />
          </div>
          <div className="field">
            <label>Role</label>
            <select
              className="select"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Adding…' : 'Add member'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
