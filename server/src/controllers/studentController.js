import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  parsePositiveId,
  requireFields,
  validateEmail,
  validateEnum,
  validateNumberRange
} from '../middleware/validate.js';

const PLACEMENT_STATUSES = ['Unplaced', 'Placed', 'Opted Out'];

function validateStudentPayload(body, isPartial = false) {
  if (!isPartial) {
    requireFields(body, ['roll_number', 'full_name', 'email', 'phone', 'department', 'graduation_year']);
  }
  if (body.email !== undefined) validateEmail(body.email);
  if (body.cgpa !== undefined) validateNumberRange(body.cgpa, { min: 0, max: 10, label: 'CGPA' });
  if (body.active_backlogs !== undefined) {
    validateNumberRange(body.active_backlogs, { min: 0, max: 20, label: 'Active backlogs' });
  }
  if (body.graduation_year !== undefined) {
    validateNumberRange(body.graduation_year, { min: 2000, max: 2100, label: 'Graduation year' });
  }
  if (body.placement_status !== undefined) {
    validateEnum(body.placement_status, PLACEMENT_STATUSES, 'Placement status');
  }
}

export async function listStudents(req, res) {
  const { search, department, placement_status, min_cgpa } = req.query;
  const conditions = [];
  const params = [];

  if (search) {
    const pattern = `%${String(search).trim()}%`;
    conditions.push('(s.full_name LIKE ? OR s.roll_number LIKE ? OR s.email LIKE ? OR s.skills LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }
  if (department && department !== 'ALL') {
    conditions.push('s.department = ?');
    params.push(String(department).trim());
  }
  if (placement_status && placement_status !== 'ALL') {
    conditions.push('s.placement_status = ?');
    params.push(String(placement_status).trim());
  }
  if (min_cgpa !== undefined && min_cgpa !== '') {
    conditions.push('s.cgpa >= ?');
    params.push(Number(min_cgpa));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const students = await query(
    `SELECT
       s.*,
       COUNT(a.id) AS application_count
     FROM students s
     LEFT JOIN applications a ON a.student_id = s.id
     ${whereClause}
     GROUP BY s.id
     ORDER BY s.created_at DESC`,
    params
  );

  res.json({ success: true, count: students.length, data: students });
}

export async function getStudentById(req, res) {
  const id = parsePositiveId(req.params.id, 'student ID');

  if (req.user.role === 'student' && req.user.studentId !== id) {
    throw new AppError('Students can only view their own profile.', 403);
  }

  const rows = await query('SELECT * FROM students WHERE id = ?', [id]);
  if (rows.length === 0) {
    throw new AppError('Student not found.', 404);
  }

  const applications = await query(
    `SELECT
       a.id, a.status, a.applied_at, a.interview_date, a.offered_ctc_lpa, a.remarks,
       j.id AS job_id, j.title AS job_title, j.package_lpa, c.name AS company_name
     FROM applications a
     JOIN jobs j ON a.job_id = j.id
     JOIN companies c ON j.company_id = c.id
     WHERE a.student_id = ?
     ORDER BY a.applied_at DESC`,
    [id]
  );

  res.json({ success: true, data: { ...rows[0], applications } });
}

export async function createStudent(req, res) {
  validateStudentPayload(req.body, false);

  const result = await query(
    `INSERT INTO students
      (roll_number, full_name, email, phone, department, graduation_year, cgpa, active_backlogs, skills, resume_url, placement_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(req.body.roll_number).trim(),
      String(req.body.full_name).trim(),
      String(req.body.email).trim().toLowerCase(),
      String(req.body.phone).trim(),
      String(req.body.department).trim(),
      Number(req.body.graduation_year),
      req.body.cgpa !== undefined ? Number(req.body.cgpa) : 0,
      req.body.active_backlogs !== undefined ? Number(req.body.active_backlogs) : 0,
      req.body.skills ? String(req.body.skills).trim() : null,
      req.body.resume_url ? String(req.body.resume_url).trim() : null,
      req.body.placement_status || 'Unplaced'
    ]
  );

  const [created] = await query('SELECT * FROM students WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, message: 'Student profile created.', data: created });
}

export async function updateStudent(req, res) {
  const id = parsePositiveId(req.params.id, 'student ID');

  if (req.user.role === 'student' && req.user.studentId !== id) {
    throw new AppError('Students can only update their own profile.', 403);
  }

  const existing = await query('SELECT * FROM students WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('Student not found.', 404);
  }

  validateStudentPayload(req.body, true);
  const current = existing[0];

  // Students cannot self-mark themselves Placed via profile update
  const placementStatus =
    req.user.role === 'admin' && req.body.placement_status !== undefined
      ? req.body.placement_status
      : current.placement_status;

  await query(
    `UPDATE students SET
       roll_number = ?,
       full_name = ?,
       email = ?,
       phone = ?,
       department = ?,
       graduation_year = ?,
       cgpa = ?,
       active_backlogs = ?,
       skills = ?,
       resume_url = ?,
       placement_status = ?
     WHERE id = ?`,
    [
      req.body.roll_number !== undefined ? String(req.body.roll_number).trim() : current.roll_number,
      req.body.full_name !== undefined ? String(req.body.full_name).trim() : current.full_name,
      req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : current.email,
      req.body.phone !== undefined ? String(req.body.phone).trim() : current.phone,
      req.body.department !== undefined ? String(req.body.department).trim() : current.department,
      req.body.graduation_year !== undefined ? Number(req.body.graduation_year) : current.graduation_year,
      req.body.cgpa !== undefined ? Number(req.body.cgpa) : current.cgpa,
      req.body.active_backlogs !== undefined ? Number(req.body.active_backlogs) : current.active_backlogs,
      req.body.skills !== undefined ? (req.body.skills ? String(req.body.skills).trim() : null) : current.skills,
      req.body.resume_url !== undefined ? (req.body.resume_url ? String(req.body.resume_url).trim() : null) : current.resume_url,
      placementStatus,
      id
    ]
  );

  const [updated] = await query('SELECT * FROM students WHERE id = ?', [id]);
  res.json({ success: true, message: 'Student profile updated.', data: updated });
}

export async function deleteStudent(req, res) {
  const id = parsePositiveId(req.params.id, 'student ID');
  const result = await query('DELETE FROM students WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    throw new AppError('Student not found.', 404);
  }
  res.json({ success: true, message: 'Student profile deleted.' });
}
