import { syncProjectValues } from '../services/records.js';
import { checkMeetingConflict } from '../services/scheduling.js';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { now, id, fail, text, integer } from '../services/validation.js';
import { hashPassword, verifyPassword, tokenHash } from '../security.js';
import { DEFAULT_WEIGHTS } from '../matching.js';
export { migrateExtended, syncAcademic } from '../services/extensions-schema.js';
import { sendMail } from '../services/extensions-schema.js';
export function registerRecovery({
  app,
  db,
  authLimit
}) {
  app.post('/api/auth/forgot-password', authLimit, async (req, res) => {
    const email = text(req.body.email, 'Email', 190).toLowerCase();
    const user = (await db.query('SELECT * FROM users WHERE email=?', [email]))[0];
    if (user) {
      try {
        await sendMail(db, user, 'reset');
      } catch (error) {
        console.error('Recovery email delivery failed:', error.code || 'delivery error');
      }
    }
    res.json({
      ok: true,
      message: 'If this account exists, a recovery email has been sent.'
    });
  });
  app.post('/api/auth/reset-password', authLimit, async (req, res) => {
    const password = text(req.body.password, 'Password', 128, 10);
    const token = text(req.body.token, 'Token', 128);
    await db.transaction(async q => {
      const row = (await q("SELECT * FROM account_tokens WHERE id=? AND kind='reset' AND expires_at>?", [tokenHash(token), now()]))[0];
      if (!row) fail(400, 'This recovery link is invalid or expired.');
      await q('UPDATE users SET password=? WHERE id=?', [hashPassword(password), row.user_id]);
      await q('DELETE FROM sessions WHERE user_id=?', [row.user_id]);
      await q("DELETE FROM account_tokens WHERE user_id=? AND kind='reset'", [row.user_id]);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/auth/verify-email', authLimit, async (req, res) => {
    await db.transaction(async q => {
      const row = (await q("SELECT * FROM account_tokens WHERE id=? AND kind='verify' AND expires_at>?", [tokenHash(text(req.body.token, 'Token', 128)), now()]))[0];
      if (!row) fail(400, 'This verification link is invalid or expired.');
      if (!(await q('SELECT user_id FROM account_verification WHERE user_id=?', [row.user_id])).length) await q('INSERT INTO account_verification(user_id,email_verified,academic_status,feedback) VALUES(?,?,?,?)', [row.user_id, 0, 'self_reported', '']);
      await q('UPDATE account_verification SET email_verified=1 WHERE user_id=?', [row.user_id]);
      await q('DELETE FROM account_tokens WHERE id=?', [row.id]);
    });
    res.json({
      ok: true
    });
  });
}
export function registerExtended({
  app,
  db,
  get,
  project,
  notify,
  audit,
  role,
  teamAccess,
  conversation
}) {
  app.get('/api/account', async (req, res) => res.json({
    verification: (await db.query('SELECT * FROM account_verification WHERE user_id=?', [req.user.id]))[0] || {
      email_verified: 0,
      academic_status: 'self_reported',
      feedback: ''
    },
    sessions: await db.query('SELECT id,expires_at FROM sessions WHERE user_id=?', [req.user.id]),
    files: await db.query('SELECT id,name,mime,size,created_at FROM evidence_files WHERE user_id=?', [req.user.id])
  }));
  app.post('/api/account/verify', async (req, res) => {
    await sendMail(db, await get('users', req.user.id), 'verify');
    res.json({
      ok: true
    });
  });
  app.post('/api/account/password', async (req, res) => {
    const user = await get('users', req.user.id);
    if (!verifyPassword(text(req.body.current, 'Current password', 128), user.password)) fail(400, 'Current password is incorrect.');
    await db.transaction(async q => {
      await q('UPDATE users SET password=? WHERE id=?', [hashPassword(text(req.body.password, 'New password', 128, 10)), user.id]);
      await q('DELETE FROM sessions WHERE user_id=? AND id<>?', [user.id, req.session]);
    });
    res.json({
      ok: true
    });
  });
  app.delete('/api/account/sessions/:id', async (req, res) => {
    await db.query('DELETE FROM sessions WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
    res.json({
      ok: true
    });
  });
  app.get('/api/account/mail', role('admin'), async (req, res) => {
    if (process.env.NODE_ENV === 'production' || process.env.SMTP_HOST) fail(404, 'Development mail viewer is disabled.');
    res.json(await db.query('SELECT m.*,u.email FROM mail_outbox m JOIN users u ON u.id=m.user_id ORDER BY m.created_at DESC LIMIT 50'));
  });
  app.get('/api/catalogue', async (req, res) => res.json(await db.query('SELECT * FROM catalogue ORDER BY kind,name')));
  app.post('/api/catalogue', role('admin'), async (req, res) => {
    if (!['course', 'skill', 'interest', 'role'].includes(req.body.kind)) fail(400, 'Invalid catalogue kind.');
    const name = text(req.body.name, 'Name', 120);
    if ((await db.query('SELECT id FROM catalogue WHERE kind=? AND name=?', [req.body.kind, name])).length) fail(409, 'This item already exists.');
    await db.query('INSERT INTO catalogue(id,kind,name) VALUES(?,?,?)', [id(), req.body.kind, name]);
    res.status(201).json({
      ok: true
    });
  });
  app.post('/api/account/academic-review', async (req, res) => {
    if (!(await db.query('SELECT user_id FROM account_verification WHERE user_id=?', [req.user.id])).length) await db.query('INSERT INTO account_verification(user_id,email_verified,academic_status,feedback) VALUES(?,?,?,?)', [req.user.id, 0, 'self_reported', '']);
    await db.query("UPDATE account_verification SET academic_status='pending' WHERE user_id=?", [req.user.id]);
    res.json({
      ok: true
    });
  });
  app.get('/api/verification', role('teacher', 'admin'), async (req, res) => res.json(await db.query("SELECT v.*,u.name,u.email,u.profile FROM account_verification v JOIN users u ON u.id=v.user_id WHERE v.academic_status='pending'")));
  app.get('/api/verification/:id/files', role('teacher', 'admin'), async (req, res) => {if(req.user.role==='teacher'&&!(await db.query("SELECT user_id FROM account_verification WHERE user_id=? AND academic_status<>'self_reported'",[req.params.id])).length)fail(403,'The owner must submit their evidence for review.');res.json(await db.query('SELECT id,name,mime,size FROM evidence_files WHERE user_id=?',[req.params.id]));});
  app.put('/api/verification/:id', role('teacher', 'admin'), async (req, res) => {
    if (req.params.id === req.user.id) fail(403, 'You cannot verify your own records.');
    if (!['verified', 'changes_requested'].includes(req.body.status)) fail(400, 'Invalid review status.');
    await db.transaction(async q => {
      await q('UPDATE account_verification SET academic_status=?,feedback=? WHERE user_id=?', [req.body.status, text(req.body.feedback || '', 'Feedback', 2000, req.body.status === 'changes_requested' ? 1 : 0), req.params.id]);
      await audit(q, req.user.id, 'academic.reviewed', req.params.id, req.body.status);
      await notify(q, req.params.id, `Academic records: ${req.body.status}.`);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/evidence', async (req, res) => {
    const name = text(req.body.name, 'Filename', 180);
    const mime = req.body.mime;
    const signatures = {
      'application/pdf': b => b.subarray(0, 5).toString() === '%PDF-',
      'image/png': b => b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
      'image/jpeg': b => b[0] === 255 && b[1] === 216 && b[2] === 255
    };
    if (!signatures[mime] || typeof req.body.content !== 'string') fail(400, 'Only PDF, PNG, and JPEG evidence is supported.');
    const bytes = Buffer.from(req.body.content, 'base64');
    if (!bytes.length || bytes.length > 10 * 1024 * 1024 || !signatures[mime](bytes)) fail(400, 'Invalid file or file larger than 10 MB.');
    const fileId = id();
    const directory = resolve(process.env.UPLOAD_DIR || 'data/evidence');
    mkdirSync(directory, {
      recursive: true
    });
    const path = resolve(directory, fileId);
    writeFileSync(path, bytes, {
      mode: 0o600
    });
    await db.query('INSERT INTO evidence_files(id,user_id,name,mime,path,size,created_at) VALUES(?,?,?,?,?,?,?)', [fileId, req.user.id, name, mime, path, bytes.length, now()]);
    res.status(201).json({
      id: fileId
    });
  });
  app.get('/api/evidence/:id', async (req, res) => {
    const f = await get('evidence_files', req.params.id);
    if (f.user_id !== req.user.id) {
      if (!['admin', 'teacher'].includes(req.user.role)) fail(403, 'This evidence is private.');
      if (req.user.role === 'teacher' && !(await db.query("SELECT user_id FROM account_verification WHERE user_id=? AND academic_status<>'self_reported'", [f.user_id])).length) fail(403, 'The owner must submit their evidence for academic review first.');
    }
    res.set({
      'Content-Type': f.mime,
      'Content-Disposition': `attachment; filename="evidence.${f.mime === 'application/pdf' ? 'pdf' : f.mime === 'image/png' ? 'png' : 'jpg'}"`
    });
    res.send(readFileSync(f.path));
  });
  app.get('/api/matching/settings', async (req, res) => {
    const row = (await db.query('SELECT * FROM matching_settings ORDER BY created_at DESC LIMIT 1'))[0];
    res.json(row ? {
      ...row,
      weights: JSON.parse(row.weights)
    } : {
      id: 'default',
      weights: DEFAULT_WEIGHTS
    });
  });
  app.post('/api/matching/settings', role('admin'), async (req, res) => {
    const w = req.body.weights;
    if (!w || Object.keys(w).length !== 5 || Object.keys(DEFAULT_WEIGHTS).some(k => typeof w[k] !== 'number' || w[k] < 0 || w[k] > 1) || Math.abs(Object.values(w).reduce((a, b) => a + b, 0) - 1) > 0.00001) fail(400, 'Provide all five weights totaling 100%.');
    const version = id();
    await db.query('INSERT INTO matching_settings(id,weights,actor_id,created_at) VALUES(?,?,?,?)', [version, JSON.stringify(w), req.user.id, now()]);
    res.status(201).json({
      id: version
    });
  });
  app.get('/api/teams/:id/history', async (req, res) => {
    await teamAccess(req.params.id, req.user);
    res.json({
      approvals: await db.query('SELECT h.*,u.name FROM approval_history h JOIN users u ON u.id=h.actor_id WHERE team_id=? ORDER BY created_at DESC', [req.params.id]),
      requests: await db.query('SELECT * FROM team_requests WHERE team_id=? ORDER BY created_at DESC', [req.params.id])
    });
  });
  app.post('/api/teams/:id/requests', async (req, res) => {
    const t = await teamAccess(req.params.id, req.user);
    if (t.leader_id !== req.user.id) fail(403, 'Only the leader can initiate a team change.');
    if (!['transfer', 'dissolve', 'remove_member'].includes(req.body.kind)) fail(400, 'Invalid change request.');
    if (req.body.kind === 'dissolve' && t.status !== 'forming') fail(409, 'Only forming teams can be dissolved directly.');
    const target = req.body.targetId || '';
    if (req.body.kind !== 'dissolve' && (target === req.user.id || !t.members.some(m => m.id === target))) fail(400, 'Choose another member of this team.');
    const reason = text(req.body.reason, 'Reason', 2000);
    await db.transaction(async q => {
      if (req.body.kind === 'dissolve') {
        await q('DELETE FROM memberships WHERE team_id=?', [t.id]);
        await q("UPDATE teams SET status='dissolved' WHERE id=?", [t.id]);
        await q("UPDATE invitations SET status='withdrawn' WHERE team_id=? AND status='pending'", [t.id]);
      }
      await q('INSERT INTO team_requests(id,team_id,actor_id,target_id,kind,status,reason,created_at) VALUES(?,?,?,?,?,?,?,?)', [id(), t.id, req.user.id, target, req.body.kind, req.body.kind === 'dissolve' ? 'accepted' : 'pending', reason, now()]);
      await audit(q, req.user.id, 'team.' + req.body.kind, t.id, reason);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/team-requests/:id/respond', async (req, res) => {
    const r = await get('team_requests', req.params.id);
    const t = await teamAccess(r.team_id, req.user);
    if (r.status !== 'pending' || r.actor_id !== t.leader_id || t.status === 'dissolved' || !t.members.some(m => m.id === r.target_id)) fail(409, 'This request is no longer pending.');
    if (r.kind === 'transfer' ? r.target_id !== req.user.id : t.project.teacher_id !== req.user.id) fail(403, 'Only the nominated member or supervising teacher can decide.');
    if (!['accepted', 'rejected'].includes(req.body.action)) fail(400, 'Invalid response.');
    await db.transaction(async q => {
      if (req.body.action === 'accepted') {
        if (r.kind === 'transfer') await q('UPDATE teams SET leader_id=? WHERE id=?', [r.target_id, t.id]);else {
          await q('DELETE FROM memberships WHERE team_id=? AND user_id=?', [t.id, r.target_id]);
          await q("UPDATE teams SET status='forming',feedback='Membership changed: resubmit for approval.' WHERE id=?", [t.id]);
        }
      }
      await q('UPDATE team_requests SET status=? WHERE id=?', [req.body.action, r.id]);
      await audit(q, req.user.id, 'team.change_' + req.body.action, t.id, r.reason);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/guidance/:id/close', async (req, res) => {
    const g = await conversation(req.params.id, req.user);
    if (!['pending', 'accepted'].includes(g.status)) fail(409, 'This guidance request is already closed.');
    await db.query('UPDATE guidance SET status=? WHERE id=?', [g.status === 'pending' ? 'withdrawn' : 'closed', g.id]);
    res.json({
      ok: true
    });
  });
  app.put('/api/meetings/:id', async (req, res) => {
    const m = await get('meetings', req.params.id);
    const g = await conversation(m.guidance_id, req.user);
    if (g.status !== 'accepted') fail(409, 'The guidance relationship is not active.');
    if (req.body.action === 'cancel') {
      await db.query("UPDATE meetings SET status='cancelled' WHERE id=?", [m.id]);
    } else {
      const starts = new Date(req.body.startsAt);
      if (!Number.isFinite(starts.getTime()) || starts <= new Date()) fail(400, 'Choose a future meeting time.');
      await checkMeetingConflict(db, g, starts.toISOString(), m.duration, m.id);
      await db.query("UPDATE meetings SET starts_at=?,proposer_id=?,status='pending' WHERE id=?", [starts.toISOString(), req.user.id, m.id]);
    }
    res.json({
      ok: true
    });
  });
  app.get('/api/meetings/:id/calendar', async (req, res) => {
    const m = await get('meetings', req.params.id);
    await conversation(m.guidance_id, req.user);
    if (m.status !== 'accepted') fail(409, 'Only accepted meetings can be exported.');
    const stamp = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    res.set({
      'Content-Type': 'text/calendar',
      'Content-Disposition': 'attachment; filename="teammatch-meeting.ics"'
    });
    res.send(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TeamMatch//Academic meetings//EN', 'BEGIN:VEVENT', 'UID:' + m.id + '@teammatch', 'DTSTAMP:' + stamp(now()), 'DTSTART:' + stamp(m.starts_at), 'DTEND:' + stamp(new Date(new Date(m.starts_at).getTime() + m.duration * 60000)), 'SUMMARY:Academic guidance meeting', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'));
  });
  app.put('/api/milestones/:id/schedule', role('teacher'), async (req, res) => {
    const m = await get('milestones', req.params.id);
    const t = await teamAccess(m.team_id, req.user);
    if (t.project.teacher_id !== req.user.id) fail(403, 'Only the supervisor can edit deadlines.');
    const date = new Date(req.body.dueAt);
    if (!Number.isFinite(date.getTime())) fail(400, 'Invalid date.');
    await db.query('UPDATE milestones SET title=?,due_at=? WHERE id=?', [text(req.body.title, 'Title', 160), date.toISOString(), m.id]);
    res.json({
      ok: true
    });
  });
  app.post('/api/projects/:id/state', role('teacher'), async (req, res) => {
    const p = await project(req.params.id);
    if (p.teacher_id !== req.user.id) fail(403, 'Only the owning teacher can manage this project.');
    if (!['draft', 'open', 'closed', 'archived'].includes(req.body.status)) fail(400, 'Invalid project status.');
    await db.transaction(async q => {
      await q('UPDATE projects SET status=? WHERE id=?', [req.body.status, p.id]);
      await audit(q, req.user.id, 'project.status', p.id, req.body.status);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/projects/:id/duplicate', role('teacher'), async (req, res) => {
    const p = await project(req.params.id);
    if (p.teacher_id !== req.user.id) fail(403, 'Only the owner can duplicate this project.');
    const next = id();
    await db.query('INSERT INTO projects(id,teacher_id,title,description,category,status,requirements,created_at) VALUES(?,?,?,?,?,?,?,?)', [next, req.user.id, p.title.slice(0, 150) + ' (copy)', p.description, p.category, 'draft', JSON.stringify(p.requirements), now()]);
    await syncProjectValues(db.query, next, p.requirements);
    res.status(201).json({
      id: next
    });
  });
  app.get('/api/teams/:id/roles', async (req, res) => {
    await teamAccess(req.params.id, req.user);
    res.json(await db.query('SELECT * FROM team_roles WHERE team_id=?', [req.params.id]));
  });
  app.put('/api/teams/:id/roles', async (req, res) => {
    const t = await teamAccess(req.params.id, req.user);
    if (t.leader_id !== req.user.id) fail(403, 'Only the leader can assign responsibilities.');
    if (!t.members.some(m => m.id === req.body.userId) || !t.project.requirements.roles.includes(req.body.role)) fail(400, 'Select a current member and a required project role.');
    await db.transaction(async q => {
      await q('DELETE FROM team_roles WHERE team_id=? AND user_id=?', [t.id, req.body.userId]);
      await q('INSERT INTO team_roles(team_id,user_id,role_name) VALUES(?,?,?)', [t.id, req.body.userId, req.body.role]);
      await audit(q, req.user.id, 'team.role_assigned', t.id, req.body.role);
    });
    res.json({
      ok: true
    });
  });
  app.get('/api/milestones/:id/history', async (req, res) => {
    const m = await get('milestones', req.params.id);
    await teamAccess(m.team_id, req.user);
    res.json(await db.query('SELECT h.*,u.name FROM milestone_history h JOIN users u ON u.id=h.actor_id WHERE milestone_id=? ORDER BY created_at DESC', [m.id]));
  });
  app.get('/api/evaluations', async (req, res) => res.json(await db.query('SELECT e.*,p.title FROM recommendation_evaluations e JOIN projects p ON p.id=e.project_id WHERE e.user_id=? ORDER BY e.created_at DESC LIMIT 100', [req.user.id])));
  app.post('/api/projects/:id/evaluate', role('student'), async (req, res) => {
    const p = await project(req.params.id);
    if (['draft', 'archived'].includes(p.status)) fail(404, 'Project is not available.');
    const settings = (await db.query('SELECT * FROM matching_settings ORDER BY created_at DESC LIMIT 1'))[0];
    const {
      projectFit
    } = await import('../matching.js');
    const result = projectFit(req.user.profile, p, req.user.status, settings ? JSON.parse(settings.weights) : undefined);
    const evaluationId = id();
    await db.query('INSERT INTO recommendation_evaluations(id,user_id,project_id,version,result,created_at) VALUES(?,?,?,?,?,?)', [evaluationId, req.user.id, p.id, settings?.id || 'default', JSON.stringify(result), now()]);
    res.status(201).json({
      id: evaluationId
    });
  });
  app.post('/api/reports', async (req, res) => {
    if (!['user', 'project', 'team'].includes(req.body.targetType)) fail(400, 'Invalid report type.');
    const reportId = id();
    await db.query('INSERT INTO reports(id,actor_id,target_type,target_id,reason,status,resolution,created_at) VALUES(?,?,?,?,?,?,?,?)', [reportId, req.user.id, req.body.targetType, text(req.body.targetId, 'Target', 64), text(req.body.reason, 'Reason', 2000), 'open', '', now()]);
    res.status(201).json({
      id: reportId
    });
  });
  app.get('/api/admin/reports', role('admin'), async (req, res) => res.json(await db.query('SELECT r.*,u.name FROM reports r JOIN users u ON u.id=r.actor_id ORDER BY created_at DESC')));
  app.put('/api/admin/reports/:id', role('admin'), async (req, res) => {
    await get('reports', req.params.id);
    await db.transaction(async q => {
      await q("UPDATE reports SET status='resolved',resolution=? WHERE id=?", [text(req.body.resolution, 'Resolution', 2000), req.params.id]);
      await audit(q, req.user.id, 'report.resolved', req.params.id, req.body.resolution);
    });
    res.json({
      ok: true
    });
  });
}
