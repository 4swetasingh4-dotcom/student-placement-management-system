import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function ProfilePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.studentId) {
      setLoading(false);
      return;
    }
    api.students
      .get(user.studentId)
      .then((res) => setProfile(res.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [user, showToast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.students.update(profile.id, {
        full_name: profile.full_name,
        phone: profile.phone,
        cgpa: profile.cgpa,
        active_backlogs: profile.active_backlogs,
        skills: profile.skills,
        resume_url: profile.resume_url
      });
      setProfile((prev) => ({ ...prev, ...res.data }));
      showToast('Your student profile has been updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card">Loading profile...</div>;
  if (!profile) return <div className="card">No student profile linked to this account.</div>;

  return (
    <div style={{ maxWidth: 820 }}>
      <div className="page-header">
        <div>
          <h2 style={{ margin: 0 }}>My Student Profile</h2>
          <p className="page-subtitle">Keep your academic metrics, skills, and resume link up to date for recruiters.</p>
        </div>
        <StatusBadge status={profile.placement_status} />
      </div>

      <form onSubmit={handleSave} className="card form-grid">
        <div className="form-field">
          <label>Roll Number</label>
          <input value={profile.roll_number} disabled />
        </div>
        <div className="form-field">
          <label>Department</label>
          <input value={`${profile.department} (${profile.graduation_year})`} disabled />
        </div>
        <div className="form-field">
          <label>Full Name</label>
          <input
            required
            value={profile.full_name}
            onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label>Phone</label>
          <input
            required
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label>Current CGPA</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max="10"
            required
            value={profile.cgpa}
            onChange={(e) => setProfile({ ...profile, cgpa: Number(e.target.value) })}
          />
        </div>
        <div className="form-field">
          <label>Active Backlogs</label>
          <input
            type="number"
            min="0"
            required
            value={profile.active_backlogs}
            onChange={(e) => setProfile({ ...profile, active_backlogs: Number(e.target.value) })}
          />
        </div>
        <div className="form-field full-span">
          <label>Resume URL</label>
          <input
            type="url"
            placeholder="https://drive.google.com/..."
            value={profile.resume_url || ''}
            onChange={(e) => setProfile({ ...profile, resume_url: e.target.value })}
          />
        </div>
        <div className="form-field full-span">
          <label>Skills (comma separated)</label>
          <input
            value={profile.skills || ''}
            onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
          />
        </div>
        <div className="full-span" style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
