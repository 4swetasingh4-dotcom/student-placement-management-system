import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';

const DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'Electronics & Comm',
  'Electrical',
  'Mechanical',
  'Civil'
];

const EMPTY_STUDENT = {
  roll_number: '',
  full_name: '',
  email: '',
  phone: '',
  department: 'Computer Science',
  graduation_year: 2027,
  cgpa: 7.5,
  active_backlogs: 0,
  skills: '',
  resume_url: '',
  placement_status: 'Unplaced'
};

export default function StudentsPage() {
  const { showToast } = useToast();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('ALL');
  const [placementStatus, setPlacementStatus] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_STUDENT);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.students.list({ search, department, placement_status: placementStatus });
      setStudents(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, department, placementStatus, showToast]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_STUDENT);
    setModalOpen(true);
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      roll_number: student.roll_number,
      full_name: student.full_name,
      email: student.email,
      phone: student.phone,
      department: student.department,
      graduation_year: student.graduation_year,
      cgpa: student.cgpa,
      active_backlogs: student.active_backlogs,
      skills: student.skills || '',
      resume_url: student.resume_url || '',
      placement_status: student.placement_status
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.students.update(editing.id, form);
        showToast('Student profile updated.', 'success');
      } else {
        await api.students.create(form);
        showToast('Student profile created.', 'success');
      }
      setModalOpen(false);
      loadStudents();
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
      await api.students.remove(deleteTarget.id);
      showToast('Student profile deleted.', 'success');
      setDeleteTarget(null);
      loadStudents();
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
          <h2 style={{ margin: 0 }}>Student Profiles</h2>
          <p className="page-subtitle">Manage student academic records, skills, resumes, and placement status.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Student
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            placeholder="Search by name, roll number, email, or skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option value="ALL">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={placementStatus}
          onChange={(e) => setPlacementStatus(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="Unplaced">Unplaced</option>
          <option value="Placed">Placed</option>
          <option value="Opted Out">Opted Out</option>
        </select>
      </div>

      {loading ? (
        <div className="card">Loading students...</div>
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching students"
          description="Try clearing filters or register a new student profile."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add Student
            </button>
          }
        />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Student</th>
                <th>Department</th>
                <th>CGPA</th>
                <th>Backlogs</th>
                <th>Skills</th>
                <th>Applications</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>
                    <code>{s.roll_number}</code>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{s.full_name}</div>
                    <div className="muted">{s.email}</div>
                  </td>
                  <td>
                    <div>{s.department}</div>
                    <div className="muted">Batch {s.graduation_year}</div>
                  </td>
                  <td>
                    <strong>{Number(s.cgpa).toFixed(2)}</strong>
                  </td>
                  <td>{s.active_backlogs}</td>
                  <td>
                    <div className="skill-tags">
                      {(s.skills || '')
                        .split(',')
                        .map((item) => item.trim())
                        .filter(Boolean)
                        .slice(0, 3)
                        .map((skill) => (
                          <span key={skill} className="skill-tag">
                            {skill}
                          </span>
                        ))}
                    </div>
                  </td>
                  <td>{s.application_count ?? 0}</td>
                  <td>
                    <StatusBadge status={s.placement_status} />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="icon-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(s)} title="Edit">
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => setDeleteTarget(s)}
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        title={editing ? `Edit Student — ${editing.roll_number}` : 'Add New Student'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="student-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Student'}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label>Roll Number</label>
            <input
              required
              value={form.roll_number}
              onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Full Name</label>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Phone</label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Department</label>
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Graduation Year</label>
            <input
              type="number"
              required
              value={form.graduation_year}
              onChange={(e) => setForm({ ...form, graduation_year: Number(e.target.value) })}
            />
          </div>
          <div className="form-field">
            <label>CGPA (0 - 10)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              required
              value={form.cgpa}
              onChange={(e) => setForm({ ...form, cgpa: Number(e.target.value) })}
            />
          </div>
          <div className="form-field">
            <label>Active Backlogs</label>
            <input
              type="number"
              min="0"
              required
              value={form.active_backlogs}
              onChange={(e) => setForm({ ...form, active_backlogs: Number(e.target.value) })}
            />
          </div>
          <div className="form-field">
            <label>Placement Status</label>
            <select
              value={form.placement_status}
              onChange={(e) => setForm({ ...form, placement_status: e.target.value })}
            >
              <option value="Unplaced">Unplaced</option>
              <option value="Placed">Placed</option>
              <option value="Opted Out">Opted Out</option>
            </select>
          </div>
          <div className="form-field">
            <label>Resume URL</label>
            <input
              type="url"
              placeholder="https://..."
              value={form.resume_url}
              onChange={(e) => setForm({ ...form, resume_url: e.target.value })}
            />
          </div>
          <div className="form-field full-span">
            <label>Skills (comma separated)</label>
            <input
              placeholder="React.js, JavaScript, Node.js, MySQL"
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Student Profile"
        message={`Remove ${deleteTarget?.full_name} (${deleteTarget?.roll_number})? Their associated placement applications will also be deleted.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={saving}
      />
    </div>
  );
}
