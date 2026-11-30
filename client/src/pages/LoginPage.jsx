import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'Electronics & Comm',
  'Electrical',
  'Mechanical',
  'Civil'
];

export default function LoginPage() {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    roll_number: '',
    phone: '',
    department: 'Computer Science',
    graduation_year: 2027,
    cgpa: 8.0,
    active_backlogs: 0,
    skills: ''
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(loginForm);
      showToast(`Welcome back, ${user.name}!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await register(regForm);
      showToast(`Account created for ${user.name}!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (role) => {
    setMode('login');
    if (role === 'admin') {
      setLoginForm({ email: 'admin@college.edu', password: 'Admin@123' });
    } else {
      setLoginForm({ email: 'aarav.patel@college.edu', password: 'Student@123' });
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ maxWidth: mode === 'register' ? 580 : 450 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div className="brand-mark">
            <GraduationCap size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.25rem' }}>CampusHire</h1>
            <div className="muted">Student Placement Management System</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          <button
            type="button"
            className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => setMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => setMode('register')}
          >
            Student Register
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-field">
              <label htmlFor="login-email">College Email</label>
              <input
                id="login-email"
                type="email"
                required
                placeholder="name@college.edu"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                required
                placeholder="Enter your password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Signing in...' : 'Sign In'}
            </button>

            <div className="demo-box">
              <strong>Demo Credentials</strong>
              <div className="muted" style={{ marginTop: 4 }}>
                Admin: <code>admin@college.edu</code> / <code>Admin@123</code>
                <br />
                Student: <code>aarav.patel@college.edu</code> / <code>Student@123</code>
              </div>
              <div className="demo-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo('admin')}>
                  Use Admin Demo
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo('student')}>
                  Use Student Demo
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="form-grid">
            <div className="form-field">
              <label>Full Name</label>
              <input
                required
                value={regForm.name}
                onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Roll Number</label>
              <input
                required
                placeholder="CS2023101"
                value={regForm.roll_number}
                onChange={(e) => setRegForm({ ...regForm, roll_number: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Email</label>
              <input
                type="email"
                required
                value={regForm.email}
                onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Phone</label>
              <input
                required
                value={regForm.phone}
                onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Department</label>
              <select
                value={regForm.department}
                onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
              >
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
                value={regForm.graduation_year}
                onChange={(e) => setRegForm({ ...regForm, graduation_year: Number(e.target.value) })}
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
                value={regForm.cgpa}
                onChange={(e) => setRegForm({ ...regForm, cgpa: Number(e.target.value) })}
              />
            </div>
            <div className="form-field full-span">
              <label>Key Skills (comma separated)</label>
              <input
                placeholder="React.js, Node.js, MySQL, JavaScript"
                value={regForm.skills}
                onChange={(e) => setRegForm({ ...regForm, skills: e.target.value })}
              />
            </div>
            <div className="full-span">
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
                {busy ? 'Creating Account...' : 'Create Student Account'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
