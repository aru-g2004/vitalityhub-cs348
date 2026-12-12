import dns from 'dns';
import pkg from 'pg';
import dotenv from 'dotenv';

// Ensure Node.js resolves IPv6 addresses on Windows for Supabase hosts
dns.setDefaultResultOrder('ipv6first');

dotenv.config();

const { Pool } = pkg;

// Supabase and hosted cloud Postgres require SSL.
// If DATABASE_URL is provided, we parse it and enable SSL.
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false
      }
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 5432,
      database: process.env.DB_NAME || 'postgres',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
    };

export const pool = new Pool(poolConfig);

// Helper function to test the connection
export async function testConnection() {
  try {
    const res = await pool.query('SELECT NOW() as current_time, current_database() as db_name;');
    console.log('✅ PostgreSQL connection successful!');
    console.log(`📡 Connected to database "${res.rows[0].db_name}" at ${res.rows[0].current_time}`);
    return true;
  } catch (err) {
    console.error('❌ PostgreSQL connection error:', err.message);
    return false;
  }
}
