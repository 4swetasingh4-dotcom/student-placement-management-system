import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  parsePositiveId,
  requireFields,
  validateEnum,
  validateNumberRange
} from '../middleware/validate.js';

const JOB_TYPES = ['Full-Time', 'Internship', 'Internship + PPO'];
const JOB_STATUSES = ['Open', 'Closed', 'On Hold'];

/**
 * Evaluates whether a student meets a job's eligibility criteria.
 */
export function evaluateEligibility(student, job) {
  const reasons = [];

  if (job.status !== 'Open') {
    reasons.push(`Job is currently ${job.status}`);
  }
  if (student.placement_status === 'Opted Out') {
    reasons.push('Student has opted out of placements');
  }
  if (Number(student.cgpa) < Number(job.min_cgpa)) {
    reasons.push(`Requires minimum CGPA of ${Number(job.min_cgpa).toFixed(2)}`);
  }
  if (Number(student.active_backlogs) > Number(job.max_backlogs)) {
    reasons.push(`Allows at most ${job.max_backlogs} active backlog(s)`);
  }

  const eligibleDepts = String(job.eligible_departments || 'ALL')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);

  if (!eligibleDepts.includes('all') && !eligibleDepts.includes(String(student.department).trim().toLowerCase())) {
    reasons.push(`Restricted to: ${job.eligible_departments}`);
  }

  return {
    eligible: reasons.length === 0,
    reasons
  };
}

function validateJobPayload(body, isPartial = false) {
  if (!isPartial) {
    requireFields(body, ['company_id', 'title', 'package_lpa', 'location', 'deadline']);
  }
  if (body.company_id !== undefined) parsePositiveId(body.company_id, 'company_id');
  if (body.job_type !== undefined) validateEnum(body.job_type, JOB_TYPES, 'Job type');
  if (body.status !== undefined) validateEnum(body.status, JOB_STATUSES, 'Job status');
  if (body.package_lpa !== undefined) {
    validateNumberRange(body.package_lpa, { min: 0, max: 500, label: 'Package LPA' });
  }
  if (body.min_cgpa !== undefined) {
    validateNumberRange(body.min_cgpa, { min: 0, max: 10, label: 'Minimum CGPA' });
  }
  if (body.max_backlogs !== undefined) {
    validateNumberRange(body.max_backlogs, { min: 0, max: 20, label: 'Max backlogs' });
  }
  if (body.openings !== undefined) {
    validateNumberRange(body.openings, { min: 1, max: 1000, label: 'Openings' });
  }
}

