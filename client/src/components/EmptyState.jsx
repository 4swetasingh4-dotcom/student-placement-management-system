export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card empty-state">
      {Icon && <Icon size={36} style={{ marginBottom: 10, opacity: 0.55 }} />}
      <h3 style={{ margin: '0 0 6px', color: 'var(--text-primary)' }}>{title}</h3>
      {description && <p style={{ margin: '0 0 16px', fontSize: '0.9rem' }}>{description}</p>}
      {action}
    </div>
  );
}
