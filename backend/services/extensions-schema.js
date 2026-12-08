import { syncProjectValues } from './records.js';
import { checkMeetingConflict } from './scheduling.js';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { now, id, fail, text, integer } from './validation.js';
import { hashPassword, verifyPassword, tokenHash } from '../security.js';
import { DEFAULT_WEIGHTS } from '../matching.js';
const tables = [`team_roles (team_id VARCHAR(64) NOT NULL,user_id VARCHAR(64) NOT NULL,role_name VARCHAR(120) NOT NULL,PRIMARY KEY(team_id,user_id),FOREIGN KEY(team_id) REFERENCES teams(id),FOREIGN KEY(user_id) REFERENCES users(id))`, `milestone_history (id VARCHAR(64) PRIMARY KEY,milestone_id VARCHAR(64) NOT NULL,actor_id VARCHAR(64) NOT NULL,status VARCHAR(30) NOT NULL,note TEXT NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(milestone_id) REFERENCES milestones(id),FOREIGN KEY(actor_id) REFERENCES users(id))`, `account_tokens (id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,kind VARCHAR(30) NOT NULL,expires_at VARCHAR(40) NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id))`, `account_verification (user_id VARCHAR(64) PRIMARY KEY,email_verified INTEGER NOT NULL DEFAULT 0,academic_status VARCHAR(30) NOT NULL DEFAULT 'self_reported',feedback TEXT NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id))`, `mail_outbox (id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,subject VARCHAR(180) NOT NULL,body TEXT NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id))`, `catalogue (id VARCHAR(64) PRIMARY KEY,kind VARCHAR(30) NOT NULL,name VARCHAR(120) NOT NULL,UNIQUE(kind,name))`, `academic_records (id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,course_id VARCHAR(64) NOT NULL,status VARCHAR(30) NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(course_id) REFERENCES catalogue(id),UNIQUE(user_id,course_id))`, `skill_records (id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,skill_id VARCHAR(64) NOT NULL,level INTEGER NOT NULL,evidence TEXT NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(skill_id) REFERENCES catalogue(id),UNIQUE(user_id,skill_id))`, `evidence_files (id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,name VARCHAR(180) NOT NULL,mime VARCHAR(80) NOT NULL,path TEXT NOT NULL,size INTEGER NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id))`, `team_requests (id VARCHAR(64) PRIMARY KEY,team_id VARCHAR(64) NOT NULL,actor_id VARCHAR(64) NOT NULL,target_id VARCHAR(64) NOT NULL,kind VARCHAR(30) NOT NULL,status VARCHAR(30) NOT NULL,reason TEXT NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(team_id) REFERENCES teams(id),FOREIGN KEY(actor_id) REFERENCES users(id))`, `approval_history (id VARCHAR(64) PRIMARY KEY,team_id VARCHAR(64) NOT NULL,actor_id VARCHAR(64) NOT NULL,decision VARCHAR(30) NOT NULL,feedback TEXT NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(team_id) REFERENCES teams(id),FOREIGN KEY(actor_id) REFERENCES users(id))`, `reports (id VARCHAR(64) PRIMARY KEY,actor_id VARCHAR(64) NOT NULL,target_type VARCHAR(30) NOT NULL,target_id VARCHAR(64) NOT NULL,reason TEXT NOT NULL,status VARCHAR(30) NOT NULL,resolution TEXT NOT NULL,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(actor_id) REFERENCES users(id))`, `matching_settings (id VARCHAR(64) PRIMARY KEY,weights TEXT NOT NULL,actor_id VARCHAR(64) NOT NULL,created_at VARCHAR(40) NOT NULL)`];
export async function migrateExtended(db) {
  for (const table of tables) await db.query('CREATE TABLE IF NOT EXISTS ' + table);
  if (!(await db.query('SELECT version FROM schema_migrations WHERE version=2')).length) {
    await db.transaction(async q => {
      for (const u of await q('SELECT id,profile FROM users')) await syncAcademic(q, u.id, JSON.parse(u.profile));
      await q('INSERT INTO schema_migrations(version,applied_at) VALUES(2,?)', [now()]);
    });
  }
}
export async function syncAcademic(q, userId, profile) {
  for (const [kind, values] of [['course', profile.courses || []], ['skill', (profile.skills || []).map(s => s.name)], ['interest', profile.interests || []], ['role', profile.roles || []]]) for (const name of values) {
    if (!(await q('SELECT id FROM catalogue WHERE kind=? AND name=?', [kind, name])).length) await q('INSERT INTO catalogue(id,kind,name) VALUES(?,?,?)', [id(), kind, name]);
  }
  await q('DELETE FROM academic_records WHERE user_id=?', [userId]);
  await q('DELETE FROM skill_records WHERE user_id=?', [userId]);
  for (const name of profile.courses || []) {
    const c = (await q("SELECT id FROM catalogue WHERE kind='course' AND name=?", [name]))[0];
    await q('INSERT INTO academic_records(id,user_id,course_id,status) VALUES(?,?,?,?)', [id(), userId, c.id, 'completed']);
  }
  for (const name of profile.enrolledCourses || []) {
    if ((profile.courses || []).includes(name)) continue;
    let c = (await q("SELECT id FROM catalogue WHERE kind='course' AND name=?", [name]))[0];
    if (!c) {
      c = {
        id: id()
      };
      await q('INSERT INTO catalogue(id,kind,name) VALUES(?,?,?)', [c.id, 'course', name]);
    }
    await q('INSERT INTO academic_records(id,user_id,course_id,status) VALUES(?,?,?,?)', [id(), userId, c.id, 'enrolled']);
  }
  for (const skill of profile.skills || []) {
    const c = (await q("SELECT id FROM catalogue WHERE kind='skill' AND name=?", [skill.name]))[0];
    await q('INSERT INTO skill_records(id,user_id,skill_id,level,evidence) VALUES(?,?,?,?,?)', [id(), userId, c.id, skill.level, skill.evidence || '']);
  }
}
export async function sendMail(db, user, kind) {
  const token = randomBytes(32).toString('hex');
  const tokenId = tokenHash(token);
  const link = `${process.env.APP_ORIGIN || 'http://localhost:5173'}/?action=${kind}&token=${token}`;
  const subject = kind === 'reset' ? `Reset your ${process.env.APP_NAME||'Classora'} password` : `Verify your ${process.env.APP_NAME||'Classora'} email`;
  const body = `${subject}\n\n${link}\n\nThis link expires in one hour. If you did not request it, ignore this email.`;
  await db.query('INSERT INTO account_tokens(id,user_id,kind,expires_at) VALUES(?,?,?,?)', [tokenId, user.id, kind, new Date(Date.now() + 3600000).toISOString()]);
  if (process.env.SMTP_HOST) {
    const {
      default: nodemailer
    } = await import('nodemailer');
    await nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      } : undefined
    }).sendMail({
      from: process.env.MAIL_FROM,
      to: user.email,
      subject,
      text: body
    });
  } else {
    if (process.env.NODE_ENV === 'production') fail(503, 'Email delivery is not configured.');
    await db.query('INSERT INTO mail_outbox(id,user_id,subject,body,created_at) VALUES(?,?,?,?,?)', [id(), user.id, subject, body, now()]);
  }
}
