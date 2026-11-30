import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

async function initDatabase() {
  const schemaPath = path.join(rootDir, 'database', 'schema.sql');
  const seedPath = path.join(rootDir, 'database', 'seed.sql');

  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  const seedSql = await fs.readFile(seedPath, 'utf8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    multipleStatements: true,
    allowPublicKeyRetrieval: true
  });

  try {
    console.log('Applying database/schema.sql...');
    await connection.query(schemaSql);

    console.log('Applying database/seed.sql...');
    await connection.query(seedSql);

    // Ensure demo credentials have verified bcrypt hashes matching Admin@123 and Student@123
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const studentHash = await bcrypt.hash('Student@123', 10);
    const dbName = process.env.DB_NAME || 'student_placement_db';

    await connection.query(`UPDATE \`${dbName}\`.users SET password_hash = ? WHERE role = 'admin'`, [adminHash]);
    await connection.query(`UPDATE \`${dbName}\`.users SET password_hash = ? WHERE role = 'student'`, [studentHash]);

    console.log('Database initialized and seeded successfully.');
    console.log('Demo Admin:   admin@college.edu / Admin@123');
    console.log('Demo Student: aarav.patel@college.edu / Student@123');
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
