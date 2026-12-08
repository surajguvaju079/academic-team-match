import { useEffect, useState } from 'react';
import { Plus, Save, Printer, GraduationCap, LockKeyhole } from 'lucide-react';
import { api } from '../components/ui.jsx';
import { Heading, Button, Badge, Select, Empty, classNameFor, studentOptions, fullDate } from './ui.jsx';
export function Results({
  user,
  data,
  form,
  mutate
}) {
  const staff = ['admin', 'teacher'].includes(user.role);
  const [examId, setExam] = useState(data.exams[0]?.id || ''),
    [subjectId, setSubject] = useState(''),
    [draft, setDraft] = useState({}),
    [reportStudent, setReportStudent] = useState(data.selectedStudentId || ''),
    [report, setReport] = useState(null),
    [error, setError] = useState(''),
    [reportError, setReportError] = useState(''),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false);
  const exam = data.exams.find(e => e.id === examId);
  const subjects = data.subjects.filter(s => s.class_id === exam?.class_id);
  const roster = data.students.filter(s => s.class_id === exam?.class_id);
  useEffect(() => {
    if (!data.exams.some(e => e.id === examId)) setExam(data.exams[0]?.id || '');
  }, [data.exams, examId]);
  useEffect(() => {
    if (!subjects.some(s => s.id === subjectId)) setSubject(subjects[0]?.id || '');
  }, [examId, data.subjects]);
  useEffect(() => {
    setReportStudent(data.selectedStudentId || roster[0]?.id || '');
  }, [examId, data.selectedStudentId]);
  useEffect(() => {
    setDraft(Object.fromEntries(roster.map(s => {
      const m = data.marks.find(m => m.exam_id === examId && m.subject_id === subjectId && m.student_id === s.id);
      return [s.id, {
        status: m?.status || '',
        score: m?.score ?? '',
        remark: m?.remark || ''
      }];
    })));
  }, [examId, subjectId, data.marks, data.students]);
  useEffect(() => {
    let cancelled = false;
    setReport(null);
    setReportError('');
    if (!examId || !reportStudent) return;
    setLoading(true);
    api(`/school/reports/${examId}/${reportStudent}`).then(r => {
      if (!cancelled) setReport(r);
    }).catch(e => {
      if (!cancelled) setReportError(e.message);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [examId, reportStudent, data.marks, data.exams]);
  const classOpts = data.classes.map(c => ({
    id: c.id,
    name: classNameFor(data, c.id)
  }));
  const save = async e => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await mutate('/marks', {
        examId,
        subjectId,
        records: roster.map(s => ({
          studentId: s.id,
          ...draft[s.id],
          score: draft[s.id]?.status === 'absent' ? null : Number(draft[s.id]?.score)
        }))
      }, 'PUT');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return <><Heading eyebrow="PROGRESS, WITH THE FULL PICTURE" title={staff ? 'Every result tells a learning story.' : 'Your effort, made visible.'} description={staff ? 'Enter subject marks, review the whole class, and publish complete report cards.' : 'View published assessments and print a clear, complete record of achievement.'} action={user.role === 'admin' && <Button variant="primary" onClick={() => form('Create an assessment', [{
      name: 'classId',
      label: 'Class',
      options: classOpts
    }, {
      name: 'title',
      label: 'Assessment name',
      placeholder: 'Second term assessment'
    }, {
      name: 'maxScore',
      label: 'Maximum marks per subject',
      type: 'number',
      min: 1,
      max: 1000,
      defaultValue: 100
    }, {
      name: 'passScore',
      label: 'Pass marks per subject',
      type: 'number',
      min: 0,
      max: 1000,
      defaultValue: 40
    }], '/exams')}><Plus size={17} />Create assessment</Button>} />{!data.exams.length ? <Empty title={staff ? 'A new assessment starts here.' : 'Results aren’t published yet.'}>{staff ? 'An administrator creates an assessment; subject teachers enter marks before publication.' : 'Your published marksheets will appear here after the school completes its review.'}</Empty> : <><section className="s-panel no-print"><div className="s-filter-row"><Select label="Assessment" value={examId} onChange={setExam} options={data.exams.map(e => ({
            id: e.id,
            label: `${e.title} · ${classNameFor(data, e.class_id)}`
          }))} />{exam && <Badge tone={exam.status === 'published' ? 'green' : 'amber'}>{exam.status}</Badge>}{user.role === 'admin' && exam && <Button variant="primary" onClick={() => form(exam.status === 'published' ? 'Reopen this assessment?' : 'Publish these results?', [], `/exams/${exam.id}/status`, {
            status: exam.status === 'published' ? 'draft' : 'published'
          }, 'PUT', exam.status === 'published' ? 'Results become hidden from students and guardians while corrections are made.' : 'All students and subjects must have a mark or explicit absence. Published marks are locked until reopened.')}>{exam.status === 'published' ? 'Reopen for corrections' : 'Publish report cards'}</Button>}</div></section>{staff && exam && <form className="s-panel no-print" onSubmit={save}><div className="s-section-head"><h2>Subject marks entry</h2><Badge>{exam.max_score} maximum · {exam.pass_score} to pass</Badge></div><Select label="Subject" value={subjectId} onChange={setSubject} options={subjects.map(s => ({
          id: s.id,
          name: s.name
        }))} />{exam.status === 'published' && <div className="s-notice"><LockKeyhole size={18} /><p>These results are published and locked. An administrator can reopen the assessment to make corrections.</p></div>}<div className="s-table-wrap"><table><thead><tr><th>Roll</th><th>Student</th><th>Entry</th><th>Marks</th><th>Remark</th></tr></thead><tbody>{roster.map(s => <tr key={s.id}><td>{s.roll_number}</td><td>{s.name}</td><td><select aria-label={`Marks status for ${s.name}`} disabled={exam.status === 'published'} required value={draft[s.id]?.status || ''} onChange={e => setDraft(d => ({
                    ...d,
                    [s.id]: {
                      ...d[s.id],
                      status: e.target.value
                    }
                  }))}><option value="">Not entered</option><option value="graded">Graded</option><option value="absent">Absent</option></select></td><td><input type="number" step="any" min={0} max={exam.max_score} required={draft[s.id]?.status === 'graded'} disabled={exam.status === 'published' || draft[s.id]?.status === 'absent'} aria-label={`Marks for ${s.name}`} value={draft[s.id]?.score ?? ''} onChange={e => setDraft(d => ({
                    ...d,
                    [s.id]: {
                      ...d[s.id],
                      score: e.target.value
                    }
                  }))} /></td><td><input maxLength={1000} aria-label={`Marks remark for ${s.name}`} value={draft[s.id]?.remark || ''} disabled={exam.status === 'published'} onChange={e => setDraft(d => ({
                    ...d,
                    [s.id]: {
                      ...d[s.id],
                      remark: e.target.value
                    }
                  }))} /></td></tr>)}</tbody></table></div>{error && <p role="alert" className="s-error">{error}</p>}<div className="s-form-actions"><Button busy={busy} variant="primary" disabled={exam.status === 'published' || !roster.length || !subjectId}><Save size={16} />Save subject marks</Button></div></form>}<section className="s-panel s-report-panel"><div className="s-section-head no-print"><h2>Report card & marksheet</h2><Button disabled={!report} onClick={() => window.print()}><Printer size={16} />Print / save PDF</Button></div>{staff && <div className="no-print"><Select label="Student report" value={reportStudent} onChange={setReportStudent} options={studentOptions(data, exam?.class_id)} /></div>}{loading && <div className="s-loading" role="status">Preparing report card…</div>}{reportError && <p className="s-error" role="alert">{reportError}</p>}{report && <ReportCard report={report} demo={report.student.id.startsWith('school-')} />}</section></>}</>;
}
function ReportCard({
  report: r,
  demo = false
}) {
  return <article className="s-report"><header><div className="s-report-logo"><GraduationCap size={32} /><div>Classora<small>ACADEMIC REPORT CARD</small></div></div><Badge tone={r.exam.status === 'published' ? 'green' : 'amber'}>{r.exam.status === 'published' ? 'Published report' : 'Draft — not published'}</Badge></header><h2>{r.exam.title}</h2>{demo && <p className="s-report-demo">Demonstration only · synthetic student records</p>}<div className="s-report-student"><div><small>STUDENT</small><strong>{r.student.name}</strong></div><div><small>CLASS & SECTION</small><strong>{r.class.name} · {r.class.section}</strong></div><div><small>ROLL NUMBER</small><strong>{r.student.rollNumber}</strong></div><div><small>ACADEMIC YEAR</small><strong>{r.class.academic_year}</strong></div></div><div className="s-table-wrap"><table><thead><tr><th>Subject</th><th>Full marks</th><th>Pass marks</th><th>Obtained</th><th>Grade</th><th>Remark</th></tr></thead><tbody>{r.subjects.map(s => <tr key={s.id}><td><strong>{s.name}</strong><small className="s-block">{s.code}</small></td><td>{r.exam.max_score}</td><td>{r.exam.pass_score}</td><td>{s.status === 'absent' ? 'Absent' : s.score ?? 'Pending'}</td><td>{s.grade}</td><td>{s.remark || '—'}</td></tr>)}</tbody><tfoot><tr><th>Total</th><th>{r.maximum}</th><th /><th>{r.total}</th><th /><th /></tr></tfoot></table></div><div className="s-report-summary"><div><small>PERCENTAGE</small><strong>{r.percent}%</strong></div><div><small>OVERALL GRADE</small><strong>{r.grade}</strong></div><div><small>RESULT</small><strong>{r.result}</strong></div></div><footer><p>Grades: A+ ≥90% · A ≥80% · B+ ≥70% · B ≥60% · C ≥50% · D ≥40% · F below 40%. Passing requires the subject pass mark in every subject.</p><div><span>Class teacher</span><span>School administration</span></div><small>{r.exam.published_at ? `Published ${fullDate(r.exam.published_at)}` : 'This draft is not a published academic result.'}</small></footer></article>;
}
