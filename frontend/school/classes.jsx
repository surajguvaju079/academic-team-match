import { useState, useEffect } from 'react';
import { BookOpen, Users, Plus, GraduationCap, ShieldCheck, Search } from 'lucide-react';
import { api } from '../components/ui.jsx';
import { Heading, Badge, Empty, Button, classNameFor, initials } from './ui.jsx';
export function Classes({
  user,
  data,
  form
}) {
  return <><Heading eyebrow="A HOME FOR EVERY LEARNER" title={user.role === 'student' ? 'Your learning space.' : user.role === 'guardian' ? 'Connected to the classroom.' : 'A clear view of your classes.'} description="Classes, subjects, and the people who make learning happen." action={user.role === 'admin' && <Button variant="primary" onClick={() => form('Create a class', [{
      name: 'name',
      label: 'Class name',
      placeholder: 'Grade 10'
    }, {
      name: 'section',
      label: 'Section',
      placeholder: 'A'
    }, {
      name: 'academicYear',
      label: 'Academic year',
      defaultValue: '2026–2027'
    }, {
      name: 'room',
      label: 'Default room',
      required: false
    }], '/classes')}><Plus size={17} />New class</Button>} /><div className="s-class-grid">{data.classes.map((c, i) => {
        const subjects = data.subjects.filter(s => s.class_id === c.id),
          students = data.students.filter(s => s.class_id === c.id);
        return <section className="s-panel s-class-card" key={c.id}><div className={`s-class-banner tone-${i % 4}`}><BookOpen size={33} /><Badge>{c.academic_year}</Badge></div><div className="s-class-body"><h2>{c.name} <span>Section {c.section}</span></h2><p>{c.room || 'Room to be confirmed'}</p><div className="s-class-meta"><span><Users size={16} />{students.length} {['student', 'guardian'].includes(user.role) ? 'visible enrolment' : 'students'}</span><span><BookOpen size={16} />{subjects.length} subjects</span></div><div className="s-subject-list">{subjects.map(s => <div key={s.id}><span className="s-icon lavender"><GraduationCap size={17} /></span><div><strong>{s.name}</strong><small>{s.code} · {s.teacher_name}</small></div></div>)}</div><div className="s-roster"><h3>{['student', 'guardian'].includes(user.role) ? 'Student enrolment' : 'Class roster'}</h3>{students.map(s => <div key={s.id}><span className={`s-avatar tone-${i % 4}`}>{initials(s.name)}</span><strong>{s.name}</strong><small>Roll {s.roll_number}</small></div>)}{!students.length && <p className="s-muted">No students enrolled yet.</p>}</div></div></section>;
      })}</div>{!data.classes.length && <Empty title="Your classroom is waiting">An administrator can create a class, assign subjects, and enrol students.</Empty>}</>;
}
export function Management({
  user,
  data,
  form,
  mutate
}) {
  const [tab, setTab] = useState('accounts'),
    [query, setQuery] = useState(''),
    [audit, setAudit] = useState([]);
  useEffect(() => {
    if (tab === 'history') api('/school/audit').then(setAudit).catch(() => {});
  }, [tab]);
  const people = role => data.users.filter(u => u.role === role && u.status === 'active').map(u => ({
    id: u.id,
    label: `${u.name} · ${u.email}`
  }));
  const classOptions = data.classes.map(c => ({
    id: c.id,
    label: classNameFor(data, c.id)
  }));
  const actions = {
    accounts: () => form('Create a school account', [{
      name: 'name',
      label: 'Full name'
    }, {
      name: 'email',
      label: 'Email address',
      type: 'email'
    }, {
      name: 'role',
      label: 'School role',
      options: ['teacher', 'student', 'guardian', 'admin']
    }, {
      name: 'password',
      label: 'Initial password',
      type: 'password',
      hint: 'At least 10 characters. Share it privately and ask the user to change it.'
    }], '/users'),
    subjects: () => form('Assign a subject', [{
      name: 'classId',
      label: 'Class',
      options: classOptions
    }, {
      name: 'teacherId',
      label: 'Assigned teacher',
      options: people('teacher')
    }, {
      name: 'name',
      label: 'Subject name'
    }, {
      name: 'code',
      label: 'Subject code'
    }], '/subjects'),
    enrolments: () => form('Enrol a student', [{
      name: 'classId',
      label: 'Class',
      options: classOptions
    }, {
      name: 'studentId',
      label: 'Student',
      options: people('student')
    }, {
      name: 'rollNumber',
      label: 'Roll number'
    }], '/enrolments'),
    guardians: () => form('Connect a guardian', [{
      name: 'guardianId',
      label: 'Guardian',
      options: people('guardian')
    }, {
      name: 'studentId',
      label: 'Student',
      options: people('student')
    }, {
      name: 'relationship',
      label: 'Relationship',
      defaultValue: 'Parent'
    }], '/guardian-links')
  };
  return <><Heading eyebrow="THE RIGHT PEOPLE. THE RIGHT ACCESS." title="Keep your school connected." description="Manage accounts, subject teaching, student enrolment, and guardian relationships." action={actions[tab] && <Button variant="primary" onClick={actions[tab]}><Plus size={17} />{{
        accounts: 'Create account',
        subjects: 'Assign subject',
        enrolments: 'Enrol student',
        guardians: 'Link guardian'
      }[tab]}</Button>} /><div className="s-tabs">{['accounts', 'subjects', 'enrolments', 'guardians', 'history'].map(t => <button className={tab === t ? 'selected' : ''} key={t} onClick={() => setTab(t)}>{{
          accounts: 'Accounts',
          subjects: 'Subjects & teachers',
          enrolments: 'Enrolments',
          guardians: 'Guardian links',
          history: 'Audit history'
        }[t]}</button>)}</div><div className="s-panel">{tab === 'accounts' && <><div className="s-search"><Search size={17} /><input aria-label="Search accounts" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name, email, or role…" /></div><div className="s-table-wrap"><table><thead><tr><th>Person</th><th>School role</th><th>Account status</th><th>Access</th></tr></thead><tbody>{data.users.filter(u => `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(query.toLowerCase())).map((u, i) => <tr key={u.id}><td><div className="s-person"><span className={`s-avatar tone-${i % 4}`}>{initials(u.name)}</span><div><strong>{u.name}</strong><small>{u.email}</small></div></div></td><td><Badge tone="purple">{u.role}</Badge></td><td><Badge tone={u.status === 'active' ? 'green' : 'rose'}>{u.status}</Badge></td><td>{u.id === user.id ? <small>Your account</small> : <Button onClick={() => form(`${u.status === 'active' ? 'Suspend' : 'Restore'} ${u.name}?`, [], `/users/${u.id}/status`, {
                    status: u.status === 'active' ? 'suspended' : 'active'
                  }, 'PUT', `This will ${u.status === 'active' ? 'revoke their sessions and block sign-in' : 'restore sign-in access'}.`)}>{u.status === 'active' ? 'Suspend' : 'Restore'}</Button>}</td></tr>)}</tbody></table></div></>}{tab === 'subjects' && <div className="s-table-wrap"><table><thead><tr><th>Subject</th><th>Code</th><th>Class</th><th>Assigned teacher</th></tr></thead><tbody>{data.subjects.map(s => <tr key={s.id}><td><strong>{s.name}</strong></td><td>{s.code}</td><td>{classNameFor(data, s.class_id)}</td><td>{s.teacher_name}</td></tr>)}</tbody></table></div>}{tab === 'enrolments' && <div className="s-table-wrap"><table><thead><tr><th>Student</th><th>Roll number</th><th>Class</th><th>Academic year</th></tr></thead><tbody>{data.students.map(s => <tr key={`${s.id}-${s.class_id}`}><td>{s.name}</td><td>{s.roll_number}</td><td>{classNameFor(data, s.class_id)}</td><td>{data.classes.find(c => c.id === s.class_id)?.academic_year}</td></tr>)}</tbody></table></div>}{tab === 'guardians' && <><div className="s-notice"><ShieldCheck size={19} /><p>A guardian can view only the students linked here. Guardians cannot take attendance, submit work, or change marks.</p></div><div className="s-table-wrap"><table><thead><tr><th>Guardian</th><th>Linked student</th><th>Relationship</th><th>Access</th></tr></thead><tbody>{data.guardianLinks.map(g => <tr key={`${g.guardian_id}-${g.student_id}`}><td>{g.guardian_name}</td><td>{g.student_name}</td><td>{g.relationship}</td><td><Button onClick={() => form('Remove guardian access?', [], '/guardian-links', {
                    guardianId: g.guardian_id,
                    studentId: g.student_id
                  }, 'DELETE', 'The guardian will no longer be able to read this student’s records.')}>Remove link</Button></td></tr>)}</tbody></table></div></>}{tab === 'history' && <div className="s-table-wrap"><table><thead><tr><th>Action</th><th>Performed by</th><th>Details</th><th>Recorded</th></tr></thead><tbody>{audit.map(a => <tr key={a.id}><td><Badge>{a.action.replace('school.', '').replaceAll('_', ' ')}</Badge></td><td>{a.actor_name}</td><td>{a.detail || '—'}</td><td>{new Date(a.created_at).toLocaleString()}</td></tr>)}</tbody></table>{!audit.length && <Empty title="A clear history starts here">School management changes will be recorded as you work.</Empty>}</div>}</div></>;
}
