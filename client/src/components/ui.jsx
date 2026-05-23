export const Modal = ({ open, onClose, title, children, width = 480 }) => {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(31,27,22,0.45)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        zIndex: 50,
        animation: 'fadeUp 0.2s ease both',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card"
        style={{
          width: '100%',
          maxWidth: width,
          padding: '1.75rem',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        {title && (
          <h2 className="display" style={{ fontSize: '1.4rem', marginBottom: '1.25rem' }}>
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>
  );
};

const STATUS_LABEL = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };

export const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status}`}>{STATUS_LABEL[status] || status}</span>
);

export const PriorityBadge = ({ priority }) => (
  <span className={`badge badge-${priority}`}>{priority}</span>
);

export const RoleBadge = ({ role }) => (
  <span className={`badge badge-${role}`}>{role}</span>
);
