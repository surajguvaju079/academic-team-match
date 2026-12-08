import { useEffect, useState } from 'react';
import { CalendarCheck2, Check, Download, Save } from 'lucide-react';
import { Heading, Badge, Field, Select, Button, Empty, subjectOptions, fullDate } from './ui.jsx';
export function Attendance({
  user,
  data,
  mutate
}) {
  const staff = ['admin', 'teacher'].includes(user.role);
  const [subjectId, setSubject] = useState(data.subjects[0]?.id || ''),
    [day, setDay] = useState(data.today),
    [draft, setDraft] = useState({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState('');
  const subject = data.subjects.find(s => s.id === subjectId);
  const roster = data.students.filter(s => s.class_id === subject?.class_id);
  useEffect(() => {
    setDraft(Object.fromEntries(roster.map(s => {
      const r = data.attendance.find(a => a.student_id === s.id && a.subject_id === subjectId && a.lesson_date === day);
      return [s.id, {
        status: r?.status || '',
        note: r?.note || ''
      }];
    })));
  }, [subjectId, day, data.attendance, data.students]);
  const rows = data.attendance.filter(a => (!subjectId || a.subject_id === subjectId) && (!from || a.lesson_date >= from) && (!to || a.lesson_date <= to));
  const present = rows.filter(a => a.status === 'present' || a.status === 'late').length;
  const rate = rows.length ? Math.round(present / rows.length * 100) : null;
  const save = async e => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await mutate('/attendance', {
        subjectId,
        date: day,
        records: roster.map(s => ({
          studentId: s.id,
          ...draft[s.id]
        }))
      }, 'PUT');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return <><Heading eyebrow="EVERY DAY COUNTS" title={staff ? 'A place for every student.' : 'Showing up. Moving forward.'} description={staff ? 'Record attendance by subject and date, with a clear history of every entry.' : 'See recorded attendance and follow the rhythm of the school week.'} /><div className="s-attendance-stats"><div><span className="s-icon mint"><CalendarCheck2 size={22} /></span><strong>{rate === null ? '—' : `${rate}%`}</strong><small>Present or late / recorded lessons</small></div><div><strong>{rows.filter(a => a.status === 'absent').length}</strong><small>Absent records</small></div><div><strong>{rows.filter(a => a.status === 'late').length}</strong><small>Late records</small></div><div><strong>{rows.length}</strong><small>Recorded entries</small></div></div>{staff && <form className="s-panel no-print" onSubmit={save}><div className="s-section-head"><h2>Attendance register</h2><Badge tone="purple">{data.timezone}</Badge></div><div className="s-filter-row"><Select label="Subject and class" value={subjectId} onChange={setSubject} options={subjectOptions(data)} /><Field label="Lesson date"><input type="date" required max={data.today} value={day} onChange={e => setDay(e.target.value)} /></Field><Button type="button" onClick={() => setDraft(Object.fromEntries(roster.map(s => [s.id, {
          status: 'present',
          note: draft[s.id]?.note || ''
        }])))} disabled={!roster.length}><Check size={16} />Mark all present</Button></div><p className="s-muted">Unrecorded students start unmarked. Review each row before saving. Saving replaces entries for this subject and date.</p>{roster.length ? <div className="s-table-wrap"><table><thead><tr><th>Roll</th><th>Student</th><th>Attendance</th><th>Note (optional)</th></tr></thead><tbody>{roster.map(s => <tr key={s.id}><td>{s.roll_number}</td><td><strong>{s.name}</strong></td><td><select aria-label={`Attendance for ${s.name}`} required value={draft[s.id]?.status || ''} onChange={e => setDraft(d => ({
                  ...d,
                  [s.id]: {
                    ...d[s.id],
                    status: e.target.value
                  }
                }))}><option value="">Unmarked</option>{['present', 'absent', 'late', 'excused'].map(x => <option key={x}>{x}</option>)}</select></td><td><input aria-label={`Attendance note for ${s.name}`} value={draft[s.id]?.note || ''} maxLength={500} onChange={e => setDraft(d => ({
                  ...d,
                  [s.id]: {
                    ...d[s.id],
                    note: e.target.value
                  }
                }))} placeholder="A little context…" /></td></tr>)}</tbody></table></div> : <Empty title="No class roster yet">Choose a subject with enrolled students.</Empty>}{error && <p role="alert" className="s-error">{error}</p>}<div className="s-form-actions"><Button busy={busy} variant="primary" disabled={!roster.length}><Save size={16} />Save attendance</Button></div></form>}<section className="s-panel"><div className="s-section-head"><div><h2>Attendance report</h2><p className="s-muted">{data.students.find(s => s.id === data.selectedStudentId)?.name || 'Class attendance'} · {data.subjects.find(s => s.id === subjectId)?.name || 'All subjects'}{from ? ` · From ${from}` : ''}{to ? ` to ${to}` : ''}</p></div><Button onClick={() => window.print()}><Download size={16} />Print report</Button></div><div className="s-filter-row no-print"><Select label="Subject" value={subjectId} onChange={setSubject} options={subjectOptions(data)} empty="All subjects" /><Field label="From date"><input type="date" value={from} onChange={e => setFrom(e.target.value)} /></Field><Field label="To date"><input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} /></Field></div>{rows.length ? <div className="s-table-wrap"><table><thead><tr><th>Date</th>{staff && <th>Student</th>}<th>Subject</th><th>Status</th><th>Note</th></tr></thead><tbody>{rows.map(r => <tr key={`${r.subject_id}-${r.student_id}-${r.lesson_date}`}><td>{fullDate(r.lesson_date + 'T12:00:00')}</td>{staff && <td>{r.student_name}</td>}<td>{data.subjects.find(s => s.id === r.subject_id)?.name}</td><td><Badge tone={{
                  present: 'green',
                  absent: 'rose',
                  late: 'amber',
                  excused: 'purple'
                }[r.status]}>{r.status}</Badge></td><td>{r.note || '—'}</td></tr>)}</tbody></table></div> : <Empty title="No entries in this view">Attendance reports appear after your teacher saves a register.</Empty>}</section></>;
}
