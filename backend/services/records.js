import { id, now } from './validation.js';
export async function migrateRecords(db) {
  for (const table of [`notification_destinations (notification_id VARCHAR(64) PRIMARY KEY,destination VARCHAR(160) NOT NULL,FOREIGN KEY(notification_id) REFERENCES notifications(id))`, `profile_values (user_id VARCHAR(64) NOT NULL,kind VARCHAR(30) NOT NULL,value VARCHAR(160) NOT NULL,PRIMARY KEY(user_id,kind,value),FOREIGN KEY(user_id) REFERENCES users(id))`, `project_values (project_id VARCHAR(64) NOT NULL,kind VARCHAR(30) NOT NULL,value VARCHAR(160) NOT NULL,level INTEGER NOT NULL,ordinal INTEGER NOT NULL,PRIMARY KEY(project_id,kind,value),FOREIGN KEY(project_id) REFERENCES projects(id))`, `recommendation_evaluations (id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,project_id VARCHAR(64) NOT NULL,version VARCHAR(64) NOT NULL,result TEXT NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(project_id) REFERENCES projects(id))`]) await db.query('CREATE TABLE IF NOT EXISTS ' + table);
  if (!(await db.query('SELECT version FROM schema_migrations WHERE version=3')).length) {
    await db.transaction(async q => {
      for (const u of await q('SELECT id,profile FROM users')) await syncProfileValues(q, u.id, JSON.parse(u.profile));
      for (const p of await q('SELECT id,requirements FROM projects')) await syncProjectValues(q, p.id, JSON.parse(p.requirements));
      await q('INSERT INTO schema_migrations(version,applied_at) VALUES(3,?)', [now()]);
    });
  }
}
export async function syncProfileValues(q, userId, p) {
  await q('DELETE FROM profile_values WHERE user_id=?', [userId]);
  for (const kind of ['interests', 'roles', 'availability', 'expertise']) for (const value of [...new Set(p[kind] || [])]) await q('INSERT INTO profile_values(user_id,kind,value) VALUES(?,?,?)', [userId, kind, value]);
}
export async function syncProjectValues(q, projectId, r) {
  await q('DELETE FROM project_values WHERE project_id=?', [projectId]);
  for (const kind of ['skills', 'optionalSkills', 'courses', 'roles', 'availability', 'milestones']) for (const [ordinal, item] of (r[kind] || []).entries()) {
    const value = typeof item === 'string' ? item : item.name;
    if (!(await q('SELECT value FROM project_values WHERE project_id=? AND kind=? AND value=?', [projectId, kind, value])).length) await q('INSERT INTO project_values(project_id,kind,value,level,ordinal) VALUES(?,?,?,?,?)', [projectId, kind, value, typeof item === 'string' ? 0 : item.level, ordinal]);
  }
}
export async function hydrateProfile(q, user) {
  const p = typeof user.profile === 'string' ? JSON.parse(user.profile) : user.profile;
  const skills = await q('SELECT c.name,s.level,s.evidence FROM skill_records s JOIN catalogue c ON c.id=s.skill_id WHERE s.user_id=?', [user.id]);
  const courses = await q('SELECT c.name,r.status FROM academic_records r JOIN catalogue c ON c.id=r.course_id WHERE r.user_id=?', [user.id]);
  const values = await q('SELECT kind,value FROM profile_values WHERE user_id=?', [user.id]);
  return {
    ...p,
    skills,
    courses: courses.filter(c => c.status === 'completed').map(c => c.name),
    enrolledCourses: courses.filter(c => c.status === 'enrolled').map(c => c.name),
    ...Object.fromEntries(['interests', 'roles', 'availability', 'expertise'].map(k => [k, values.filter(v => v.kind === k).map(v => v.value)]))
  };
}
export async function hydrateProject(q, p) {
  const r = typeof p.requirements === 'string' ? JSON.parse(p.requirements) : p.requirements;
  const rows = await q('SELECT * FROM project_values WHERE project_id=? ORDER BY ordinal', [p.id]);
  return {
    ...r,
    ...Object.fromEntries(['skills', 'optionalSkills', 'courses', 'roles', 'availability', 'milestones'].map(k => [k, rows.filter(v => v.kind === k).map(v => ['skills', 'optionalSkills'].includes(k) ? {
      name: v.value,
      level: v.level
    } : v.value)]))
  };
}
