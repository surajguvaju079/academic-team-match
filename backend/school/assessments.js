import { id, now, fail, text, integer } from '../services/validation.js';
import { score, grade } from './validation.js';
export function registerAssessments({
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
  app.post('/api/school/exams', role('admin'), async (req, res) => {
    await get('school_classes', req.body.classId);
    const max = integer(req.body.maxScore, 1, 1000, 'Maximum marks');
    const pass = integer(req.body.passScore, 0, max, 'Pass marks');
    const next = id();
    await db.transaction(async q => {
      await q('INSERT INTO school_exams(id,class_id,title,max_score,pass_score,status,created_at,published_at) VALUES(?,?,?,?,?,?,?,?)', [next, req.body.classId, text(req.body.title, 'Assessment name', 160), max, pass, 'draft', now(), '']);
      await audit(q, req.user.id, 'school.exam_created', next);
    });
    res.status(201).json({
      id: next
    });
  });
  app.put('/api/school/marks', staff, async (req, res) => {
    const e = await get('school_exams', req.body.examId);
    const s = await subject(req.body.subjectId, req.user, true);
    if (e.class_id !== s.class_id) fail(400, 'Assessment and subject must belong to the same class.');
    if (e.status !== 'draft') fail(409, 'Published marks are locked. An administrator must reopen the assessment.');
    if (!Array.isArray(req.body.records) || !req.body.records.length || req.body.records.length > 200) fail(400, 'Provide 1–200 marks records.');
    const seen = new Set();
    for (const r of req.body.records) {
      if (!r || !['graded', 'absent'].includes(r.status) || seen.has(r.studentId)) fail(400, 'Invalid or duplicate marks record.');
      seen.add(r.studentId);
      await student(r.studentId, req.user, s.class_id);
      if (r.status === 'graded') score(r.score, e.max_score);
      text(r.remark || '', 'Remark', 1000, 0);
    }
    await db.transaction(async q => {
      for (const r of req.body.records) {
        await q('DELETE FROM school_marks WHERE exam_id=? AND subject_id=? AND student_id=?', [e.id, s.id, r.studentId]);
        await q('INSERT INTO school_marks(exam_id,subject_id,student_id,score,status,remark,entered_by,updated_at) VALUES(?,?,?,?,?,?,?,?)', [e.id, s.id, r.studentId, r.status === 'absent' ? null : r.score, r.status, r.remark || '', req.user.id, now()]);
      }
      await audit(q, req.user.id, 'school.marks_entered', e.id, s.id);
    });
    res.json({
      ok: true
    });
  });
  app.put('/api/school/exams/:id/status', role('admin'), async (req, res) => {
    const e = await get('school_exams', req.params.id);
    if (!['draft', 'published'].includes(req.body.status)) fail(400, 'Choose draft or published.');
    if (e.status === req.body.status) fail(409, 'The assessment already has this status.');
    if (req.body.status === 'published') {
      const subjects = await db.query('SELECT id FROM school_subjects WHERE class_id=?', [e.class_id]);
      const students = await roster(e.class_id);
      if (!subjects.length || !students.length) fail(400, 'The class needs subjects and enrolled students before publishing.');
      const marks = await db.query('SELECT subject_id,student_id FROM school_marks WHERE exam_id=?', [e.id]);
      if (students.some(st => subjects.some(s => !marks.some(m => m.subject_id === s.id && m.student_id === st.id)))) fail(409, 'Enter a mark or explicitly record absence for every student and subject before publishing.');
    }
    await db.transaction(async q => {
      await q('UPDATE school_exams SET status=?,published_at=? WHERE id=?', [req.body.status, req.body.status === 'published' ? now() : '', e.id]);
      await audit(q, req.user.id, 'school.exam_' + req.body.status, e.id);
      if (req.body.status === 'published') for (const r of await roster(e.class_id)) await recipients(q, r.id, `${e.title} results are now available.`, '/school/results');
    });
    res.json({
      ok: true
    });
  });
  app.get('/api/school/reports/:examId/:studentId', async (req, res) => {
    const e = await get('school_exams', req.params.examId);
    const st = await student(req.params.studentId, req.user, e.class_id);
    if (!['admin', 'teacher'].includes(req.user.role) && e.status !== 'published') fail(403, 'Results are not published yet.');
    const c = await get('school_classes', e.class_id);
    const rows = await db.query('SELECT s.id,s.name,s.code,m.score,m.status,m.remark FROM school_subjects s LEFT JOIN school_marks m ON m.subject_id=s.id AND m.exam_id=? AND m.student_id=? WHERE s.class_id=? ORDER BY s.name', [e.id, st.id, c.id]);
    const complete = rows.length > 0 && rows.every(r => r.status);
    const total = rows.reduce((sum, r) => sum + (r.score || 0), 0),
      maximum = rows.length * e.max_score;
    const percent = maximum ? Math.round(total / maximum * 10000) / 100 : 0;
    const passed = complete && rows.every(r => r.status === 'graded' && r.score >= e.pass_score);
    res.json({
      exam: e,
      class: c,
      student: {
        id: st.id,
        name: st.name,
        rollNumber: (await db.query('SELECT roll_number FROM school_enrolments WHERE class_id=? AND student_id=?', [c.id, st.id]))[0]?.roll_number
      },
      subjects: rows.map(r => ({
        ...r,
        grade: r.status === 'graded' ? grade(r.score / e.max_score * 100) : r.status === 'absent' ? 'Absent' : 'Pending'
      })),
      total,
      maximum,
      percent,
      grade: complete ? grade(percent) : 'Pending',
      result: complete ? passed ? 'Pass' : 'Needs improvement' : 'Incomplete',
      complete
    });
  });
}
