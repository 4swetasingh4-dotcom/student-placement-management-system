import { query, withTransaction } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  parsePositiveId,
  requireFields,
  validateEnum,
  validateNumberRange
} from '../middleware/validate.js';
import { evaluateEligibility } from './jobController.js';

const APPLICATION_STATUSES = [
  'Applied',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Withdrawn'
];

export async function listApplications(req, res) {
  const { status, job_id, student_id, search } = req.query;
  const conditions = [];
  const params = [];

  // Students only see their own placement applications
  if (req.user.role === 'student') {
    if (!req.user.studentId) {
      return res.json({ success: true, count: 0, data: [] });
    }
    conditions.push('a.student_id = ?');
    params.push(req.user.studentId);
  } else if (student_id) {
    conditions.push('a.student_id = ?');
    params.push(Number(student_id));
  }

  if (status && status !== 'ALL') {
    conditions.push('a.status = ?');
    params.push(String(status).trim());
  }
  if (job_id) {
    conditions.push('a.job_id = ?');
    params.push(Number(job_id));
  }
  if (search) {
    const pattern = `%${String(search).trim()}%`;
    conditions.push('(s.full_name LIKE ? OR s.roll_number LIKE ? OR j.title LIKE ? OR c.name LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await query(
    `SELECT
       a.*,
       s.roll_number,
       s.full_name AS student_name,
       s.email AS student_email,
       s.department,
       s.cgpa,
       j.title AS job_title,
       j.job_type,
       j.package_lpa,
       c.id AS company_id,
       c.name AS company_name,
       c.tier AS company_tier
     FROM applications a
     JOIN students s ON a.student_id = s.id
     JOIN jobs j ON a.job_id = j.id
     JOIN companies c ON j.company_id = c.id
     ${whereClause}
     ORDER BY a.applied_at DESC`,
    params
  );

  return res.json({ success: true, count: rows.length, data: rows });
}

export async function getApplicationById(req, res) {
  const id = parsePositiveId(req.params.id, 'application ID');
  const rows = await query(
    `SELECT
       a.*,
       s.roll_number, s.full_name AS student_name, s.department, s.cgpa,
       j.title AS job_title, j.package_lpa, c.name AS company_name
     FROM applications a
     JOIN students s ON a.student_id = s.id
     JOIN jobs j ON a.job_id = j.id
     JOIN companies c ON j.company_id = c.id
     WHERE a.id = ?`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError('Application not found.', 404);
  }

  if (req.user.role === 'student' && rows[0].student_id !== req.user.studentId) {
    throw new AppError('You do not have permission to view this application.', 403);
  }

  res.json({ success: true, data: rows[0] });
}

export async function createApplication(req, res) {
  requireFields(req.body, ['job_id']);
  const jobId = parsePositiveId(req.body.job_id, 'job_id');

  const studentId =
    req.user.role === 'student'
      ? req.user.studentId
      : parsePositiveId(req.body.student_id, 'student_id');

  if (!studentId) {
    throw new AppError('Student profile is required to apply.', 400);
  }

  const [student] = await query('SELECT * FROM students WHERE id = ?', [studentId]);
  if (!student) {
    throw new AppError('Student not found.', 404);
  }

  const [job] = await query('SELECT * FROM jobs WHERE id = ?', [jobId]);
  if (!job) {
    throw new AppError('Job opportunity not found.', 404);
  }

  const existing = await query('SELECT id FROM applications WHERE student_id = ? AND job_id = ?', [
    studentId,
    jobId
  ]);
  if (existing.length > 0) {
    throw new AppError('Student has already applied to this job.', 409);
  }

  // Enforce eligibility unless an admin explicitly overrides
  const skipEligibility = req.user.role === 'admin' && req.body.override_eligibility === true;
  if (!skipEligibility) {
    const eligibility = evaluateEligibility(student, job);
    if (!eligibility.eligible) {
      throw new AppError(`Not eligible: ${eligibility.reasons.join('; ')}`, 400, {
        reasons: eligibility.reasons
      });
    }
  }

  const initialStatus =
    req.user.role === 'admin' && req.body.status ? req.body.status : 'Applied';
  validateEnum(initialStatus, APPLICATION_STATUSES, 'Application status');

  const result = await query(
    `INSERT INTO applications (student_id, job_id, status, cover_note, remarks)
     VALUES (?, ?, ?, ?, ?)`,
    [
      studentId,
      jobId,
      initialStatus,
      req.body.cover_note ? String(req.body.cover_note).trim() : null,
      req.body.remarks ? String(req.body.remarks).trim() : null
    ]
  );

  const [created] = await query(
    `SELECT a.*, s.full_name AS student_name, s.roll_number, j.title AS job_title, c.name AS company_name
     FROM applications a
     JOIN students s ON a.student_id = s.id
     JOIN jobs j ON a.job_id = j.id
     JOIN companies c ON j.company_id = c.id
     WHERE a.id = ?`,
    [result.insertId]
  );

  res.status(201).json({ success: true, message: 'Application submitted.', data: created });
}

export async function updateApplication(req, res) {
  const id = parsePositiveId(req.params.id, 'application ID');
  const existing = await query('SELECT * FROM applications WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('Application not found.', 404);
  }
  const current = existing[0];

  // Students can only withdraw their own application or edit cover_note while Applied
  if (req.user.role === 'student') {
    if (current.student_id !== req.user.studentId) {
      throw new AppError('You can only modify your own applications.', 403);
    }
    if (req.body.status && req.body.status !== 'Withdrawn') {
      throw new AppError('Students can only withdraw their application.', 403);
    }
  }

  const nextStatus = req.body.status !== undefined ? req.body.status : current.status;
  validateEnum(nextStatus, APPLICATION_STATUSES, 'Application status');

  let offeredCtc = current.offered_ctc_lpa;
  if (req.body.offered_ctc_lpa !== undefined && req.body.offered_ctc_lpa !== null && req.body.offered_ctc_lpa !== '') {
    offeredCtc = validateNumberRange(req.body.offered_ctc_lpa, { min: 0, max: 500, label: 'Offered CTC' });
  }

  const updated = await withTransaction(async (tx) => {
    await tx.query(
      `UPDATE applications SET
         status = ?,
         cover_note = ?,
         interview_date = ?,
         offered_ctc_lpa = ?,
         remarks = ?
       WHERE id = ?`,
      [
        nextStatus,
        req.body.cover_note !== undefined
          ? req.body.cover_note
            ? String(req.body.cover_note).trim()
            : null
          : current.cover_note,
        req.body.interview_date !== undefined
          ? req.body.interview_date
            ? String(req.body.interview_date).replace('T', ' ').slice(0, 19)
            : null
          : current.interview_date,
        offeredCtc,
        req.body.remarks !== undefined
          ? req.body.remarks
            ? String(req.body.remarks).trim()
            : null
          : current.remarks,
        id
      ]
    );

    // Sync student placement_status automatically when an offer is Selected
    if (nextStatus === 'Selected') {
      await tx.query("UPDATE students SET placement_status = 'Placed' WHERE id = ?", [
        current.student_id
      ]);
    } else if (current.status === 'Selected' && nextStatus !== 'Selected') {
      const otherSelected = await tx.query(
        "SELECT id FROM applications WHERE student_id = ? AND status = 'Selected' AND id != ?",
        [current.student_id, id]
      );
      if (otherSelected.length === 0) {
        await tx.query("UPDATE students SET placement_status = 'Unplaced' WHERE id = ?", [
          current.student_id
        ]);
      }
    }

    const [row] = await tx.query(
      `SELECT a.*, s.full_name AS student_name, s.roll_number, j.title AS job_title, c.name AS company_name
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN jobs j ON a.job_id = j.id
       JOIN companies c ON j.company_id = c.id
       WHERE a.id = ?`,
      [id]
    );
    return row;
  });

  res.json({ success: true, message: 'Application updated.', data: updated });
}

export async function deleteApplication(req, res) {
  const id = parsePositiveId(req.params.id, 'application ID');
  const existing = await query('SELECT * FROM applications WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('Application not found.', 404);
  }
  const current = existing[0];

  if (req.user.role === 'student' && current.student_id !== req.user.studentId) {
    throw new AppError('You can only delete your own applications.', 403);
  }

  await withTransaction(async (tx) => {
    await tx.query('DELETE FROM applications WHERE id = ?', [id]);

    if (current.status === 'Selected') {
      const remaining = await tx.query(
        "SELECT id FROM applications WHERE student_id = ? AND status = 'Selected'",
        [current.student_id]
      );
      if (remaining.length === 0) {
        await tx.query("UPDATE students SET placement_status = 'Unplaced' WHERE id = ?", [
          current.student_id
        ]);
      }
    }
  });

  res.json({ success: true, message: 'Application deleted.' });
}
