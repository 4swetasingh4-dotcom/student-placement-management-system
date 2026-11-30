import { useEffect, useState } from 'react';
import { Award, Briefcase, Building2, CheckCircle2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function DashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.dashboard
      .stats()
      .then((res) => setData(res.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) {
    return <div className="card">Loading placement metrics...</div>;
  }

  if (!data) {
    return <div className="card">Unable to load dashboard metrics.</div>;
  }

  const { summary, departmentBreakdown, recentApplications, openDrives } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 style={{ margin: 0 }}>Campus Placement Dashboard</h2>
          <p className="page-subtitle">Real-time snapshot of student placements, hiring drives, and offers.</p>
        </div>
        <Link to="/jobs" className="btn btn-primary">
          Explore Job Openings
        </Link>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Students Registered"
          value={summary.total_students}
          helper={`${summary.placed_students} placed (${summary.placement_rate}%)`}
          icon={Users}
          color="#4f46e5"
          bg="#eef2ff"
        />
        <StatCard
          label="Partner Companies"
          value={summary.total_companies}
          helper={`${summary.open_jobs} active job drives`}
          icon={Building2}
          color="#0284c7"
          bg="#f0f9ff"
        />
        <StatCard
          label="Highest Package"
          value={`${summary.highest_package_lpa} LPA`}
          helper={summary.avg_offered_ctc ? `Avg offer: ${summary.avg_offered_ctc} LPA` : `${summary.total_openings} open positions`}
          icon={Award}
          color="#059669"
          bg="#ecfdf5"
        />
        <StatCard
          label="Total Applications"
          value={summary.total_applications}
          helper={`${summary.selected_count} selected · ${summary.interview_count} interviews`}
          icon={CheckCircle2}
          color="#d97706"
          bg="#fffbeb"
        />
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Department Placement Progress</h3>
            <span className="muted">Avg CGPA: {summary.average_cgpa}</span>
          </div>
          {departmentBreakdown.length === 0 ? (
            <p className="muted">No student records yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {departmentBreakdown.map((dept) => {
                const pct = dept.total > 0 ? Math.round((dept.placed / dept.total) * 100) : 0;
                return (
                  <div key={dept.department}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.875rem' }}>
                      <strong>{dept.department}</strong>
                      <span className="muted">
                        {dept.placed} / {dept.total} placed ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Upcoming Open Drives</h3>
            <Link to="/jobs" className="muted">
              View all
            </Link>
          </div>
          {openDrives.length === 0 ? (
            <p className="muted">No active drives at the moment.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {openDrives.map((job) => (
                <div
                  key={job.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    paddingBottom: 10,
                    borderBottom: '1px solid var(--border-color)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{job.title}</div>
                    <div className="muted">
                      {job.company_name} · {job.package_lpa} LPA · {job.openings} openings
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <StatusBadge status={job.tier} />
                    <div className="muted" style={{ marginTop: 4 }}>
                      Due {String(job.deadline).slice(0, 10)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Placement Applications</h3>
          <Link to="/applications" className="muted">
            Manage pipeline
          </Link>
        </div>
        {recentApplications.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="muted">
            <Briefcase size={16} /> No placement applications recorded yet.
          </div>
        ) : (
          <div className="table-wrap" style={{ border: 'none', boxShadow: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Role</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Offered CTC</th>
                </tr>
              </thead>
              <tbody>
                {recentApplications.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <strong>{app.student_name}</strong>
                    </td>
                    <td>{app.roll_number}</td>
                    <td>{app.job_title}</td>
                    <td>{app.company_name}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td>{app.offered_ctc_lpa ? `${app.offered_ctc_lpa} LPA` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
