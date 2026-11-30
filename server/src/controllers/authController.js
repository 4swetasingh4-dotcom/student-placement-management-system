import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { requireFields, validateEmail, validateNumberRange } from '../middleware/validate.js';

export async function register(req, res) {
  requireFields(req.body, ['name', 'email', 'password']);
  const name = String(req.body.name).trim();
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);
  validateEmail(email);

  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  // Only allow student self-registration; admin accounts are seeded or created by admins
  const role = 'student';
  requireFields(req.body, ['roll_number', 'phone', 'department', 'graduation_year']);

  const cgpa = req.body.cgpa !== undefined
    ? validateNumberRange(req.body.cgpa, { min: 0, max: 10, label: 'CGPA' })
    : 0;
  const activeBacklogs = req.body.active_backlogs !== undefined
    ? validateNumberRange(req.body.active_backlogs, { min: 0, max: 20, label: 'Active backlogs' })
    : 0;

  const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const created = await withTransaction(async (tx) => {
    const userRes = await tx.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, role]
    );
    const userId = userRes.insertId;

    // Link existing student record with matching email or create a new student profile
    const existingStudents = await tx.query('SELECT id FROM students WHERE email = ?', [email]);
    let studentId;
    if (existingStudents.length > 0) {
      studentId = existingStudents[0].id;
      await tx.query('UPDATE students SET user_id = ? WHERE id = ?', [userId, studentId]);
    } else {
      const studentRes = await tx.query(
        `INSERT INTO students
          (user_id, roll_number, full_name, email, phone, department, graduation_year, cgpa, active_backlogs, skills, resume_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          String(req.body.roll_number).trim(),
          name,
          email,
          String(req.body.phone).trim(),
          String(req.body.department).trim(),
          Number(req.body.graduation_year),
          cgpa,
          activeBacklogs,
          req.body.skills ? String(req.body.skills).trim() : null,
          req.body.resume_url ? String(req.body.resume_url).trim() : null
        ]
      );
      studentId = studentRes.insertId;
    }

    return { id: userId, name, email, role, studentId };
  });

  const token = signToken(created);
  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: { token, user: created }
  });
}

export async function login(req, res) {
  requireFields(req.body, ['email', 'password']);
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);
  validateEmail(email);

  const users = await query(
    `SELECT u.id, u.name, u.email, u.password_hash, u.role, s.id AS student_id
     FROM users u
     LEFT JOIN students s ON s.user_id = u.id
     WHERE u.email = ?`,
    [email]
  );

  if (users.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = users[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.student_id ?? null
  };

  const token = signToken(userPayload);
  res.json({
    success: true,
    message: 'Login successful.',
    data: { token, user: userPayload }
  });
}

export async function getMe(req, res) {
  const users = await query(
    `SELECT u.id, u.name, u.email, u.role, u.created_at, s.id AS student_id
     FROM users u
     LEFT JOIN students s ON s.user_id = u.id
     WHERE u.id = ?`,
    [req.user.id]
  );

  if (users.length === 0) {
    throw new AppError('User account not found.', 404);
  }

  const u = users[0];
  res.json({
    success: true,
    data: {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      studentId: u.student_id ?? null,
      created_at: u.created_at
    }
  });
}
