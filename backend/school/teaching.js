import { id, now, fail, text, integer } from '../services/validation.js';
import { today, date, timestamp, link, score } from './validation.js';
export function registerTeaching({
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
  app.post('/api/school/schedule', staff, async (req, res) => {
    const s = await subject(req.body.subjectId, req.user, true);
    await get('school_classes', s.class_id);
    const day = integer(req.body.weekday, 1, 7, 'Weekday');
    const start = text(req.body.startTime, 'Start time', 5),
      end = text(req.body.endTime, 'End time', 5);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end) || end <= start) fail(400, 'Choose valid start/end times on the same day.');
    const conflicts = await db.query('SELECT t.id FROM school_schedule t JOIN school_subjects s ON s.id=t.subject_id WHERE t.weekday=? AND t.start_time<? AND t.end_time>? AND (s.class_id=? OR s.teacher_id=?)', [day, end, start, s.class_id, s.teacher_id]);
    if (conflicts.length) fail(409, 'The class or teacher already has a lesson at this time.');
    const next = id();
    await db.transaction(async q => {
      await q('INSERT INTO school_schedule(id,subject_id,weekday,start_time,end_time,room,meeting_url) VALUES(?,?,?,?,?,?,?)', [next, s.id, day, start, end, text(req.body.room || '', 'Room', 80, 0), link(req.body.meetingUrl)]);
      await audit(q, req.user.id, 'school.lesson_scheduled', next);
    });
    res.status(201).json({
      id: next
    });
  });
  app.delete('/api/school/schedule/:id', staff, async (req, res) => {
    const slot = await get('school_schedule', req.params.id);
    await subject(slot.subject_id, req.user, true);
    await db.transaction(async q => {
      await q('DELETE FROM school_schedule WHERE id=?', [slot.id]);
      await audit(q, req.user.id, 'school.lesson_removed', slot.id);
    });
    res.json({
      ok: true
    });
  });
  app.put('/api/school/attendance', staff, async (req, res) => {
    const s = await subject(req.body.subjectId, req.user, true);
    const day = date(req.body.date);
    if (day > today()) fail(400, 'Attendance cannot be recorded for a future date.');
    if (!Array.isArray(req.body.records) || !req.body.records.length || req.body.records.length > 200) fail(400, 'Provide 1–200 attendance records.');
    const seen = new Set();
    for (const r of req.body.records) {
      if (!r || !['present', 'absent', 'late', 'excused'].includes(r.status)) fail(400, 'Invalid attendance status.');
      if (seen.has(r.studentId)) fail(400, 'Each student may appear only once.');
      seen.add(r.studentId);
      await student(r.studentId, req.user, s.class_id);
      text(r.note || '', 'Attendance note', 500, 0);
    }
    await db.transaction(async q => {
      for (const r of req.body.records) {
        await q('DELETE FROM school_attendance WHERE subject_id=? AND student_id=? AND lesson_date=?', [s.id, r.studentId, day]);
        await q('INSERT INTO school_attendance(subject_id,student_id,lesson_date,status,note,taken_by,updated_at) VALUES(?,?,?,?,?,?,?)', [s.id, r.studentId, day, r.status, r.note || '', req.user.id, now()]);
      }
      await audit(q, req.user.id, 'school.attendance_recorded', s.id, day);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/school/assignments', staff, async (req, res) => {
    const s = await subject(req.body.subjectId, req.user, true);
    if (!['draft', 'published'].includes(req.body.status)) fail(400, 'Invalid assignment status.');
    const next = id();
    const title = text(req.body.title, 'Title', 160);
    await db.transaction(async q => {
      await q('INSERT INTO school_assignments(id,subject_id,title,instructions,due_at,max_score,status,created_at) VALUES(?,?,?,?,?,?,?,?)', [next, s.id, title, text(req.body.instructions, 'Instructions', 10000), timestamp(req.body.dueAt), integer(req.body.maxScore, 1, 1000, 'Maximum score'), req.body.status, now()]);
      if (req.body.status === 'published') for (const r of await roster(s.class_id)) await recipients(q, r.id, `New assignment: ${title}.`, '/school/assignments');
      await audit(q, req.user.id, 'school.assignment_created', next);
    });
    res.status(201).json({
      id: next
    });
  });
  app.put('/api/school/assignments/:id/status', staff, async (req, res) => {
    const a = await get('school_assignments', req.params.id);
    const s = await subject(a.subject_id, req.user, true);
    if (!['published', 'closed'].includes(req.body.status)) fail(400, 'Choose published or closed.');
    await db.transaction(async q => {
      await q('UPDATE school_assignments SET status=? WHERE id=?', [req.body.status, a.id]);
      if (req.body.status === 'published' && a.status === 'draft') for (const r of await roster(s.class_id)) await recipients(q, r.id, `New assignment: ${a.title}.`, '/school/assignments');
      await audit(q, req.user.id, 'school.assignment_status', a.id, req.body.status);
    });
    res.json({
      ok: true
    });
  });
  app.put('/api/school/assignments/:id/submission', role('student'), async (req, res) => {
    const a = await get('school_assignments', req.params.id);
    const s = await subject(a.subject_id, req.user);
    await student(req.user.id, req.user, s.class_id);
    if (a.status !== 'published') fail(409, 'This assignment is not accepting submissions.');
    const body = text(req.body.body || '', 'Submission', 10000, 0),
      url = link(req.body.link);
    const fileId = req.body.fileId || '';
    if (fileId) {
      const f = await get('school_files', fileId);
      if (f.owner_id !== req.user.id || f.assignment_id !== a.id) fail(403, 'Choose your own file for this assignment.');
    }
    if (!body && !url && !fileId) fail(400, 'Add written work, a link, or an uploaded file.');
    const existing = (await db.query('SELECT * FROM school_submissions WHERE assignment_id=? AND student_id=?', [a.id, req.user.id]))[0];
    if (existing?.graded_at) fail(409, 'Reviewed work is locked. Ask the teacher before resubmitting.');
    await db.transaction(async q => {
      if (existing) await q('UPDATE school_submissions SET body=?,link=?,file_id=?,submitted_at=? WHERE id=?', [body, url, fileId, now(), existing.id]);else await q('INSERT INTO school_submissions(id,assignment_id,student_id,body,link,file_id,submitted_at,score,feedback,graded_at) VALUES(?,?,?,?,?,?,?,?,?,?)', [id(), a.id, req.user.id, body, url, fileId, now(), null, '', '']);
      await audit(q, req.user.id, 'school.assignment_submitted', a.id);
    });
    res.json({
      ok: true
    });
  });
  app.put('/api/school/submissions/:id/review', staff, async (req, res) => {
    const sub = await get('school_submissions', req.params.id);
    const a = await get('school_assignments', sub.assignment_id);
    await subject(a.subject_id, req.user, true);
    const n = score(req.body.score, a.max_score);
    const feedback = text(req.body.feedback || '', 'Feedback', 3000, 0);
    await db.transaction(async q => {
      await q('UPDATE school_submissions SET score=?,feedback=?,graded_at=? WHERE id=?', [n, feedback, now(), sub.id]);
      await recipients(q, sub.student_id, `Your work on “${a.title}” has been reviewed.`, '/school/assignments');
      await audit(q, req.user.id, 'school.submission_reviewed', sub.id);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/school/feedback', staff, async (req, res) => {
    const s = await subject(req.body.subjectId, req.user, true);
    await student(req.body.studentId, req.user, s.class_id);
    if (!['achievement', 'improvement', 'general'].includes(req.body.category)) fail(400, 'Invalid feedback category.');
    const next = id();
    await db.transaction(async q => {
      await q('INSERT INTO school_feedback(id,subject_id,student_id,author_id,category,body,created_at) VALUES(?,?,?,?,?,?,?)', [next, s.id, req.body.studentId, req.user.id, req.body.category, text(req.body.body, 'Feedback', 5000), now()]);
      await recipients(q, req.body.studentId, `New ${s.name} feedback from ${req.user.name}.`, '/school/feedback');
      await audit(q, req.user.id, 'school.student_feedback', next);
    });
    res.status(201).json({
      id: next
    });
  });
}
