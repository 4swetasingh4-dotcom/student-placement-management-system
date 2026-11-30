import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { setDbExecutor } from '../src/config/db.js';
import { signToken } from '../src/middleware/auth.js';
import { evaluateEligibility } from '../src/controllers/jobController.js';

let server;
let baseUrl;
let adminToken;
let studentToken;

// In-memory mock store for testing REST APIs without requiring a live MySQL daemon
const dbState = {
  users: [],
  students: [],
  companies: [],
  jobs: [],
  applications: [],
  nextId: { users: 10, students: 10, companies: 10, jobs: 10, applications: 10 }
};

function resetDbState() {
  const adminHash = bcrypt.hashSync('Admin@123', 6);
  const studentHash = bcrypt.hashSync('Student@123', 6);

  dbState.users = [
    { id: 1, name: 'Dr. Ananya Sharma', email: 'admin@college.edu', password_hash: adminHash, role: 'admin' },
    { id: 2, name: 'Priya Nair', email: 'priya.nair@college.edu', password_hash: studentHash, role: 'student' }
  ];
  dbState.students = [
    {
      id: 1,
      user_id: 2,
      roll_number: 'CS2023014',
      full_name: 'Priya Nair',
      email: 'priya.nair@college.edu',
      phone: '+91-9876543211',
      department: 'Computer Science',
      graduation_year: 2027,
      cgpa: 9.1,
      active_backlogs: 0,
      skills: 'React.js, Node.js, MySQL',
      resume_url: 'https://example.com/priya.pdf',
      placement_status: 'Unplaced',
      created_at: new Date().toISOString()
    }
  ];
  dbState.companies = [
    {
      id: 1,
      name: 'Apex Cloud Technologies',
      industry: 'Cloud & SaaS',
      location: 'Bengaluru',
      website: 'https://apexcloud.example.com',
      tier: 'Super Dream',
      hr_name: 'Kiran Deshmukh',
      hr_email: 'kiran@apexcloud.example.com',
      hr_phone: '+91-80-44556677',
      description: 'Cloud infrastructure company',
      created_at: new Date().toISOString()
    }
  ];
  dbState.jobs = [
    {
      id: 1,
      company_id: 1,
      title: 'Software Development Engineer - I',
      job_type: 'Full-Time',
      package_lpa: 18.5,
      location: 'Bengaluru',
      eligible_departments: 'Computer Science, Information Technology',
      min_cgpa: 8.0,
      max_backlogs: 0,
      openings: 5,
      deadline: '2027-02-28',
      status: 'Open',
      description: 'Full-stack engineering role'
    }
  ];
  dbState.applications = [];
  dbState.nextId = { users: 10, students: 10, companies: 10, jobs: 10, applications: 10 };
}

