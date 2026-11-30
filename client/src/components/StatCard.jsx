export default function StatCard({ label, value, helper, icon: Icon, color = '#4f46e5', bg = '#eef2ff' }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {helper && <div className="stat-helper">{helper}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ backgroundColor: bg, color }}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
