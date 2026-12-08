import {migrateSchool,seedSchool} from './school/schema.js';
import {registerSchool} from './school/routes.js';
import {pageResult} from './services/pagination.js';
import { migrateRecords, syncProfileValues, syncProjectValues, hydrateProfile, hydrateProject } from './services/records.js';
import { registerAdmin } from './routes/admin.js';
import { registerGuidance } from './routes/guidance.js';
import { registerTeams } from './routes/teams.js';
import { registerProjects } from './routes/projects.js';
import { now, id, fail, text, list, integer, validateProfile, validateRequirements } from './services/validation.js';
import { registerExtended, migrateExtended, registerRecovery, syncAcademic } from './routes/extended.js';
import express from 'express';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { database, migrate } from './db.js';
import { seed } from './seed.js';
import { hashPassword, verifyPassword, tokenHash, publicUser } from './security.js';
import { projectFit, eligibility, coverage, complementarity } from './matching.js';
export async function createApp(options = {}) {
  const db = options.db || (await database());
  await migrate(db);
  await migrateExtended(db);
  if (options.seed ?? process.env.SEED_DEMO !== 'false') await seed(db);
  for (const u of await db.query('SELECT id,profile FROM users')) {
    if (!(await db.query('SELECT id FROM skill_records WHERE user_id=?', [u.id])).length) await db.transaction(q => syncAcademic(q, u.id, JSON.parse(u.profile)));
  }
  await migrateRecords(db);
  for (const p of await db.query('SELECT id,requirements FROM projects')) if (!(await db.query('SELECT value FROM project_values WHERE project_id=?', [p.id])).length) await db.transaction(q => syncProjectValues(q, p.id, JSON.parse(p.requirements)));
  for (const u of await db.query('SELECT id,profile FROM users')) if (!(await db.query('SELECT value FROM profile_values WHERE user_id=?', [u.id])).length) await db.transaction(q => syncProfileValues(q, u.id, JSON.parse(u.profile)));
  await migrateSchool(db);
  if(options.seed ?? process.env.SEED_DEMO !== 'false')await seedSchool(db);
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'"
    });
    next();
  });
  app.use('/api/school/files',express.json({limit:'15mb'}));
  app.use('/api/school',express.json({limit:'256kb'}));
  app.use('/api/evidence', express.json({
    limit: '15mb'
  }));
  app.use(express.json({
    limit: '64kb'
  }));
  app.use('/api', (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) return res.status(400).json({
      error: 'Send a JSON object as the request body.'
    });
    next();
  });
  if (db.middleware) app.use('/api', db.middleware);
  // SQLite uses one connection; MySQL uses request-scoped transactions.
  let queue = Promise.resolve();
  app.use('/api', async (req, res, next) => {
    if (db.middleware) return next();
    let release;
    const previous = queue;
    queue = new Promise(r => {
      release = r;
    });
    await previous;
    res.once('finish', release);
    res.once('close', release);
    next();
  });
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('origin');
      if (origin) {
        let allowed = false;
        try {
          allowed = new URL(origin).host === req.get('host');
        } catch {}
        if (!allowed) return res.status(403).json({
          error: 'Cross-origin requests are not allowed.'
        });
      }
    }
    next();
  });
  app.use('/api',(req,res,next)=>{const json=res.json.bind(res);res.json=data=>json(Array.isArray(data)&&!res.get('X-Page')?pageResult(req,res,data):data);next();});
  const get = async (table, itemId) => {
    const row = (await db.query(`SELECT * FROM ${table} WHERE id = ?${db.dialect === 'mysql' ? ' FOR UPDATE' : ''}`, [itemId]))[0];
    if (!row) fail(404, 'Record not found.');
    return row;
  };
  const project = async projectId => {
    const p = await get('projects', projectId);
    return {
      ...p,
      requirements: await hydrateProject(db.query, p)
    };
  };
  const notify = async (q, user, body, destination) => {
    const notificationId = id();
    await q('INSERT INTO notifications(id,user_id,body,seen,created_at) VALUES(?,?,?,?,?)', [notificationId, user, body, 0, now()]);
    const target = destination || (/meeting|message|guidance/i.test(body) ? '/guidance' : /team|invitation/i.test(body) ? '/teams' : '/account');
    await q('INSERT INTO notification_destinations(notification_id,destination) VALUES(?,?)', [notificationId, target]);
  };
  const audit = (q, actor, action, target, detail = '') => q('INSERT INTO audit (id,actor_id,action,target_id,detail,created_at) VALUES (?,?,?,?,?,?)', [id(), actor, action, target, detail, now()]);
  const role = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({
      error: 'Your role cannot perform this action.'
    });
    next();
  };
  const teamAccess = async (teamId, user) => {
    const t = await get('teams', teamId);
    const p = await project(t.project_id);
    const members = await db.query('SELECT u.* FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.team_id=?', [t.id]);
    if (user.role !== 'admin' && p.teacher_id !== user.id && !members.some(m => m.id === user.id)) fail(403, 'This team is private.');
    return {
      ...t,
      project: p,
      members: members.map(m => publicUser(m, true))
    };
  };
  const conversation = async (requestId, user) => {
    const g = await get('guidance', requestId);
    if (![g.student_id, g.teacher_id].includes(user.id)) fail(403, 'This conversation is private.');
    return g;
  };
  const attempts = new Map();
  const authLimit = (req, res, next) => {
    const key = req.ip;
    const bucket = attempts.get(key) || {
      start: Date.now(),
      count: 0
    };
    if (Date.now() - bucket.start > 900000) {
      bucket.start = Date.now();
      bucket.count = 0;
    }
    bucket.count++;
    attempts.set(key, bucket);
    if (attempts.size > 10000) attempts.delete(attempts.keys().next().value);
    if (bucket.count > 30) return res.status(429).json({
      error: 'Too many attempts. Try again in 15 minutes.'
    });
    next();
  };
  async function session(res, user) {
    const token = randomBytes(32).toString('hex');
    await db.query('INSERT INTO sessions (id,user_id,expires_at) VALUES (?,?,?)', [tokenHash(token), user.id, new Date(Date.now() + 7 * 86400000).toISOString()]);
    res.cookie('tm_session', token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: 7 * 86400000,
      path: '/'
    });
    return publicUser(user, true);
  }
  app.get('/api/health', (req, res) => res.json({
    status: 'ok',
    database: db.dialect,
    demo: process.env.SEED_DEMO !== 'false'
  }));
  app.post('/api/auth/login', authLimit, async (req, res) => {
    const email = text(req.body.email, 'Email', 190).toLowerCase();
    const password = text(req.body.password, 'Password', 128);
    const user = (await db.query('SELECT * FROM users WHERE email=?', [email]))[0];
    if (!user || !verifyPassword(password, user.password)) fail(401, 'Email or password is incorrect.');
    if (user.status !== 'active') fail(403, 'Your account is awaiting verification or has been suspended.');
    res.json({
      user: await session(res, user)
    });
  });
  app.post('/api/auth/register', authLimit, async (req, res) => {
    const name = text(req.body.name, 'Name', 120);
    const email = text(req.body.email, 'Email', 190).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.');
    const password = text(req.body.password, 'Password', 128, 10);
    if ((await db.query('SELECT id FROM users WHERE email=?', [email])).length) fail(409, 'This email is already registered.');
    const user = {
      id: id(),
      name,
      email,
      password: hashPassword(password),
      role: 'student',
      status: 'active',
      profile: JSON.stringify(validateProfile({
        skills: [],
        courses: [],
        interests: [],
        roles: [],
        availability: []
      })),
      created_at: now()
    };
    await db.query('INSERT INTO users (id,name,email,password,role,status,profile,created_at) VALUES (?,?,?,?,?,?,?,?)', Object.values(user));
    res.status(201).json({
      user: await session(res, user)
    });
  });
  registerRecovery({
    app,
    db,
    authLimit
  });
  app.use('/api', async (req, res, next) => {
    const token = req.headers.cookie?.split(';').map(s => s.trim()).find(s => s.startsWith('tm_session='))?.slice(11);
    if (!token) return res.status(401).json({
      error: 'Sign in to continue.'
    });
    const rows = await db.query('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires_at>?' + (db.dialect === 'mysql' ? ' FOR UPDATE' : ''), [tokenHash(token), now()]);
    if (!rows.length || rows[0].status !== 'active') return res.status(401).json({
      error: 'Your session has expired. Please sign in again.'
    });
    req.user = publicUser(rows[0], true);
    req.user.profile = await hydrateProfile(db.query, rows[0]);
    req.session = tokenHash(token);
    next();
  });
  app.get('/api/auth/me', (req, res) => res.json({
    user: req.user
  }));
  app.post('/api/auth/logout', async (req, res) => {
    await db.query('DELETE FROM sessions WHERE id=?', [req.session]);
    res.clearCookie('tm_session', {
      path: '/'
    });
    res.json({
      ok: true
    });
  });
  app.put('/api/profile', async (req, res) => {
    const profile = validateProfile(req.body);
    await db.transaction(async q => {
      if(JSON.stringify([profile.skills,profile.courses,profile.enrolledCourses])!==JSON.stringify([req.user.profile.skills,req.user.profile.courses,req.user.profile.enrolledCourses]))await q("UPDATE account_verification SET academic_status='self_reported',feedback='Academic profile updated; submit for review again.' WHERE user_id=?",[req.user.id]);
      await q('UPDATE users SET profile=? WHERE id=?', [JSON.stringify(profile), req.user.id]);
      await syncAcademic(q, req.user.id, profile);
      await syncProfileValues(q, req.user.id, profile);
    });
    res.json({
      user: {
        ...req.user,
        profile
      }
    });
  });
  registerSchool({app,db,get,role,audit,notify});
  registerProjects({
    app,
    db,
    get,
    project,
    notify,
    audit,
    role,
    teamAccess,
    conversation
  });
  registerTeams({
    app,
    db,
    get,
    project,
    notify,
    audit,
    role,
    teamAccess,
    conversation
  });
  registerGuidance({
    app,
    db,
    get,
    project,
    notify,
    audit,
    role,
    teamAccess,
    conversation
  });
  registerAdmin({
    app,
    db,
    get,
    project,
    notify,
    audit,
    role,
    teamAccess,
    conversation
  });
  registerExtended({
    app,
    db,
    get,
    project,
    notify,
    audit,
    role,
    teamAccess,
    conversation
  });
  app.use('/api', (req, res) => res.status(404).json({
    error: 'API endpoint not found.'
  }));
  app.use(express.static(resolve('dist')));
  app.get('/{*path}', (req, res) => res.sendFile(resolve('dist/index.html')));
  app.use((error, req, res, next) => {
    if (error.status) return res.status(error.status).json({
      error: error.message,
      code: `HTTP_${error.status}`,
      fields: error.fields || {}
    });
    if (error.type === 'entity.parse.failed') return res.status(400).json({
      error: 'Invalid JSON request.'
    });
    console.error(error);
    res.status(500).json({
      error: 'Something went wrong. Please try again.'
    });
  });
  return {
    app,
    db
  };
}
