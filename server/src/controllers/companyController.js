import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  parsePositiveId,
  requireFields,
  validateEmail,
  validateEnum
} from '../middleware/validate.js';

const COMPANY_TIERS = ['Super Dream', 'Dream', 'Core', 'Startup'];

function validateCompanyPayload(body, isPartial = false) {
  if (!isPartial) {
    requireFields(body, ['name', 'industry', 'location', 'hr_name', 'hr_email']);
  }
  if (body.hr_email !== undefined) validateEmail(body.hr_email, 'HR email');
  if (body.tier !== undefined) validateEnum(body.tier, COMPANY_TIERS, 'Company tier');
}

export async function listCompanies(req, res) {
  const { search, industry, tier } = req.query;
  const conditions = [];
  const params = [];

  if (search) {
    const pattern = `%${String(search).trim()}%`;
    conditions.push('(c.name LIKE ? OR c.industry LIKE ? OR c.location LIKE ?)');
    params.push(pattern, pattern, pattern);
  }
  if (industry && industry !== 'ALL') {
    conditions.push('c.industry = ?');
    params.push(String(industry).trim());
  }
  if (tier && tier !== 'ALL') {
    conditions.push('c.tier = ?');
    params.push(String(tier).trim());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const companies = await query(
    `SELECT
       c.*,
       COUNT(j.id) AS total_jobs,
       SUM(CASE WHEN j.status = 'Open' THEN 1 ELSE 0 END) AS open_jobs
     FROM companies c
     LEFT JOIN jobs j ON j.company_id = c.id
     ${whereClause}
     GROUP BY c.id
     ORDER BY c.created_at DESC`,
    params
  );

  res.json({ success: true, count: companies.length, data: companies });
}

export async function getCompanyById(req, res) {
  const id = parsePositiveId(req.params.id, 'company ID');
  const rows = await query('SELECT * FROM companies WHERE id = ?', [id]);
  if (rows.length === 0) {
    throw new AppError('Company not found.', 404);
  }

  const jobs = await query('SELECT * FROM jobs WHERE company_id = ? ORDER BY deadline ASC', [id]);
  res.json({ success: true, data: { ...rows[0], jobs } });
}

export async function createCompany(req, res) {
  validateCompanyPayload(req.body, false);

  const result = await query(
    `INSERT INTO companies (name, industry, location, website, tier, hr_name, hr_email, hr_phone, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(req.body.name).trim(),
      String(req.body.industry).trim(),
      String(req.body.location).trim(),
      req.body.website ? String(req.body.website).trim() : null,
      req.body.tier || 'Core',
      String(req.body.hr_name).trim(),
      String(req.body.hr_email).trim().toLowerCase(),
      req.body.hr_phone ? String(req.body.hr_phone).trim() : null,
      req.body.description ? String(req.body.description).trim() : null
    ]
  );

  const [created] = await query('SELECT * FROM companies WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, message: 'Company added.', data: created });
}

export async function updateCompany(req, res) {
  const id = parsePositiveId(req.params.id, 'company ID');
  const existing = await query('SELECT * FROM companies WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('Company not found.', 404);
  }

  validateCompanyPayload(req.body, true);
  const current = existing[0];

  await query(
    `UPDATE companies SET
       name = ?,
       industry = ?,
       location = ?,
       website = ?,
       tier = ?,
       hr_name = ?,
       hr_email = ?,
       hr_phone = ?,
       description = ?
     WHERE id = ?`,
    [
      req.body.name !== undefined ? String(req.body.name).trim() : current.name,
      req.body.industry !== undefined ? String(req.body.industry).trim() : current.industry,
      req.body.location !== undefined ? String(req.body.location).trim() : current.location,
      req.body.website !== undefined ? (req.body.website ? String(req.body.website).trim() : null) : current.website,
      req.body.tier !== undefined ? req.body.tier : current.tier,
      req.body.hr_name !== undefined ? String(req.body.hr_name).trim() : current.hr_name,
      req.body.hr_email !== undefined ? String(req.body.hr_email).trim().toLowerCase() : current.hr_email,
      req.body.hr_phone !== undefined ? (req.body.hr_phone ? String(req.body.hr_phone).trim() : null) : current.hr_phone,
      req.body.description !== undefined ? (req.body.description ? String(req.body.description).trim() : null) : current.description,
      id
    ]
  );

  const [updated] = await query('SELECT * FROM companies WHERE id = ?', [id]);
  res.json({ success: true, message: 'Company updated.', data: updated });
}

export async function deleteCompany(req, res) {
  const id = parsePositiveId(req.params.id, 'company ID');
  const result = await query('DELETE FROM companies WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    throw new AppError('Company not found.', 404);
  }
  res.json({ success: true, message: 'Company deleted.' });
}