export async function listJobs(req, res) {
  const { search, status, job_type, company_id } = req.query;
  const conditions = [];
  const params = [];

  if (search) {
    const pattern = `%${String(search).trim()}%`;
    conditions.push('(j.title LIKE ? OR c.name LIKE ? OR j.location LIKE ?)');
    params.push(pattern, pattern, pattern);
  }
  if (status && status !== 'ALL') {
    conditions.push('j.status = ?');
    params.push(String(status).trim());
  }
  if (job_type && job_type !== 'ALL') {
    conditions.push('j.job_type = ?');
    params.push(String(job_type).trim());
  }
  if (company_id) {
    conditions.push('j.company_id = ?');
    params.push(Number(company_id));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const jobs = await query(
    `SELECT
       j.*,
       c.name AS company_name,
       c.tier AS company_tier,
       c.industry AS company_industry,
       COUNT(a.id) AS applicant_count
     FROM jobs j
     JOIN companies c ON j.company_id = c.id
     LEFT JOIN applications a ON a.job_id = j.id
     ${whereClause}
     GROUP BY j.id
     ORDER BY j.status = 'Open' DESC, j.deadline ASC`,
    params
  );

  // If requester is a student, enrich each job with eligibility & applied status
  if (req.user?.role === 'student' && req.user?.studentId) {
    const [student] = await query('SELECT * FROM students WHERE id = ?', [req.user.studentId]);
    const myApps = await query('SELECT job_id, id, status FROM applications WHERE student_id = ?', [
      req.user.studentId
    ]);
    const appMap = new Map(myApps.map((a) => [a.job_id, a]));

    if (student) {
      const enriched = jobs.map((job) => {
        const eligibility = evaluateEligibility(student, job);
        const existingApp = appMap.get(job.id);
        return {
          ...job,
          eligibility,
          my_application: existingApp || null
        };
      });
      return res.json({ success: true, count: enriched.length, data: enriched });
    }
  }

  return res.json({ success: true, count: jobs.length, data: jobs });
}

export async function getJobById(req, res) {
  const id = parsePositiveId(req.params.id, 'job ID');
  const rows = await query(
    `SELECT j.*, c.name AS company_name, c.tier AS company_tier, c.industry AS company_industry, c.website AS company_website
     FROM jobs j
     JOIN companies c ON j.company_id = c.id
     WHERE j.id = ?`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError('Job opportunity not found.', 404);
  }

  res.json({ success: true, data: rows[0] });
}

export async function createJob(req, res) {
  validateJobPayload(req.body, false);

  const companyCheck = await query('SELECT id FROM companies WHERE id = ?', [Number(req.body.company_id)]);
  if (companyCheck.length === 0) {
    throw new AppError('Selected company does not exist.', 400);
  }

  const result = await query(
    `INSERT INTO jobs
      (company_id, title, job_type, package_lpa, location, eligible_departments, min_cgpa, max_backlogs, openings, deadline, status, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      Number(req.body.company_id),
      String(req.body.title).trim(),
      req.body.job_type || 'Full-Time',
      Number(req.body.package_lpa),
      String(req.body.location).trim(),
      req.body.eligible_departments ? String(req.body.eligible_departments).trim() : 'ALL',
      req.body.min_cgpa !== undefined ? Number(req.body.min_cgpa) : 6.0,
      req.body.max_backlogs !== undefined ? Number(req.body.max_backlogs) : 0,
      req.body.openings !== undefined ? Number(req.body.openings) : 1,
      String(req.body.deadline).slice(0, 10),
      req.body.status || 'Open',
      req.body.description ? String(req.body.description).trim() : null
    ]
  );

  const [created] = await query(
    `SELECT j.*, c.name AS company_name, c.tier AS company_tier
     FROM jobs j JOIN companies c ON j.company_id = c.id WHERE j.id = ?`,
    [result.insertId]
  );
  res.status(201).json({ success: true, message: 'Job opportunity created.', data: created });
}

export async function updateJob(req, res) {
  const id = parsePositiveId(req.params.id, 'job ID');
  const existing = await query('SELECT * FROM jobs WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('Job opportunity not found.', 404);
  }

  validateJobPayload(req.body, true);
  const current = existing[0];

  await query(
    `UPDATE jobs SET
       company_id = ?,
       title = ?,
       job_type = ?,
       package_lpa = ?,
       location = ?,
       eligible_departments = ?,
       min_cgpa = ?,
       max_backlogs = ?,
       openings = ?,
       deadline = ?,
       status = ?,
       description = ?
     WHERE id = ?`,
    [
      req.body.company_id !== undefined ? Number(req.body.company_id) : current.company_id,
      req.body.title !== undefined ? String(req.body.title).trim() : current.title,
      req.body.job_type !== undefined ? req.body.job_type : current.job_type,
      req.body.package_lpa !== undefined ? Number(req.body.package_lpa) : current.package_lpa,
      req.body.location !== undefined ? String(req.body.location).trim() : current.location,
      req.body.eligible_departments !== undefined
        ? String(req.body.eligible_departments).trim()
        : current.eligible_departments,
      req.body.min_cgpa !== undefined ? Number(req.body.min_cgpa) : current.min_cgpa,
      req.body.max_backlogs !== undefined ? Number(req.body.max_backlogs) : current.max_backlogs,
      req.body.openings !== undefined ? Number(req.body.openings) : current.openings,
      req.body.deadline !== undefined ? String(req.body.deadline).slice(0, 10) : String(current.deadline).slice(0, 10),
      req.body.status !== undefined ? req.body.status : current.status,
      req.body.description !== undefined
        ? req.body.description
          ? String(req.body.description).trim()
          : null
        : current.description,
      id
    ]
  );

  const [updated] = await query(
    `SELECT j.*, c.name AS company_name, c.tier AS company_tier
     FROM jobs j JOIN companies c ON j.company_id = c.id WHERE j.id = ?`,
    [id]
  );
  res.json({ success: true, message: 'Job opportunity updated.', data: updated });
}

export async function deleteJob(req, res) {
  const id = parsePositiveId(req.params.id, 'job ID');
  const result = await query('DELETE FROM jobs WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    throw new AppError('Job opportunity not found.', 404);
  }
  res.json({ success: true, message: 'Job opportunity deleted.' });
}