function createMockExecutor() {
  const execQuery = async (sql, params = []) => {
    const normalized = sql.replace(/\s+/g, ' ').trim();

    if (normalized.startsWith('SELECT 1 AS ok')) {
      return [{ ok: 1 }];
    }

    // Dashboard queries
    if (normalized.includes('AS total_students')) {
      return [{
        total_students: dbState.students.length,
        placed_students: dbState.students.filter((s) => s.placement_status === 'Placed').length,
        unplaced_students: dbState.students.filter((s) => s.placement_status === 'Unplaced').length,
        average_cgpa: 9.1
      }];
    }
    if (normalized.includes('AS total_companies')) {
      return [{ total_companies: dbState.companies.length }];
    }
    if (normalized.includes('AS total_jobs')) {
      return [{
        total_jobs: dbState.jobs.length,
        open_jobs: dbState.jobs.filter((j) => j.status === 'Open').length,
        total_openings: 5,
        highest_package_lpa: 18.5
      }];
    }
    if (normalized.includes('AS total_applications')) {
      return [{
        total_applications: dbState.applications.length,
        selected_count: dbState.applications.filter((a) => a.status === 'Selected').length,
        interview_count: 0,
        shortlisted_count: 0,
        avg_offered_ctc: 0
      }];
    }
    if (normalized.includes('GROUP BY department')) {
      return [{ department: 'Computer Science', total: dbState.students.length, placed: 0 }];
    }
    if (normalized.includes('LIMIT 6')) {
      return [];
    }
    if (normalized.includes('LIMIT 5')) {
      return dbState.jobs.map((j) => ({ ...j, company_name: 'Apex Cloud Technologies', tier: 'Super Dream' }));
    }

    // Auth queries
    if (normalized.includes('FROM users u LEFT JOIN students s ON s.user_id = u.id WHERE u.email = ?')) {
      const user = dbState.users.find((u) => u.email === params[0]);
      if (!user) return [];
      const student = dbState.students.find((s) => s.user_id === user.id);
      return [{ ...user, student_id: student?.id ?? null }];
    }
    if (normalized.includes('FROM users u LEFT JOIN students s ON s.user_id = u.id WHERE u.id = ?')) {
      const user = dbState.users.find((u) => u.id === params[0]);
      if (!user) return [];
      const student = dbState.students.find((s) => s.user_id === user.id);
      return [{ ...user, student_id: student?.id ?? null, created_at: new Date().toISOString() }];
    }
    if (normalized.startsWith('SELECT id FROM users WHERE email = ?')) {
      return dbState.users.filter((u) => u.email === params[0]).map((u) => ({ id: u.id }));
    }
    if (normalized.startsWith('INSERT INTO users')) {
      const id = dbState.nextId.users++;
      dbState.users.push({ id, name: params[0], email: params[1], password_hash: params[2], role: params[3] });
      return { insertId: id };
    }

    // Students queries
    if (normalized.includes('FROM students s LEFT JOIN applications a')) {
      return dbState.students.map((s) => ({
        ...s,
        application_count: dbState.applications.filter((a) => a.student_id === s.id).length
      }));
    }
    if (normalized.startsWith('SELECT * FROM students WHERE id = ?')) {
      return dbState.students.filter((s) => s.id === params[0]);
    }
    if (normalized.startsWith('SELECT id FROM students WHERE email = ?')) {
      return dbState.students.filter((s) => s.email === params[0]).map((s) => ({ id: s.id }));
    }
    if (normalized.startsWith('INSERT INTO students')) {
      const id = dbState.nextId.students++;
      const hasUserId = normalized.includes('(user_id,');
      const offset = hasUserId ? 1 : 0;
      const newStudent = {
        id,
        user_id: hasUserId ? params[0] : null,
        roll_number: params[0 + offset],
        full_name: params[1 + offset],
        email: params[2 + offset],
        phone: params[3 + offset],
        department: params[4 + offset],
        graduation_year: params[5 + offset],
        cgpa: params[6 + offset],
        active_backlogs: params[7 + offset],
        skills: params[8 + offset],
        resume_url: params[9 + offset],
        placement_status: hasUserId ? 'Unplaced' : params[10] || 'Unplaced',
        created_at: new Date().toISOString()
      };
      dbState.students.push(newStudent);
      return { insertId: id };
    }
    if (normalized.startsWith('UPDATE students SET placement_status =')) {
      const status = normalized.includes("'Placed'") ? 'Placed' : 'Unplaced';
      const student = dbState.students.find((s) => s.id === params[0]);
      if (student) student.placement_status = status;
      return { affectedRows: student ? 1 : 0 };
    }
    if (normalized.startsWith('UPDATE students SET')) {
      const id = params[params.length - 1];
      const s = dbState.students.find((st) => st.id === id);
      if (!s) return { affectedRows: 0 };
      Object.assign(s, {
        roll_number: params[0],
        full_name: params[1],
        email: params[2],
        phone: params[3],
        department: params[4],
        graduation_year: params[5],
        cgpa: params[6],
        active_backlogs: params[7],
        skills: params[8],
        resume_url: params[9],
        placement_status: params[10]
      });
      return { affectedRows: 1 };
    }
    if (normalized.startsWith('DELETE FROM students WHERE id = ?')) {
      const idx = dbState.students.findIndex((s) => s.id === params[0]);
      if (idx === -1) return { affectedRows: 0 };
      dbState.students.splice(idx, 1);
      return { affectedRows: 1 };
    }

    // Companies queries
    if (normalized.includes('FROM companies c LEFT JOIN jobs j')) {
      return dbState.companies.map((c) => ({
        ...c,
        total_jobs: dbState.jobs.filter((j) => j.company_id === c.id).length,
        open_jobs: dbState.jobs.filter((j) => j.company_id === c.id && j.status === 'Open').length
      }));
    }
    if (normalized.startsWith('SELECT * FROM companies WHERE id = ?')) {
      return dbState.companies.filter((c) => c.id === params[0]);
    }
    if (normalized.startsWith('SELECT id FROM companies WHERE id = ?')) {
      return dbState.companies.filter((c) => c.id === params[0]).map((c) => ({ id: c.id }));
    }
    if (normalized.startsWith('INSERT INTO companies')) {
      const id = dbState.nextId.companies++;
      dbState.companies.push({
        id,
        name: params[0],
        industry: params[1],
        location: params[2],
        website: params[3],
        tier: params[4],
        hr_name: params[5],
        hr_email: params[6],
        hr_phone: params[7],
        description: params[8],
        created_at: new Date().toISOString()
      });
      return { insertId: id };
    }
    if (normalized.startsWith('UPDATE companies SET')) {
      const id = params[params.length - 1];
      const c = dbState.companies.find((comp) => comp.id === id);
      if (!c) return { affectedRows: 0 };
      Object.assign(c, {
        name: params[0],
        industry: params[1],
        location: params[2],
        website: params[3],
        tier: params[4],
        hr_name: params[5],
        hr_email: params[6],
        hr_phone: params[7],
        description: params[8]
      });
      return { affectedRows: 1 };
    }
    if (normalized.startsWith('DELETE FROM companies WHERE id = ?')) {
      const idx = dbState.companies.findIndex((c) => c.id === params[0]);
      if (idx === -1) return { affectedRows: 0 };
      dbState.companies.splice(idx, 1);
      return { affectedRows: 1 };
    }

    // Jobs queries
    if (normalized.startsWith('SELECT * FROM jobs WHERE company_id = ?')) {
      return dbState.jobs.filter((j) => j.company_id === params[0]);
    }
    if (normalized.includes('FROM jobs j JOIN companies c ON j.company_id = c.id LEFT JOIN applications')) {
      return dbState.jobs.map((j) => {
        const company = dbState.companies.find((c) => c.id === j.company_id) || {};
        return {
          ...j,
          company_name: company.name || 'Unknown',
          company_tier: company.tier || 'Core',
          company_industry: company.industry || '',
          applicant_count: dbState.applications.filter((a) => a.job_id === j.id).length
        };
      });
    }
    if (normalized.includes('FROM jobs j JOIN companies c ON j.company_id = c.id WHERE j.id = ?')) {
      const job = dbState.jobs.find((j) => j.id === params[0]);
      if (!job) return [];
      const company = dbState.companies.find((c) => c.id === job.company_id) || {};
      return [{ ...job, company_name: company.name, company_tier: company.tier }];
    }
    if (normalized.startsWith('SELECT * FROM jobs WHERE id = ?')) {
      return dbState.jobs.filter((j) => j.id === params[0]);
    }
    if (normalized.startsWith('INSERT INTO jobs')) {
      const id = dbState.nextId.jobs++;
      dbState.jobs.push({
        id,
        company_id: params[0],
        title: params[1],
        job_type: params[2],
        package_lpa: params[3],
        location: params[4],
        eligible_departments: params[5],
        min_cgpa: params[6],
        max_backlogs: params[7],
        openings: params[8],
        deadline: params[9],
        status: params[10],
        description: params[11]
      });
      return { insertId: id };
    }
    if (normalized.startsWith('DELETE FROM jobs WHERE id = ?')) {
      const idx = dbState.jobs.findIndex((j) => j.id === params[0]);
      if (idx === -1) return { affectedRows: 0 };
      dbState.jobs.splice(idx, 1);
      return { affectedRows: 1 };
    }

    // Applications queries
    if (normalized.startsWith('SELECT job_id, id, status FROM applications WHERE student_id = ?')) {
      return dbState.applications.filter((a) => a.student_id === params[0]);
    }
    if (normalized.startsWith('SELECT id FROM applications WHERE student_id = ? AND job_id = ?')) {
      return dbState.applications.filter((a) => a.student_id === params[0] && a.job_id === params[1]);
    }
    if (normalized.startsWith('SELECT * FROM applications WHERE id = ?')) {
      return dbState.applications.filter((a) => a.id === params[0]);
    }
    if (normalized.includes('FROM applications a JOIN students s')) {
      let list = dbState.applications;
      if (normalized.includes('WHERE a.id = ?')) {
        list = list.filter((a) => a.id === params[0]);
      } else if (normalized.includes('a.student_id = ?')) {
        list = list.filter((a) => a.student_id === params[0]);
      }
      return list.map((a) => {
        const s = dbState.students.find((st) => st.id === a.student_id) || {};
        const j = dbState.jobs.find((jb) => jb.id === a.job_id) || {};
        const c = dbState.companies.find((co) => co.id === j.company_id) || {};
        return {
          ...a,
          roll_number: s.roll_number,
          student_name: s.full_name,
          student_email: s.email,
          department: s.department,
          cgpa: s.cgpa,
          job_title: j.title,
          job_type: j.job_type,
          package_lpa: j.package_lpa,
          company_id: c.id,
          company_name: c.name,
          company_tier: c.tier
        };
      });
    }
    if (normalized.startsWith('INSERT INTO applications')) {
      const id = dbState.nextId.applications++;
      dbState.applications.push({
        id,
        student_id: params[0],
        job_id: params[1],
        status: params[2],
        cover_note: params[3],
        remarks: params[4],
        interview_date: null,
        offered_ctc_lpa: null,
        applied_at: new Date().toISOString()
      });
      return { insertId: id };
    }
    if (normalized.startsWith('UPDATE applications SET')) {
      const id = params[params.length - 1];
      const appRow = dbState.applications.find((a) => a.id === id);
      if (!appRow) return { affectedRows: 0 };
      Object.assign(appRow, {
        status: params[0],
        cover_note: params[1],
        interview_date: params[2],
        offered_ctc_lpa: params[3],
        remarks: params[4]
      });
      return { affectedRows: 1 };
    }
    if (normalized.startsWith('DELETE FROM applications WHERE id = ?')) {
      const idx = dbState.applications.findIndex((a) => a.id === params[0]);
      if (idx === -1) return { affectedRows: 0 };
      dbState.applications.splice(idx, 1);
      return { affectedRows: 1 };
    }

    return [];
  };

  return {
    query: execQuery,
    ping: async () => true,
    withTransaction: async (cb) => cb({ query: execQuery })
  };
}

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  return { status: res.status, body: json };
}

