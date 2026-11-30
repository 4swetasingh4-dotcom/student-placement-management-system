import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';

const APP_STATUSES = [
  'Applied',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn'
];

export default function ApplicationsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [students, setStudents] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    student_id: '',
    job_id: '',
    cover_note: '',
    override_eligibility: false
  });

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'Applied',
    interview_date: '',
    offered_ctc_lpa: '',
    remarks: ''
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const appsRes = await api.applications.list({ search, status: statusFilter });
      setApplications(appsRes.data);
      if (isAdmin) {
        const [stuRes, jobRes] = await Promise.all([api.students.list(), api.jobs.list()]);
        setStudents(stuRes.data);
        setJobs(jobRes.data);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, isAdmin, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setCreateForm({
      student_id: students[0]?.id || '',
      job_id: jobs[0]?.id || '',
      cover_note: '',
      override_eligibility: false
    });
    setCreateOpen(true);
  };

  const openEdit = (app) => {
    setEditTarget(app);
    setEditForm({
      status: app.status,
      interview_date: app.interview_date ? String(app.interview_date).slice(0, 16) : '',
      offered_ctc_lpa: app.offered_ctc_lpa ?? '',
      remarks: app.remarks || ''
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.applications.create(createForm);
      showToast('Placement application created.', 'success');
      setCreateOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      await api.applications.update(editTarget.id, editForm);
      showToast('Application status updated.', 'success');
      setEditTarget(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleWithdraw = async (app) => {
    try {
      await api.applications.update(app.id, { status: 'Withdrawn' });
      showToast('Application withdrawn.', 'info');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.applications.remove(deleteTarget.id);
      showToast('Application deleted.', 'success');
      setDeleteTarget(null);
      loadData();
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
          <h2 style={{ margin: 0 }}>Placement Applications</h2>
          <p className="page-subtitle">
            {isAdmin
              ? 'Track applicants through shortlisting, interviews, and final job offers.'
              : 'Track the status of your campus job applications and interview schedules.'}
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Record Application
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            placeholder="Search by student, roll no, job role, or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          {APP_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">Loading applications...</div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No placement applications"
          description="Applications submitted by students or recorded by the placement cell appear here."
        />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Company & Role</th>
                <th>Package</th>
                <th>Interview</th>
                <th>Status</th>
                <th>Remarks</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{app.student_name}</div>
                    <div className="muted">
                      {app.roll_number} · {app.department} ({Number(app.cgpa).toFixed(2)})
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{app.job_title}</div>
                    <div className="muted">{app.company_name}</div>
                  </td>
                  <td>
                    {app.offered_ctc_lpa ? (
                      <strong>{app.offered_ctc_lpa} LPA (Offer)</strong>
                    ) : (
                      <span>{app.package_lpa} LPA</span>
                    )}
                  </td>
                  <td>
                    {app.interview_date ? String(app.interview_date).replace('T', ' ').slice(0, 16) : '—'}
                  </td>
                  <td>
                    <StatusBadge status={app.status} />
                  </td>
                  <td style={{ maxWidth: 220 }}>
                    <span className="muted">{app.remarks || '—'}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {isAdmin ? (
                      <div className="icon-actions">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(app)}>
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => setDeleteTarget(app)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ) : app.status === 'Applied' || app.status === 'Shortlisted' ? (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleWithdraw(app)}>
                        Withdraw
                      </button>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={createOpen}
        title="Record Placement Application"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="create-app-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Submitting...' : 'Create Application'}
            </button>
          </>
        }
      >
        <form id="create-app-form" onSubmit={handleCreate} className="form-grid">
          <div className="form-field full-span">
            <label>Student</label>
            <select
              required
              value={createForm.student_id}
              onChange={(e) => setCreateForm({ ...createForm, student_id: Number(e.target.value) })}
            >
              <option value="">Select student...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.roll_number} — {s.full_name} ({s.department}, CGPA {s.cgpa})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field full-span">
            <label>Job Opportunity</label>
            <select
              required
              value={createForm.job_id}
              onChange={(e) => setCreateForm({ ...createForm, job_id: Number(e.target.value) })}
            >
              <option value="">Select job...</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.company_name} — {j.title} ({j.package_lpa} LPA)
                </option>
              ))}
            </select>
          </div>
          <div className="form-field full-span">
            <label>Cover Note</label>
            <textarea
              rows={3}
              value={createForm.cover_note}
              onChange={(e) => setCreateForm({ ...createForm, cover_note: e.target.value })}
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }} className="full-span">
            <input
              type="checkbox"
              checked={createForm.override_eligibility}
              onChange={(e) => setCreateForm({ ...createForm, override_eligibility: e.target.checked })}
            />
            Override eligibility rules (Admin exception)
          </label>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editTarget)}
        title={`Update Application — ${editTarget?.student_name}`}
        onClose={() => setEditTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </button>
            <button type="submit" form="edit-app-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Updating...' : 'Update Status'}
            </button>
          </>
        }
      >
        <form id="edit-app-form" onSubmit={handleUpdate} className="form-grid">
          <div className="form-field">
            <label>Pipeline Status</label>
            <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
              {APP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Offered CTC (LPA)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="e.g. 18.5"
              value={editForm.offered_ctc_lpa}
              onChange={(e) => setEditForm({ ...editForm, offered_ctc_lpa: e.target.value })}
            />
          </div>
          <div className="form-field full-span">
            <label>Interview Date & Time</label>
            <input
              type="datetime-local"
              value={editForm.interview_date}
              onChange={(e) => setEditForm({ ...editForm, interview_date: e.target.value })}
            />
          </div>
          <div className="form-field full-span">
            <label>Remarks / Feedback</label>
            <textarea
              rows={3}
              value={editForm.remarks}
              onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Application"
        message={`Delete ${deleteTarget?.student_name}'s application for ${deleteTarget?.job_title}?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={saving}
      />
    </div>
  );
}
