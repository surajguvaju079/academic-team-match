import { mkdirSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { id, now, fail, text } from '../services/validation.js';
export function registerFiles({
  app,
  db,
  get,
  role,
  audit,
  notify,
  staff,
  subject,
  studentIds,
  student,
  roster,
  recipients
}) {
  app.post('/api/school/files', async (req, res) => {
    if (!['admin', 'teacher', 'student'].includes(req.user.role)) fail(403, 'Guardians have read-only access.');
    const a = await get('school_assignments', req.body.assignmentId);
    await subject(a.subject_id, req.user, req.user.role !== 'student');
    if (req.user.role === 'student' && a.status !== 'published') fail(409, 'This assignment is not accepting uploads.');
    const mime = req.body.mime;
    const valid = {
      'application/pdf': b => b.subarray(0, 5).toString() === '%PDF-',
      'image/png': b => b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
      'image/jpeg': b => b[0] === 255 && b[1] === 216 && b[2] === 255
    };
    if (!valid[mime] || typeof req.body.content !== 'string') fail(400, 'Upload a PDF, PNG, or JPEG file.');
    const bytes = Buffer.from(req.body.content, 'base64');
    if (!bytes.length || bytes.length > 10 * 1024 * 1024 || !valid[mime](bytes)) fail(400, 'Invalid file or size above 10 MB.');
    const name = text(req.body.name, 'Filename', 180);
    const next = id(),
      directory = resolve(process.env.UPLOAD_DIR || 'data/school-files');
    mkdirSync(directory, {
      recursive: true
    });
    const path = resolve(directory, next);
    writeFileSync(path, bytes, {
      mode: 0o600
    });
    try {
      await db.query('INSERT INTO school_files(id,assignment_id,owner_id,name,mime,path,size,created_at) VALUES(?,?,?,?,?,?,?,?)', [next, a.id, req.user.id, name, mime, path, bytes.length, now()]);
    } catch (e) {
      unlinkSync(path);
      throw e;
    }
    res.status(201).json({
      id: next,
      name
    });
  });
  app.get('/api/school/files/:id', async (req, res) => {
    const f = await get('school_files', req.params.id);
    const a = await get('school_assignments', f.assignment_id);
    const s = await subject(a.subject_id, req.user);
    if (!['admin', 'teacher'].includes(req.user.role)) {
      const ids = await studentIds(req.user);
      const teacherAttachment = f.owner_id === s.teacher_id || (await get('users', f.owner_id)).role === 'admin';
      const submitted = (await db.query('SELECT id FROM school_submissions WHERE assignment_id=? AND student_id=? AND file_id=?', [a.id, f.owner_id, f.id])).length;
      if (a.status === 'draft' || !teacherAttachment && f.owner_id !== req.user.id && !(ids.includes(f.owner_id) && submitted)) fail(403, 'This file is private.');
    }
    res.set({
      'Content-Type': f.mime,
      'Content-Disposition': `attachment; filename="assignment.${f.mime === 'application/pdf' ? 'pdf' : f.mime === 'image/png' ? 'png' : 'jpg'}"`
    });
    res.send(readFileSync(f.path));
  });
}
