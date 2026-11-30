import express from 'express';
import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { database, migrate } from './db.js';
import { seed } from './seed.js';
import { hashPassword, verifyPassword, tokenHash, publicUser } from './security.js';
import { projectFit, eligibility, coverage, complementarity } from './matching.js';
const now = () => new Date().toISOString();
const id = () => randomUUID();
const fail = (status, message) => {
  throw Object.assign(new Error(message), {
    status
  });
};
const text = (value, label, max = 2000, min = 1) => {
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) fail(400, `${label} must contain ${min}–${max} characters.`);
  return value.trim();
};
const list = (value, label, max = 30) => {
  if (!Array.isArray(value) || value.length > max || value.some(x => typeof x !== 'string' || !x.trim() || x.length > 120)) fail(400, `Invalid ${label}.`);
  return [...new Set(value.map(x => x.trim()))];
};
const integer = (value, min, max, label) => {
  if (!Number.isInteger(value) || value < min || value > max) fail(400, `${label} must be an integer from ${min} to ${max}.`);
  return value;
};
function validateProfile(p) {
  if (!p || !Array.isArray(p.skills) || p.skills.length > 30) fail(400, 'Provide up to 30 skills.');
  const skills = p.skills.map(s => {
    if (!s || typeof s !== 'object') fail(400, 'Invalid skill.');
    return {
      name: text(s.name, 'Skill', 80),
      level: integer(s.level, 1, 5, 'Skill level'),
      evidence: text(s.evidence || '', 'Evidence', 500, 0)
    };
  });
  if (new Set(skills.map(s => s.name.toLowerCase())).size !== skills.length) fail(400, 'Each skill must be unique.');
  return {
    headline: text(p.headline || '', 'Headline', 160, 0),
    bio: text(p.bio || '', 'Bio', 2000, 0),
    skills,
    courses: list(p.courses, 'courses'),
    interests: list(p.interests, 'interests'),
    roles: list(p.roles, 'roles'),
    availability: list(p.availability, 'availability'),
    expertise: list(p.expertise || [], 'expertise'),
    goals: text(p.goals || '', 'Learning goals', 1000, 0)
  };
}
function validateRequirements(r) {
  if (!r || !Array.isArray(r.skills) || !r.skills.length || r.skills.length > 30) fail(400, 'Add 1–30 required skills.');
  const minSize = integer(r.minSize, 2, 12, 'Minimum team size');
  const skills = r.skills.map(s => {
    if (!s || typeof s !== 'object') fail(400, 'Invalid required skill.');
    return {
      name: text(s.name, 'Skill', 80),
      level: integer(s.level, 1, 5, 'Skill level')
    };
  });
  if (new Set(skills.map(s => s.name.toLowerCase())).size !== skills.length) fail(400, 'Required skills must be unique.');
  return {
    skills,
    courses: list(r.courses, 'prerequisites'),
    roles: list(r.roles, 'roles'),
    availability: list(r.availability, 'availability'),
    minSize,
    maxSize: integer(r.maxSize, minSize, 12, 'Maximum team size'),
    hours: integer(r.hours, 1, 40, 'Weekly hours'),
    duration: text(r.duration, 'Duration', 80),
    milestones: list(r.milestones, 'milestones', 12)
  };
}
export async function createApp(options = {}) {
  const db = options.db || (await database());
  await migrate(db);
  if (options.seed ?? process.env.SEED_DEMO !== 'false') await seed(db);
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
  app.use(express.json({
    limit: '64kb'
  }));
  app.use('/api', (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) return res.status(400).json({
      error: 'Send a JSON object as the request body.'
    });
    next();
  });
  // Serialize database operations to keep SQLite/MySQL transactions isolated across requests.
  let queue = Promise.resolve();
  app.use('/api', async (req, res, next) => {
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
        try { allowed = new URL(origin).host === req.get('host'); } catch {}
        if (!allowed) return res.status(403).json({ error: 'Cross-origin requests are not allowed.' });
      }
    }
    next();
  });
  const get = async (table, itemId) => {
    const row = (await db.query(`SELECT * FROM ${table} WHERE id = ?`, [itemId]))[0];
    if (!row) fail(404, 'Record not found.');
    return row;
  };
  const project = async projectId => {
    const p = await get('projects', projectId);
    return {
      ...p,
      requirements: JSON.parse(p.requirements)
    };
  };
  const notify = (q, user, body) => q('INSERT INTO notifications (id,user_id,body,seen,created_at) VALUES (?,?,?,?,?)', [id(), user, body, 0, now()]);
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
    database: db.dialect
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
  app.use('/api', async (req, res, next) => {
    const token = req.headers.cookie?.split(';').map(s => s.trim()).find(s => s.startsWith('tm_session='))?.slice(11);
    if (!token) return res.status(401).json({
      error: 'Sign in to continue.'
    });
    const rows = await db.query('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires_at>?', [tokenHash(token), now()]);
    if (!rows.length || rows[0].status !== 'active') return res.status(401).json({
      error: 'Your session has expired. Please sign in again.'
    });
    req.user = publicUser(rows[0], true);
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
    await db.query('UPDATE users SET profile=? WHERE id=?', [JSON.stringify(profile), req.user.id]);
    res.json({
      user: {
        ...req.user,
        profile
      }
    });
  });
  app.get('/api/projects', async (req, res) => {
    const rows = await db.query('SELECT p.*,u.name AS teacher_name FROM projects p JOIN users u ON u.id=p.teacher_id ORDER BY p.created_at,p.id');
    res.json(rows.map(p => {
      p.requirements = JSON.parse(p.requirements);
      return {
        ...p,
        fit: projectFit(req.user.profile, p, req.user.status)
      };
    }));
  });
  app.post('/api/projects', role('teacher'), async (req, res) => {
    const r = validateRequirements(req.body.requirements);
    const p = {
      id: id(),
      teacher_id: req.user.id,
      title: text(req.body.title, 'Title', 160),
      description: text(req.body.description, 'Description', 5000),
      category: text(req.body.category, 'Category', 80),
      status: 'open',
      requirements: JSON.stringify(r),
      created_at: now()
    };
    await db.transaction(async q => {
      await q('INSERT INTO projects (id,teacher_id,title,description,category,status,requirements,created_at) VALUES (?,?,?,?,?,?,?,?)', Object.values(p));
      await audit(q, req.user.id, 'project.created', p.id);
    });
    res.status(201).json({
      ...p,
      requirements: r
    });
  });
  app.put('/api/projects/:id', role('teacher'), async (req, res) => {
    const p = await project(req.params.id);
    if (p.teacher_id !== req.user.id) fail(403, 'Only the project owner can edit this project.');
    if ((await db.query('SELECT id FROM teams WHERE project_id=?', [p.id])).length) fail(409, 'Requirements are locked once a team is formed. Create a new project for revised requirements.');
    const r = validateRequirements(req.body.requirements);
    if (!['open', 'closed'].includes(req.body.status)) fail(400, 'Invalid project status.');
    await db.transaction(async q => {
      await q('UPDATE projects SET title=?,description=?,category=?,status=?,requirements=? WHERE id=?', [text(req.body.title, 'Title', 160), text(req.body.description, 'Description', 5000), text(req.body.category, 'Category', 80), req.body.status, JSON.stringify(r), p.id]);
      await audit(q, req.user.id, 'project.updated', p.id);
    });
    res.json({
      ok: true
    });
  });
  app.get('/api/teams', async (req, res) => {
    const rows = req.user.role === 'admin' ? await db.query('SELECT * FROM teams ORDER BY created_at DESC') : req.user.role === 'teacher' ? await db.query('SELECT t.* FROM teams t JOIN projects p ON p.id=t.project_id WHERE p.teacher_id=? ORDER BY t.created_at DESC', [req.user.id]) : await db.query('SELECT t.* FROM teams t JOIN memberships m ON m.team_id=t.id WHERE m.user_id=?', [req.user.id]);
    const output = [];
    for (const row of rows) {
      const t = await teamAccess(row.id, req.user);
      output.push({
        ...t,
        coverage: coverage(t.members.map(m => m.profile), t.project.requirements),
        invitations: await db.query('SELECT i.*,u.name AS recipient_name FROM invitations i JOIN users u ON u.id=i.recipient_id WHERE i.team_id=? ORDER BY i.created_at DESC', [t.id]),
        milestones: await db.query('SELECT * FROM milestones WHERE team_id=? ORDER BY due_at', [t.id])
      });
    }
    res.json(output);
  });
  app.post('/api/teams', role('student'), async (req, res) => {
    const p = await project(text(req.body.projectId, 'Project ID', 64));
    if (p.status !== 'open') fail(409, 'This project is closed.');
    const check = eligibility(req.user.profile, p.requirements, req.user.status);
    if (!check.eligible) fail(400, check.reasons.join(' '));
    if ((await db.query('SELECT team_id FROM memberships WHERE user_id=?', [req.user.id])).length) fail(409, 'You already belong to a team.');
    const teamId = id();
    await db.transaction(async q => {
      await q('INSERT INTO teams (id,project_id,leader_id,name,status,feedback,created_at) VALUES (?,?,?,?,?,?,?)', [teamId, p.id, req.user.id, text(req.body.name, 'Team name', 120), 'forming', '', now()]);
      await q('INSERT INTO memberships (team_id,user_id) VALUES (?,?)', [teamId, req.user.id]);
      await audit(q, req.user.id, 'team.created', teamId);
    });
    res.status(201).json({
      id: teamId
    });
  });
  app.get('/api/teams/:id/candidates', role('student'), async (req, res) => {
    const t = await teamAccess(req.params.id, req.user);
    if (t.leader_id !== req.user.id) fail(403, 'Only the team leader can invite candidates.');
    if (t.status !== 'forming') fail(409, 'Only forming teams can invite candidates.');
    const candidates = await db.query("SELECT u.* FROM users u WHERE u.role='student' AND u.status='active' AND u.id NOT IN (SELECT user_id FROM memberships)");
    res.json(candidates.map(u => {
      const candidate = publicUser(u);
      return {
        ...candidate,
        ...eligibility(candidate.profile, t.project.requirements, u.status),
        complementarity: complementarity(candidate.profile, t.members.map(m => m.profile), t.project)
      };
    }).sort((a, b) => b.complementarity.score - a.complementarity.score));
  });
  app.post('/api/teams/:id/invitations', role('student'), async (req, res) => {
    const t = await teamAccess(req.params.id, req.user);
    if (t.leader_id !== req.user.id || t.status !== 'forming') fail(403, 'Only the leader of a forming team can invite.');
    if (t.members.length >= t.project.requirements.maxSize) fail(409, 'This team is full.');
    const candidate = await get('users', text(req.body.userId, 'Student ID', 64));
    if (candidate.role !== 'student' || !eligibility(JSON.parse(candidate.profile), t.project.requirements, candidate.status).eligible) fail(400, 'This student does not meet the prerequisites.');
    if ((await db.query('SELECT team_id FROM memberships WHERE user_id=?', [candidate.id])).length) fail(409, 'This student already has a team.');
    if ((await db.query("SELECT id FROM invitations WHERE team_id=? AND recipient_id=? AND status='pending'", [t.id, candidate.id])).length) fail(409, 'An invitation is already pending.');
    await db.transaction(async q => {
      await q('INSERT INTO invitations (id,team_id,sender_id,recipient_id,status,created_at) VALUES (?,?,?,?,?,?)', [id(), t.id, req.user.id, candidate.id, 'pending', now()]);
      await notify(q, candidate.id, `${req.user.name} invited you to ${t.name}.`);
    });
    res.status(201).json({
      ok: true
    });
  });
  app.get('/api/invitations', async (req, res) => res.json(await db.query('SELECT i.*,t.name AS team_name,p.title AS project_title FROM invitations i JOIN teams t ON t.id=i.team_id JOIN projects p ON p.id=t.project_id WHERE i.recipient_id=? ORDER BY i.created_at DESC', [req.user.id])));
  app.post('/api/invitations/:id/respond', role('student'), async (req, res) => {
    const inv = await get('invitations', req.params.id);
    if (inv.recipient_id !== req.user.id) fail(403, 'This invitation belongs to another student.');
    if (inv.status !== 'pending') fail(409, 'This invitation has already been answered.');
    const action = req.body.action;
    if (!['accepted', 'rejected'].includes(action)) fail(400, 'Choose accepted or rejected.');
    const t = await get('teams', inv.team_id);
    if (action === 'accepted') {
      const p = await project(t.project_id);
      if (t.status !== 'forming') fail(409, 'This team is no longer accepting members.');
      if (!eligibility(req.user.profile, p.requirements, req.user.status).eligible) fail(400, 'You no longer meet this project’s prerequisites.');
      if ((await db.query('SELECT user_id FROM memberships WHERE team_id=?', [t.id])).length >= p.requirements.maxSize) fail(409, 'This team is full.');
      if ((await db.query('SELECT team_id FROM memberships WHERE user_id=?', [req.user.id])).length) fail(409, 'Leave your existing team first.');
    }
    await db.transaction(async q => {
      if (action === 'accepted') {
        await q('INSERT INTO memberships (team_id,user_id) VALUES (?,?)', [t.id, req.user.id]);
        await q("UPDATE invitations SET status='withdrawn' WHERE recipient_id=? AND status='pending' AND id<>?", [req.user.id, inv.id]);
      }
      await q('UPDATE invitations SET status=? WHERE id=?', [action, inv.id]);
      await notify(q, t.leader_id, `${req.user.name} ${action} your team invitation.`);
      await audit(q, req.user.id, `invitation.${action}`, inv.id);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/invitations/:id/withdraw', role('student'), async (req, res) => {
    const inv = await get('invitations', req.params.id);
    if (inv.sender_id !== req.user.id) fail(403, 'Only the sender can withdraw this invitation.');
    if (inv.status !== 'pending') fail(409, 'This invitation is no longer pending.');
    await db.query("UPDATE invitations SET status='withdrawn' WHERE id=?", [inv.id]);
    res.json({
      ok: true
    });
  });
  app.post('/api/teams/:id/leave', role('student'), async (req, res) => {
    const t = await teamAccess(req.params.id, req.user);
    if (t.leader_id === req.user.id) fail(409, 'Team leaders must keep their team. Ask an administrator to resolve a leadership change.');
    if (t.status !== 'forming') fail(409, 'Membership is locked during review and after approval.');
    await db.transaction(async q => {
      await q('DELETE FROM memberships WHERE team_id=? AND user_id=?', [t.id, req.user.id]);
      await notify(q, t.leader_id, `${req.user.name} left ${t.name}.`);
      await audit(q, req.user.id, 'team.left', t.id);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/teams/:id/submit', role('student'), async (req, res) => {
    const t = await teamAccess(req.params.id, req.user);
    if (t.leader_id !== req.user.id || t.status !== 'forming') fail(403, 'Only a forming team’s leader can submit.');
    const r = t.project.requirements;
    if (t.members.length < r.minSize || t.members.length > r.maxSize) fail(400, `This project needs ${r.minSize}–${r.maxSize} team members.`);
    if (t.members.some(m => !eligibility(m.profile, r, m.status).eligible)) fail(400, 'Every member must meet the academic prerequisites.');
    await db.transaction(async q => {
      await q("UPDATE teams SET status='submitted',feedback='' WHERE id=?", [t.id]);
      await q("UPDATE invitations SET status='withdrawn' WHERE team_id=? AND status='pending'", [t.id]);
      await notify(q, t.project.teacher_id, `${t.name} is ready for your review.`);
      await audit(q, req.user.id, 'team.submitted', t.id);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/teams/:id/review', role('teacher'), async (req, res) => {
    const t = await teamAccess(req.params.id, req.user);
    if (t.project.teacher_id !== req.user.id || t.status !== 'submitted') fail(409, 'Only the supervising teacher can review a submitted team.');
    if (!['approved', 'changes_requested'].includes(req.body.decision)) fail(400, 'Invalid decision.');
    const feedback = text(req.body.feedback || '', 'Feedback', 2000, req.body.decision === 'changes_requested' ? 1 : 0);
    if (req.body.decision === 'approved' && t.members.some(m => !eligibility(m.profile, t.project.requirements, m.status).eligible)) fail(400, 'Every member must remain active and academically eligible.');
    await db.transaction(async q => {
      await q('UPDATE teams SET status=?,feedback=? WHERE id=?', [req.body.decision === 'approved' ? 'approved' : 'forming', feedback, t.id]);
      if (req.body.decision === 'approved') {
        for (const [index, title] of t.project.requirements.milestones.entries()) await q('INSERT INTO milestones (id,team_id,title,due_at,status,note) VALUES (?,?,?,?,?,?)', [id(), t.id, title, new Date(Date.now() + (index + 1) * 14 * 86400000).toISOString(), 'pending', '']);
      }
      for (const member of t.members) await notify(q, member.id, `${t.name}: ${req.body.decision === 'approved' ? 'approved by your teacher' : 'changes requested'}.${feedback ? ' ' + feedback : ''}`);
      await audit(q, req.user.id, `team.${req.body.decision}`, t.id, feedback);
    });
    res.json({
      ok: true
    });
  });
  app.put('/api/milestones/:id', async (req, res) => {
    const m = await get('milestones', req.params.id);
    const t = await teamAccess(m.team_id, req.user);
    if (req.user.role === 'admin' || t.status !== 'approved') fail(403, 'Only approved team members and their teacher can update milestones.');
    if (!['pending', 'in_progress', 'completed'].includes(req.body.status)) fail(400, 'Invalid milestone status.');
    await db.transaction(async q => {
      await q('UPDATE milestones SET status=?,note=? WHERE id=?', [req.body.status, text(req.body.note || '', 'Check-in note', 2000, 0), m.id]);
      await audit(q, req.user.id, 'milestone.updated', m.id);
    });
    res.json({
      ok: true
    });
  });
  app.get('/api/teachers', async (req, res) => {
    const teachers = await db.query("SELECT * FROM users WHERE role='teacher' AND status='active'");
    res.json(teachers.map(t => {
      const u = publicUser(t);
      return {
        ...u,
        sharedTopics: u.profile.interests.filter(i => req.user.profile.interests.includes(i)),
        sharedAvailability: u.profile.availability.filter(a => req.user.profile.availability.includes(a))
      };
    }).sort((a, b) => b.sharedTopics.length - a.sharedTopics.length));
  });
  app.get('/api/guidance', async (req, res) => {
    const rows = await db.query('SELECT g.*,s.name AS student_name,t.name AS teacher_name FROM guidance g JOIN users s ON s.id=g.student_id JOIN users t ON t.id=g.teacher_id WHERE g.student_id=? OR g.teacher_id=? ORDER BY g.created_at DESC', [req.user.id, req.user.id]);
    for (const g of rows) {
      g.messages = await db.query('SELECT m.*,u.name AS sender_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.guidance_id=? ORDER BY m.created_at', [g.id]);
      g.meetings = await db.query('SELECT * FROM meetings WHERE guidance_id=? ORDER BY starts_at', [g.id]);
      if (g.status === 'accepted') {
        const other = await get('users', g.student_id === req.user.id ? g.teacher_id : g.student_id);
        g.contact = {
          name: other.name,
          email: other.email
        };
      }
    }
    res.json(rows);
  });
  app.post('/api/guidance', role('student'), async (req, res) => {
    const teacher = await get('users', text(req.body.teacherId, 'Teacher ID', 64));
    if (teacher.role !== 'teacher' || teacher.status !== 'active') fail(400, 'Choose an active teacher.');
    await db.transaction(async q => {
      await q('INSERT INTO guidance (id,student_id,teacher_id,topic,body,status,created_at) VALUES (?,?,?,?,?,?,?)', [id(), req.user.id, teacher.id, text(req.body.topic, 'Topic', 160), text(req.body.body, 'Request', 3000), 'pending', now()]);
      await notify(q, teacher.id, `${req.user.name} requested academic guidance.`);
    });
    res.status(201).json({
      ok: true
    });
  });
  app.post('/api/guidance/:id/respond', role('teacher'), async (req, res) => {
    const g = await conversation(req.params.id, req.user);
    if (g.teacher_id !== req.user.id || g.status !== 'pending') fail(409, 'This request cannot be answered.');
    if (!['accepted', 'rejected'].includes(req.body.action)) fail(400, 'Invalid response.');
    await db.transaction(async q => {
      await q('UPDATE guidance SET status=? WHERE id=?', [req.body.action, g.id]);
      await notify(q, g.student_id, `${req.user.name} ${req.body.action} your guidance request.`);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/guidance/:id/messages', async (req, res) => {
    const g = await conversation(req.params.id, req.user);
    if (g.status !== 'accepted') fail(403, 'Messaging opens after a guidance request is accepted.');
    await db.transaction(async q => {
      await q('INSERT INTO messages (id,guidance_id,sender_id,body,created_at) VALUES (?,?,?,?,?)', [id(), g.id, req.user.id, text(req.body.body, 'Message', 3000), now()]);
      await notify(q, g.student_id === req.user.id ? g.teacher_id : g.student_id, `${req.user.name} sent a message about ${g.topic}.`);
    });
    res.status(201).json({
      ok: true
    });
  });
  app.post('/api/guidance/:id/meetings', async (req, res) => {
    const g = await conversation(req.params.id, req.user);
    if (g.status !== 'accepted') fail(403, 'Meeting proposals open after acceptance.');
    const date = new Date(req.body.startsAt);
    if (Number.isNaN(date.getTime()) || date <= new Date() || date.getTime() > Date.now() + 366 * 86400000) fail(400, 'Choose a meeting time within the next year.');
    const duration = integer(req.body.duration, 15, 120, 'Duration');
    await db.transaction(async q => {
      await q('INSERT INTO meetings (id,guidance_id,proposer_id,starts_at,duration,status) VALUES (?,?,?,?,?,?)', [id(), g.id, req.user.id, date.toISOString(), duration, 'pending']);
      await notify(q, g.student_id === req.user.id ? g.teacher_id : g.student_id, `${req.user.name} proposed a meeting for ${date.toISOString()}.`);
    });
    res.status(201).json({
      ok: true
    });
  });
  app.post('/api/meetings/:id/respond', async (req, res) => {
    const m = await get('meetings', req.params.id);
    const g = await conversation(m.guidance_id, req.user);
    if (m.proposer_id === req.user.id || m.status !== 'pending' || g.status !== 'accepted') fail(409, 'Only the invited participant can answer a pending proposal.');
    if (!['accepted', 'rejected'].includes(req.body.action)) fail(400, 'Invalid response.');
    if (new Date(m.starts_at) <= new Date()) fail(409, 'This meeting proposal has expired.');
    await db.transaction(async q => {
      await q('UPDATE meetings SET status=? WHERE id=?', [req.body.action, m.id]);
      await notify(q, m.proposer_id, `${req.user.name} ${req.body.action} your meeting proposal.`);
    });
    res.json({
      ok: true
    });
  });
  app.get('/api/notifications', async (req, res) => res.json(await db.query('SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100', [req.user.id])));
  app.post('/api/notifications/read', async (req, res) => {
    await db.query('UPDATE notifications SET seen=1 WHERE user_id=?', [req.user.id]);
    res.json({
      ok: true
    });
  });
  app.get('/api/admin/users', role('admin'), async (req, res) => res.json((await db.query('SELECT * FROM users ORDER BY created_at')).map(u => publicUser(u, true))));
  app.put('/api/admin/users/:id', role('admin'), async (req, res) => {
    if (req.params.id === req.user.id) fail(400, 'You cannot change your own administrator account.');
    await get('users', req.params.id);
    if (!['active', 'pending', 'suspended'].includes(req.body.status) || !['student', 'teacher', 'admin'].includes(req.body.role)) fail(400, 'Invalid account status or role.');
    const target = await get('users', req.params.id);
    if (target.role !== req.body.role) {
      if ((await db.query('SELECT team_id FROM memberships WHERE user_id=?', [target.id])).length || (await db.query('SELECT id FROM projects WHERE teacher_id=?', [target.id])).length || (await db.query('SELECT id FROM guidance WHERE student_id=? OR teacher_id=?', [target.id, target.id])).length) fail(409, 'Role changes are blocked while the account has teams, projects, or guidance records.');
    }
    await db.transaction(async q => {
      await q('UPDATE users SET status=?,role=? WHERE id=?', [req.body.status, req.body.role, req.params.id]);
      await q('DELETE FROM sessions WHERE user_id=?', [req.params.id]);
      await audit(q, req.user.id, 'user.moderated', req.params.id, `${req.body.role}: ${req.body.status}`);
    });
    res.json({
      ok: true
    });
  });
  app.get('/api/admin/audit', role('admin'), async (req, res) => res.json(await db.query('SELECT a.*,u.name AS actor_name FROM audit a JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 200')));
  app.use('/api', (req, res) => res.status(404).json({
    error: 'API endpoint not found.'
  }));
  app.use(express.static(resolve('dist')));
  app.get('/{*path}', (req, res) => res.sendFile(resolve('dist/index.html')));
  app.use((error, req, res, next) => {
    if (error.status) return res.status(error.status).json({
      error: error.message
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
