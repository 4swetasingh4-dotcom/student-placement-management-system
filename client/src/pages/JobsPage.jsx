import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Calendar, CheckCircle, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';

const JOB_TYPES = ['Full-Time', 'Internship', 'Internship + PPO'];
const JOB_STATUSES = ['Open', 'Closed', 'On Hold'];

const EMPTY_JOB = {
  company_id: '',
  title: '',
  job_type: 'Full-Time',
  package_lpa: 10,
  location: '',
  eligible_departments: 'Computer Science, Information Technology',
  min_cgpa: 7.0,
  max_backlogs: 0,
  openings: 3,
  deadline: '2027-03-31',
  status: 'Open',
  description: ''
};

export default function JobsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_JOB);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [applyTarget, setApplyTarget] = useState(null);
  const [coverNote, setCoverNote] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, companiesRes] = await Promise.all([
        api.jobs.list({ search, status: statusFilter, job_type: typeFilter }),
        api.companies.list()
      ]);
      setJobs(jobsRes.data);
      setCompanies(companiesRes.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter, showToast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_JOB,
      company_id: companies[0]?.id || ''
    });
    setModalOpen(true);
  };

  const openEdit = (job) => {
    setEditing(job);
    setForm({
      company_id: job.company_id,
      title: job.title,
      job_type: job.job_type,
      package_lpa: job.package_lpa,
      location: job.location,
      eligible_departments: job.eligible_departments,
      min_cgpa: job.min_cgpa,
      max_backlogs: job.max_backlogs,
      openings: job.openings,
      deadline: String(job.deadline).slice(0, 10),
      status: job.status,
      description: job.description || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.jobs.update(editing.id, form);
        showToast('Job opportunity updated.', 'success');
      } else {
        await api.jobs.create(form);
        showToast('Job opportunity posted.', 'success');
      }
      setModalOpen(false);
      loadJobs();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.jobs.remove(deleteTarget.id);
      showToast('Job opportunity deleted.', 'success');
      setDeleteTarget(null);
      loadJobs();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!applyTarget) return;
    setSaving(true);
    try {
      await api.applications.create({ job_id: applyTarget.id, cover_note: coverNote });
      showToast(`Applied to ${applyTarget.title} at ${applyTarget.company_name}!`, 'success');
      setApplyTarget(null);
      setCoverNote('');
      loadJobs();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 style={{ margin: 0 }}>Job Opportunities</h2>
          <p className="page-subtitle">Browse active campus recruitment drives, eligibility rules, and compensation packages.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Post Job Opportunity
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            placeholder="Search by job role, company, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          {JOB_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select className="filter-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="ALL">All Job Types</option>
          {JOB_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">Loading job opportunities...</div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job opportunities found"
          description="Try adjusting your search filters or check back for upcoming drives."
        />
      ) : (
        <div className="cards-grid">
          {jobs.map((job) => {
            const eligible = job.eligibility?.eligible ?? true;
            const reasons = job.eligibility?.reasons ?? [];
            const alreadyApplied = Boolean(job.my_application);

            return (
              <div key={job.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{job.title}</h3>
                    <div className="muted" style={{ marginTop: 2 }}>
                      {job.company_name} · <StatusBadge status={job.company_tier} />
                    </div>
                  </div>
                  <StatusBadge status={job.status} />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.86rem' }}>
                  <span>
                    <strong>{job.package_lpa} LPA</strong> ({job.job_type})
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }} className="muted">
                    <MapPin size={14} /> {job.location}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }} className="muted">
                    <Calendar size={14} /> Due {String(job.deadline).slice(0, 10)}
                  </span>
                </div>

                {job.description && (
                  <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {job.description}
                  </p>
                )}

                <div
                  style={{
                    background: 'var(--bg-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 12px',
                    fontSize: '0.8125rem'
                  }}
                >
                  <div>
                    <strong>Min CGPA:</strong> {Number(job.min_cgpa).toFixed(2)} · <strong>Max Backlogs:</strong>{' '}
                    {job.max_backlogs} · <strong>Openings:</strong> {job.openings}
                  </div>
                  <div style={{ marginTop: 4 }} className="muted">
                    <strong>Departments:</strong> {job.eligible_departments}
                  </div>
                </div>

                {!isAdmin && job.eligibility && (
                  <div>
                    {alreadyApplied ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle size={15} color="var(--success)" />
                        <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                          Applied ({job.my_application.status})
                        </span>
                      </div>
                    ) : eligible ? (
                      <StatusBadge status="Eligible" />
                    ) : (
                      <div style={{ fontSize: '0.8rem', color: 'var(--danger)' }}>
                        Not eligible: {reasons.join(' · ')}
                      </div>
                    )}
                  </div>
                )}

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 12,
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span className="muted">{job.applicant_count ?? 0} applicant(s)</span>

                  {isAdmin ? (
                    <div className="icon-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(job)}>
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => setDeleteTarget(job)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={!eligible || alreadyApplied}
                      onClick={() => {
                        setApplyTarget(job);
                        setCoverNote('');
                      }}
                    >
                      {alreadyApplied ? 'Already Applied' : 'Apply Now'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        title={editing ? `Edit Job — ${editing.title}` : 'Post Job Opportunity'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="job-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Post Job'}
            </button>
          </>
        }
      >
        <form id="job-form" onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label>Company</label>
            <select
              required
              value={form.company_id}
              onChange={(e) => setForm({ ...form, company_id: Number(e.target.value) })}
            >
              <option value="">Select company...</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Job Title</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Job Type</label>
            <select value={form.job_type} onChange={(e) => setForm({ ...form, job_type: e.target.value })}>
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Package (LPA)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              required
              value={form.package_lpa}
              onChange={(e) => setForm({ ...form, package_lpa: Number(e.target.value) })}
            />
          </div>
          <div className="form-field">
            <label>Location</label>
            <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Application Deadline</label>
            <input
              type="date"
              required
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Minimum CGPA</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              required
              value={form.min_cgpa}
              onChange={(e) => setForm({ ...form, min_cgpa: Number(e.target.value) })}
            />
          </div>
          <div className="form-field">
            <label>Max Active Backlogs</label>
            <input
              type="number"
              min="0"
              required
              value={form.max_backlogs}
              onChange={(e) => setForm({ ...form, max_backlogs: Number(e.target.value) })}
            />
          </div>
          <div className="form-field">
            <label>Openings</label>
            <input
              type="number"
              min="1"
              required
              value={form.openings}
              onChange={(e) => setForm({ ...form, openings: Number(e.target.value) })}
            />
          </div>
          <div className="form-field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {JOB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field full-span">
            <label>Eligible Departments (or ALL)</label>
            <input
              required
              value={form.eligible_departments}
              onChange={(e) => setForm({ ...form, eligible_departments: e.target.value })}
            />
          </div>
          <div className="form-field full-span">
            <label>Role Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(applyTarget)}
        title={`Apply — ${applyTarget?.title}`}
        onClose={() => setApplyTarget(null)}
        maxWidth={500}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setApplyTarget(null)}>
              Cancel
            </button>
            <button type="submit" form="apply-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit Application'}
            </button>
          </>
        }
      >
        <form id="apply-form" onSubmit={handleApply} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="muted">
            Applying to <strong>{applyTarget?.company_name}</strong> ({applyTarget?.package_lpa} LPA)
          </div>
          <div className="form-field">
            <label>Cover Note (optional)</label>
            <textarea
              rows={4}
              placeholder="Highlight relevant projects, internships, or skills..."
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Job Opportunity"
        message={`Delete "${deleteTarget?.title}" at ${deleteTarget?.company_name}? Associated applications will also be removed.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={saving}
      />
    </div>
  );
}
