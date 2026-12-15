export default function EmptyState({ icon: Icon, title, description, action, compact = false }) {
  return (
    <div className={compact ? 'empty-state empty-state-compact' : 'empty-state'}>
      {Icon && (
        <span className="empty-state-icon">
          <Icon size={compact ? 18 : 22} />
        </span>
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
