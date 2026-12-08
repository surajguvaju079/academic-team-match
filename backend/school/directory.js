import { id, now, fail, text } from '../services/validation.js';
import { hashPassword } from '../security.js';
export function registerDirectory({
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
  app.post('/api/school/users', role('admin'), async (req, res) => {
    const name = text(req.body.name, 'Name', 120);
    const email = text(req.body.email, 'Email', 190).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.');
    if (!['admin', 'teacher', 'student', 'guardian'].includes(req.body.role)) fail(400, 'Select a valid school role.');
    if ((await db.query('SELECT id FROM users WHERE email=?', [email])).length) fail(409, 'This email is already registered.');
    const userId = id();
    const profile = JSON.stringify({
      headline: '',
      bio: '',
      skills: [],
      courses: [],
      interests: [],
      roles: [],
      availability: [],
      expertise: [],
      goals: ''
    });
    await db.transaction(async q => {
      await q('INSERT INTO users(id,name,email,password,role,status,profile,created_at) VALUES(?,?,?,?,?,?,?,?)', [userId, name, email, hashPassword(text(req.body.password, 'Password', 128, 10)), req.body.role, 'active', profile, now()]);
      await audit(q, req.user.id, 'school.user_created', userId, req.body.role);
    });
    res.status(201).json({
      id: userId
    });
  });
  app.put('/api/school/users/:id/status', role('admin'), async (req, res) => {
    if (req.user.id === req.params.id) fail(400, 'You cannot suspend your own administrator account.');
    await get('users', req.params.id);
    if (!['active', 'suspended'].includes(req.body.status)) fail(400, 'Invalid status.');
    await db.transaction(async q => {
      await q('UPDATE users SET status=? WHERE id=?', [req.body.status, req.params.id]);
      await q('DELETE FROM sessions WHERE user_id=?', [req.params.id]);
      await audit(q, req.user.id, 'school.user_status', req.params.id, req.body.status);
    });
    res.json({
      ok: true
    });
  });
  app.post('/api/school/classes', role('admin'), async (req, res) => {
    const name = text(req.body.name, 'Class name', 100),
      section = text(req.body.section, 'Section', 30),
      year = text(req.body.academicYear, 'Academic year', 40);
    if ((await db.query('SELECT id FROM school_classes WHERE name=? AND section=? AND academic_year=?', [name, section, year])).length) fail(409, 'This class already exists.');
    const next = id();
    await db.transaction(async q => {
      await q('INSERT INTO school_classes(id,name,section,academic_year,room) VALUES(?,?,?,?,?)', [next, name, section, year, text(req.body.room || '', 'Room', 80, 0)]);
      await audit(q, req.user.id, 'school.class_created', next);
    });
    res.status(201).json({
      id: next
    });
  });
  app.post('/api/school/subjects', role('admin'), async (req, res) => {
    await get('school_classes', req.body.classId);
    const teacher = await get('users', req.body.teacherId);
    if (teacher.role !== 'teacher' || teacher.status !== 'active') fail(400, 'Choose an active teacher.');
    const code = text(req.body.code, 'Subject code', 40);
    if ((await db.query('SELECT id FROM school_subjects WHERE class_id=? AND code=?', [req.body.classId, code])).length) fail(409, 'This subject code already exists in the class.');
    const next = id();
    await db.transaction(async q => {
      await q('INSERT INTO school_subjects(id,class_id,teacher_id,name,code) VALUES(?,?,?,?,?)', [next, req.body.classId, teacher.id, text(req.body.name, 'Subject name', 120), code]);
      await audit(q, req.user.id, 'school.subject_created', next);
    });
    res.status(201).json({
      id: next
    });
  });
  app.post('/api/school/enrolments', role('admin'), async (req, res) => {
    await get('school_classes', req.body.classId);
    await student(req.body.studentId, req.user);
    const roll = text(req.body.rollNumber, 'Roll number', 30);
    if ((await db.query('SELECT student_id FROM school_enrolments WHERE class_id=? AND (student_id=? OR roll_number=?)', [req.body.classId, req.body.studentId, roll])).length) fail(409, 'The student or roll number is already enrolled in this class.');
    await db.transaction(async q => {
      await q('INSERT INTO school_enrolments(class_id,student_id,roll_number) VALUES(?,?,?)', [req.body.classId, req.body.studentId, roll]);
      await audit(q, req.user.id, 'school.student_enrolled', req.body.studentId, req.body.classId);
    });
    res.status(201).json({
      ok: true
    });
  });
  app.post('/api/school/guardian-links', role('admin'), async (req, res) => {
    const g = await get('users', req.body.guardianId);
    if (g.role !== 'guardian') fail(400, 'Choose a guardian account.');
    await student(req.body.studentId, req.user);
    if ((await db.query('SELECT guardian_id FROM school_guardians WHERE guardian_id=? AND student_id=?', [g.id, req.body.studentId])).length) fail(409, 'This guardian is already linked to the student.');
    await db.transaction(async q => {
      await q('INSERT INTO school_guardians(guardian_id,student_id,relationship) VALUES(?,?,?)', [g.id, req.body.studentId, text(req.body.relationship, 'Relationship', 50)]);
      await audit(q, req.user.id, 'school.guardian_linked', g.id, req.body.studentId);
    });
    res.status(201).json({
      ok: true
    });
  });
  app.delete('/api/school/guardian-links', role('admin'), async (req, res) => {
    await db.transaction(async q => {
      await q('DELETE FROM school_guardians WHERE guardian_id=? AND student_id=?', [req.body.guardianId, req.body.studentId]);
      await audit(q, req.user.id, 'school.guardian_unlinked', req.body.guardianId, req.body.studentId);
    });
    res.json({
      ok: true
    });
  });
}