describe('Student Placement Management System REST APIs', () => {
  before(async () => {
    setDbExecutor(createMockExecutor());
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
    adminToken = signToken({ id: 1, email: 'admin@college.edu', name: 'Dr. Ananya Sharma', role: 'admin' });
    studentToken = signToken({ id: 2, email: 'priya.nair@college.edu', name: 'Priya Nair', role: 'student', studentId: 1 });
  });

  after(async () => {
    setDbExecutor(null);
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    resetDbState();
  });

  it('GET /api/health returns connected status', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('enforces authentication and role-based authorization', async () => {
    const unauth = await api('/api/students');
    assert.equal(unauth.status, 401);

    const forbidden = await api('/api/students', { token: studentToken });
    assert.equal(forbidden.status, 403);
  });

  it('POST /api/auth/login validates credentials and returns JWT', async () => {
    const bad = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@college.edu', password: 'WrongPassword' }
    });
    assert.equal(bad.status, 401);

    const good = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@college.edu', password: 'Admin@123' }
    });
    assert.equal(good.status, 200);
    assert.ok(good.body.data.token);
    assert.equal(good.body.data.user.role, 'admin');
  });

  it('supports full Student CRUD with validation', async () => {
    const invalid = await api('/api/students', {
      method: 'POST',
      token: adminToken,
      body: {
        roll_number: 'CS999',
        full_name: 'Test Student',
        email: 'test@college.edu',
        phone: '9999999999',
        department: 'Computer Science',
        graduation_year: 2027,
        cgpa: 12.5
      }
    });
    assert.equal(invalid.status, 400);

    const created = await api('/api/students', {
      method: 'POST',
      token: adminToken,
      body: {
        roll_number: 'CS2023099',
        full_name: 'Karan Mehta',
        email: 'karan@college.edu',
        phone: '+91-9811122233',
        department: 'Computer Science',
        graduation_year: 2027,
        cgpa: 8.4
      }
    });
    assert.equal(created.status, 201);
    const createdId = created.body.data.id;

    const updated = await api(`/api/students/${createdId}`, {
      method: 'PUT',
      token: adminToken,
      body: { cgpa: 8.75 }
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.cgpa, 8.75);

    const deleted = await api(`/api/students/${createdId}`, {
      method: 'DELETE',
      token: adminToken
    });
    assert.equal(deleted.status, 200);
  });

  it('supports Company and Job CRUD', async () => {
    const comp = await api('/api/companies', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'NovaTech Systems',
        industry: 'AI & Data',
        location: 'Bengaluru',
        tier: 'Dream',
        hr_name: 'Rahul Bose',
        hr_email: 'hr@novatech.example.com'
      }
    });
    assert.equal(comp.status, 201);

    const job = await api('/api/jobs', {
      method: 'POST',
      token: adminToken,
      body: {
        company_id: comp.body.data.id,
        title: 'Backend Engineer',
        job_type: 'Full-Time',
        package_lpa: 14,
        location: 'Bengaluru',
        eligible_departments: 'Computer Science',
        min_cgpa: 7.5,
        deadline: '2027-04-01'
      }
    });
    assert.equal(job.status, 201);
    assert.equal(job.body.data.title, 'Backend Engineer');
  });

  it('evaluates eligibility and syncs student placement status when Selected', async () => {
    const ineligible = evaluateEligibility(
      { department: 'Mechanical', cgpa: 6.2, active_backlogs: 2, placement_status: 'Unplaced' },
      { status: 'Open', min_cgpa: 8.0, max_backlogs: 0, eligible_departments: 'Computer Science' }
    );
    assert.equal(ineligible.eligible, false);
    assert.equal(ineligible.reasons.length, 3);

    // Student applies for job 1
    const applied = await api('/api/applications', {
      method: 'POST',
      token: studentToken,
      body: { job_id: 1, cover_note: 'Excited to contribute!' }
    });
    assert.equal(applied.status, 201);
    const appId = applied.body.data.id;

    // Duplicate application blocked
    const dup = await api('/api/applications', {
      method: 'POST',
      token: studentToken,
      body: { job_id: 1 }
    });
    assert.equal(dup.status, 409);

    // Admin marks application Selected -> student becomes Placed
    const selected = await api(`/api/applications/${appId}`, {
      method: 'PUT',
      token: adminToken,
      body: { status: 'Selected', offered_ctc_lpa: 18.5 }
    });
    assert.equal(selected.status, 200);
    assert.equal(dbState.students[0].placement_status, 'Placed');
  });
});
