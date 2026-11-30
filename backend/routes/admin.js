import {pageResult} from '../services/pagination.js';
import { now, id, fail, text, list, integer, validateProfile, validateRequirements } from '../services/validation.js';
import { publicUser } from '../security.js';
import { projectFit, eligibility, coverage, complementarity } from '../matching.js';
export function registerAdmin({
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
  app.get('/api/notifications', async (req, res) => res.json(await db.query('SELECT n.*,d.destination FROM notifications n LEFT JOIN notification_destinations d ON d.notification_id=n.id WHERE n.user_id=? ORDER BY n.created_at DESC LIMIT 100', [req.user.id])));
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
}
