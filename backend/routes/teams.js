import {pageResult} from '../services/pagination.js';
import { now, id, fail, text, list, integer, validateProfile, validateRequirements } from '../services/validation.js';
import { publicUser } from '../security.js';
import { projectFit, eligibility, coverage, complementarity } from '../matching.js';
export function registerTeams({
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
    res.json(pageResult(req,res,output));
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
    if (new Date(inv.created_at).getTime() + 7 * 86400000 < Date.now()) fail(409, 'This invitation has expired.');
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
    if (new Date(inv.created_at).getTime() + 7 * 86400000 < Date.now()) fail(409, 'This invitation has expired.');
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
      await q('INSERT INTO approval_history(id,team_id,actor_id,decision,feedback,created_at) VALUES(?,?,?,?,?,?)', [id(), t.id, req.user.id, req.body.decision, feedback, now()]);
      if (req.body.decision === 'approved' && !(await q('SELECT id FROM milestones WHERE team_id=?', [t.id])).length) {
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
      await q('INSERT INTO milestone_history(id,milestone_id,actor_id,status,note,created_at) VALUES(?,?,?,?,?,?)', [id(), m.id, req.user.id, req.body.status, req.body.note || '', now()]);
      await audit(q, req.user.id, 'milestone.updated', m.id);
    });
    res.json({
      ok: true
    });
  });
}
