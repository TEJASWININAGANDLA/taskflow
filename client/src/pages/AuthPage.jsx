import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const AuthPage = () => {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const { login, signup } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await signup(form.name, form.email, form.password);
        show('Account created — welcome to TaskFlow!');
      }
      navigate('/');
    } catch (err) {
      show(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
      {/* Left — editorial panel */}
      <div
        style={{
          background: 'var(--ink)',
          color: 'var(--paper)',
          padding: '3.5rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: -80,
            right: -80,
            width: 320,
            height: 320,
            borderRadius: '50%',
            background: 'var(--accent)',
            opacity: 0.18,
            filter: 'blur(20px)',
          }}
        />
        <div className="row" style={{ gap: '0.6rem', position: 'relative' }}>
          <div
            style={{
              width: 34,
              height: 34,
              background: 'var(--accent)',
              borderRadius: 7,
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              transform: 'rotate(-4deg)',
            }}
          >
            T
          </div>
          <span className="display" style={{ fontSize: '1.5rem' }}>
            TaskFlow
          </span>
        </div>

        <div style={{ position: 'relative' }}>
          <p className="eyebrow" style={{ color: 'var(--accent-soft)', marginBottom: '1rem' }}>
            Project & Task Management
          </p>
          <h1 className="display" style={{ fontSize: '2.8rem', marginBottom: '1rem' }}>
            Ship work that
            <br />
            actually moves.
          </h1>
          <p style={{ color: 'rgba(244,240,232,0.7)', maxWidth: 380, fontSize: '1.05rem' }}>
            Organize projects, assign tasks to your team, and keep tabs on
            progress — with proper roles for admins and members.
          </p>
        </div>

        <p className="muted" style={{ color: 'rgba(244,240,232,0.4)', fontSize: '0.8rem', position: 'relative' }}>
          Built with React, Express & PostgreSQL.
        </p>
      </div>

      {/* Right — form */}
      <div style={{ display: 'grid', placeItems: 'center', padding: '2rem' }}>
        <div style={{ width: '100%', maxWidth: 360 }} className="fade-up">
          <h2 className="display" style={{ fontSize: '1.8rem', marginBottom: '0.4rem' }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="muted" style={{ marginBottom: '1.75rem', fontSize: '0.9rem' }}>
            {mode === 'login'
              ? 'Sign in to continue to your workspace.'
              : 'The first account becomes the workspace admin.'}
          </p>

          <form onSubmit={submit}>
            {mode === 'signup' && (
              <div className="field">
                <label>Full name</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={set('name')}
                  placeholder="Ada Lovelace"
                  required
                />
              </div>
            )}
            <div className="field">
              <label>Email</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="you@company.com"
                required
              />
            </div>
            <div className="field">
              <label>Password</label>
              <input
                className="input"
                type="password"
                value={form.password}
                onChange={set('password')}
                placeholder="••••••••"
                minLength={6}
                required
              />
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={busy}
            >
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="center muted" style={{ marginTop: '1.5rem', fontSize: '0.88rem' }}>
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              style={{ color: 'var(--accent)', fontWeight: 600 }}
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
