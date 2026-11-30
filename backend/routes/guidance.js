import {pageResult} from '../services/pagination.js';
import { checkMeetingConflict } from '../services/scheduling.js';
import { now, id, fail, text, list, integer, validateProfile, validateRequirements } from '../services/validation.js';
import { publicUser } from '../security.js';
import { projectFit, eligibility, coverage, complementarity } from '../matching.js';
export function registerGuidance({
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
    res.json(pageResult(req,res,rows));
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
    await checkMeetingConflict(db, g, date.toISOString(), duration);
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
    if (req.body.action === 'accepted') await checkMeetingConflict(db, g, m.starts_at, m.duration, m.id);
    await db.transaction(async q => {
      await q('UPDATE meetings SET status=? WHERE id=?', [req.body.action, m.id]);
      await notify(q, m.proposer_id, `${req.user.name} ${req.body.action} your meeting proposal.`);
    });
    res.json({
      ok: true
    });
  });
}
