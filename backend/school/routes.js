import { registerFiles } from './files.js';
import { registerAssessments } from './assessments.js';
import { registerTeaching } from './teaching.js';
import { registerDirectory } from './directory.js';
import { fail, text } from '../services/validation.js';
import { schoolTimezone, today } from './validation.js';
export function registerSchool({
  app,
  db,
  get: readRecord,
  role,
  audit,
  notify
}) {
  const get = (table, key) => readRecord(table, text(key, 'Record ID', 64));
  const staff = role('admin', 'teacher');
  const subject = async (subjectId, user, write = false) => {
    const s = await get('school_subjects', subjectId);
    if (user.role === 'admin') return s;
    if (user.role === 'teacher') {
      if (s.teacher_id !== user.id) fail(403, 'This subject is assigned to another teacher.');
      return s;
    }
    if (write) fail(403, 'Only the assigned teacher can change class records.');
    const ids = await studentIds(user);
    if (!(await db.query(`SELECT student_id FROM school_enrolments WHERE class_id=? AND student_id IN (${ids.map(() => '?').join(',') || "''"})`, [s.class_id, ...ids])).length) fail(403, 'You cannot access this class.');
    return s;
  };
  const studentIds = async user => user.role === 'student' ? [user.id] : user.role === 'guardian' ? (await db.query('SELECT student_id FROM school_guardians WHERE guardian_id=?', [user.id])).map(r => r.student_id) : [];
  const student = async (studentId, user, classId) => {
    const u = await get('users', studentId);
    if (u.role !== 'student') fail(400, 'Select a student account.');
    if (classId && !(await db.query('SELECT student_id FROM school_enrolments WHERE class_id=? AND student_id=?', [classId, studentId])).length) fail(400, 'The student is not enrolled in this class.');
    if (user.role === 'admin') return u;
    if (user.role === 'teacher') {
      if (!(await db.query('SELECT e.student_id FROM school_enrolments e JOIN school_subjects s ON s.class_id=e.class_id WHERE e.student_id=? AND s.teacher_id=?' + (classId ? ' AND e.class_id=?' : ''), [studentId, user.id, ...(classId ? [classId] : [])])).length) fail(403, 'This student is outside your assigned classes.');
      return u;
    }
    if (!(await studentIds(user)).includes(studentId)) fail(403, 'You can only view your own or your linked child’s records.');
    return u;
  };
  const roster = classId => db.query('SELECT u.id,u.name,e.roll_number FROM school_enrolments e JOIN users u ON u.id=e.student_id WHERE e.class_id=? ORDER BY e.roll_number,u.name', [classId]);
  const recipients = async (q, studentId, body, destination) => {
    await notify(q, studentId, body, destination);
    for (const g of await q('SELECT guardian_id FROM school_guardians WHERE student_id=?', [studentId])) await notify(q, g.guardian_id, body, destination);
  };
  app.get('/api/school/state', async (req, res) => {
    const user = req.user;
    let classes = await db.query('SELECT * FROM school_classes ORDER BY name,section');
    let subjects = await db.query('SELECT s.*,u.name AS teacher_name FROM school_subjects s JOIN users u ON u.id=s.teacher_id ORDER BY s.name');
    const children = user.role === 'guardian' ? await db.query('SELECT u.id,u.name,g.relationship FROM school_guardians g JOIN users u ON u.id=g.student_id WHERE g.guardian_id=? ORDER BY u.name', [user.id]) : [];
    const selected = user.role === 'student' ? user.id : user.role === 'guardian' ? req.query.studentId || children[0]?.id || '' : '';
    if (user.role === 'guardian' && selected && !children.some(c => c.id === selected)) fail(403, 'This student is not linked to your guardian account.');
    if (user.role === 'teacher') subjects = subjects.filter(s => s.teacher_id === user.id);
    if (!['admin', 'teacher'].includes(user.role)) {
      const enrol = selected ? await db.query('SELECT class_id FROM school_enrolments WHERE student_id=?', [selected]) : [];
      classes = classes.filter(c => enrol.some(e => e.class_id === c.id));
      subjects = subjects.filter(s => classes.some(c => c.id === s.class_id));
    } else if (user.role === 'teacher') classes = classes.filter(c => subjects.some(s => s.class_id === c.id));
    const subjectIds = subjects.map(s => s.id);
    const classIds = classes.map(c => c.id);
    const hasSubject = s => subjectIds.includes(s.subject_id);
    let users = [],
      enrolments = [],
      guardianLinks = [];
    if (user.role === 'admin') {
      users = await db.query('SELECT id,name,email,role,status FROM users ORDER BY role,name');
      enrolments = await db.query('SELECT * FROM school_enrolments');
      guardianLinks = await db.query('SELECT g.*,u.name AS guardian_name,s.name AS student_name FROM school_guardians g JOIN users u ON u.id=g.guardian_id JOIN users s ON s.id=g.student_id');
    }
    let students = [];
    for (const c of classes) {
      const rows = await roster(c.id);
      students.push(...rows.filter(r => ['admin', 'teacher'].includes(user.role) || r.id === selected).map(r => ({
        ...r,
        class_id: c.id
      })));
    }
    const schedule = (await db.query('SELECT t.*,s.name AS subject_name,s.class_id,u.name AS teacher_name FROM school_schedule t JOIN school_subjects s ON s.id=t.subject_id JOIN users u ON u.id=s.teacher_id ORDER BY t.weekday,t.start_time')).filter(hasSubject);
    const assignments = (await db.query('SELECT a.*,s.name AS subject_name,s.class_id FROM school_assignments a JOIN school_subjects s ON s.id=a.subject_id ORDER BY a.due_at')).filter(a => hasSubject(a) && (['admin', 'teacher'].includes(user.role) || ['published', 'closed'].includes(a.status)));
    const assignmentIds = assignments.map(a => a.id);
    const submissions = (await db.query('SELECT t.*,u.name AS student_name FROM school_submissions t JOIN users u ON u.id=t.student_id')).filter(t => assignmentIds.includes(t.assignment_id) && (['admin', 'teacher'].includes(user.role) || t.student_id === selected));
    const files = (await db.query('SELECT f.id,f.assignment_id,f.owner_id,f.name,f.mime,f.size,u.role AS owner_role FROM school_files f JOIN users u ON u.id=f.owner_id')).filter(f => assignmentIds.includes(f.assignment_id) && ((f.owner_id === selected && (user.role==='student'||submissions.some(s=>s.file_id===f.id))) || ['admin', 'teacher'].includes(user.role) || f.owner_role === 'admin' || subjects.some(s => s.teacher_id === f.owner_id && assignments.some(a => a.id === f.assignment_id && a.subject_id === s.id))));
    const attendance = (await db.query('SELECT a.*,u.name AS student_name FROM school_attendance a JOIN users u ON u.id=a.student_id ORDER BY lesson_date DESC')).filter(a => hasSubject(a) && (['admin', 'teacher'].includes(user.role) || a.student_id === selected));
    const feedback = (await db.query('SELECT f.*,u.name AS student_name,t.name AS author_name,s.name AS subject_name FROM school_feedback f JOIN users u ON u.id=f.student_id JOIN users t ON t.id=f.author_id JOIN school_subjects s ON s.id=f.subject_id ORDER BY f.created_at DESC')).filter(f => hasSubject(f) && (['admin', 'teacher'].includes(user.role) || f.student_id === selected));
    const exams = (await db.query('SELECT * FROM school_exams ORDER BY created_at DESC')).filter(e => classIds.includes(e.class_id) && (['admin', 'teacher'].includes(user.role) || e.status === 'published'));
    const marks = (await db.query('SELECT * FROM school_marks')).filter(m => hasSubject(m) && exams.some(e => e.id === m.exam_id) && (['admin', 'teacher'].includes(user.role) || m.student_id === selected));
    const notifications = await db.query("SELECT n.*,d.destination FROM notifications n LEFT JOIN notification_destinations d ON d.notification_id=n.id WHERE n.user_id=? AND (d.destination LIKE '/school/%') ORDER BY n.created_at DESC LIMIT 50", [user.id]);
    res.json({
      classes,
      subjects,
      students,
      children,
      selectedStudentId: selected,
      users,
      enrolments,
      guardianLinks,
      schedule,
      assignments,
      submissions,
      files,
      attendance,
      feedback,
      exams,
      marks,
      notifications,
      today: today(),
      timezone: schoolTimezone
    });
  });
  registerDirectory({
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
  });
  registerTeaching({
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
  });
  registerAssessments({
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
  });
  registerFiles({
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
  });
  app.get('/api/school/audit', role('admin'), async (req, res) => res.json(await db.query("SELECT a.*,u.name AS actor_name FROM audit a JOIN users u ON u.id=a.actor_id WHERE a.action LIKE 'school.%' ORDER BY a.created_at DESC LIMIT 100")));
}
