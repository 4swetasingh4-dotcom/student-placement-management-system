const VARIANT_MAP = {
  Placed: 'badge-success',
  Selected: 'badge-success',
  Open: 'badge-success',
  Eligible: 'badge-success',
  'Super Dream': 'badge-brand',
  Dream: 'badge-info',
  'Interview Scheduled': 'badge-info',
  Shortlisted: 'badge-warning',
  'On Hold': 'badge-warning',
  Applied: 'badge-brand',
  Unplaced: 'badge-warning',
  Core: 'badge-neutral',
  Startup: 'badge-brand',
  Closed: 'badge-danger',
  Rejected: 'badge-danger',
  Withdrawn: 'badge-neutral',
  'Opted Out': 'badge-neutral'
};

export default function StatusBadge({ status }) {
  const cls = VARIANT_MAP[status] || 'badge-neutral';
  return <span className={`badge ${cls}`}>{status}</span>;
}
