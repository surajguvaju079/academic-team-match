import {pageResult} from '../services/pagination.js';
import { syncProjectValues, hydrateProject } from '../services/records.js';
import { now, id, fail, text, list, integer, validateProfile, validateRequirements } from '../services/validation.js';
import { publicUser } from '../security.js';
import { projectFit, eligibility, coverage, complementarity } from '../matching.js';
export function registerProjects({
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
  app.get('/api/projects', async (req, res) => {
    const rows = await db.query('SELECT p.*,u.name AS teacher_name FROM projects p JOIN users u ON u.id=p.teacher_id ORDER BY p.created_at,p.id');
    for (const p of rows) p.requirements = JSON.stringify(await hydrateProject(db.query, p));
    const settings = (await db.query('SELECT * FROM matching_settings ORDER BY created_at DESC LIMIT 1'))[0];
    const page = Math.max(1, Number(req.query.page) || 1),
      limit = Math.min(100, Math.max(1, Number(req.query.limit) || 100));
    res.set({'X-Page':String(page),'X-Limit':String(limit),'X-Total-Count':String(rows.length)});
    res.json(rows.filter(p => req.user.role === 'admin' || p.teacher_id === req.user.id || !['draft', 'archived'].includes(p.status)).filter(p => (!req.query.q || `${p.title} ${p.description}`.toLowerCase().includes(String(req.query.q).toLowerCase())) && (!req.query.category || p.category === req.query.category)).slice((page - 1) * limit, page * limit).map(p => {
      p.requirements = JSON.parse(p.requirements);
      return {
        ...p,
        fit: {
          ...projectFit(req.user.profile, p, req.user.status, settings ? JSON.parse(settings.weights) : undefined),
          configurationVersion: settings?.id || 'default'
        }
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
      await syncProjectValues(q, p.id, r);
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
      await syncProjectValues(q, p.id, r);
      await audit(q, req.user.id, 'project.updated', p.id);
    });
    res.json({
      ok: true
    });
  });
}
