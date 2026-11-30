import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME || 'student_placement_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: false,
  allowPublicKeyRetrieval: true
});

let customExecutor = null;

/**
 * Allows injecting a mock database executor during automated unit tests.
 * @param {object|null} executor
 */
export function setDbExecutor(executor) {
  customExecutor = executor;
}

/**
 * Executes a parameterized SQL query using the connection pool.
 * @param {string} sql
 * @param {Array} params
 */
export async function query(sql, params = []) {
  if (customExecutor) {
    return customExecutor.query(sql, params);
  }
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/**
 * Runs an operation inside a MySQL transaction.
 * @param {(conn: { query: Function }) => Promise<any>} callback
 */
export async function withTransaction(callback) {
  if (customExecutor && customExecutor.withTransaction) {
    return customExecutor.withTransaction(callback);
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const tx = {
      query: async (sql, params = []) => {
        const [rows] = await connection.execute(sql, params);
        return rows;
      }
    };
    const result = await callback(tx);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function checkDbHealth() {
  if (customExecutor && customExecutor.ping) {
    return customExecutor.ping();
  }
  const [rows] = await pool.query('SELECT 1 AS ok');
  return rows?.[0]?.ok === 1;
}

export default pool;
