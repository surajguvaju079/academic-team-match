import { loadEnvFile } from 'node:process';
import { randomUUID } from 'node:crypto';
import { database, migrate } from './db.js';
import { hashPassword } from './security.js';
try {
  loadEnvFile();
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const {
  ADMIN_EMAIL: email,
  ADMIN_PASSWORD: password,
  ADMIN_NAME: name = 'Academic coordinator'
} = process.env;
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 14) {
  console.error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 14 characters in .env before running this command.');
  process.exit(1);
}
const db = await database();
try {
  await migrate(db);
  if ((await db.query("SELECT id FROM users WHERE role='admin'")).length) throw new Error('An administrator already exists. Use the existing administrator to manage accounts.');
  const profile = {
    headline: 'Academic coordinator',
    bio: '',
    skills: [],
    courses: [],
    interests: [],
    roles: [],
    availability: [],
    expertise: [],
    goals: ''
  };
  await db.query('INSERT INTO users (id,name,email,password,role,status,profile,created_at) VALUES (?,?,?,?,?,?,?,?)', [randomUUID(), name, email.trim().toLowerCase(), hashPassword(password), 'admin', 'active', JSON.stringify(profile), new Date().toISOString()]);
  console.log('Administrator created. Remove the ADMIN_PASSWORD setting from .env before starting the app.');
} finally {
  await db.close();
}
