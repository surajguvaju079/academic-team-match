import { useState } from 'react';
import { Plus, ClipboardList, Clock3, FileText, ExternalLink, Search, LockKeyhole } from 'lucide-react';
import { api } from '../components/ui.jsx';
import { Heading, Badge, Button, Empty, Field, RecordForm, subjectOptions, fullDate, dateTime, classNameFor } from './ui.jsx';
export function Assignments({
  user,
  data,
  form,
  openAssignment
}) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('all');
  const staff = ['admin', 'teacher'].includes(user.role);
  const rows = data.assignments.filter(a => `${a.title} ${a.subject_name}`.toLowerCase().includes(query.toLowerCase()) && (filter === 'all' || (filter === 'pending' ? !data.submissions.some(s => s.assignment_id === a.id) : a.status === filter)));
  return <><Heading eyebrow="SMALL TASKS. MEANINGFUL PROGRESS." title={staff ? 'Give the next lesson a head start.' : 'Make room for your next idea.'} description={staff ? 'Set clear classwork, review submissions, and give feedback that helps students improve.' : user.role === 'guardian' ? 'Follow classwork, submissions, and teacher feedback. Your child submits their own work.' : 'Find your classwork, share your working, and learn from your teacher’s feedback.'} action={staff && <Button variant="primary" onClick={() => form('Create an assignment', [{
      name: 'subjectId',
      label: 'Subject and class',
      options: subjectOptions(data)
    }, {
      name: 'title',
      label: 'Assignment title'
    }, {
      name: 'instructions',
      label: 'Instructions',
      type: 'textarea'
    }, {
      name: 'dueAt',
      label: 'Due date and time',
      type: 'datetime-local',
      hint: 'Entered in your browser’s local timezone.'
    }, {
      name: 'maxScore',
      label: 'Maximum score',
      type: 'number',
      min: 1,
      max: 1000,
      defaultValue: 20
    }, {
      name: 'status',
      label: 'Visibility',
      options: ['draft', 'published'],
      defaultValue: 'published'
    }], '/assignments')}><Plus size={17} />Create assignment</Button>} /><div className="s-toolbar"><div className="s-search"><Search size={17} /><input aria-label="Search assignments" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search classwork or subjects…" /></div><select aria-label="Filter assignments" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All classwork</option>{staff ? <><option value="draft">Drafts</option><option value="published">Published</option><option value="closed">Closed</option></> : <option value="pending">Not submitted</option>}</select></div><div className="s-assignment-grid">{rows.map((a, i) => {
        const submissions = data.submissions.filter(s => s.assignment_id === a.id);
        const own = submissions.find(s => s.student_id === data.selectedStudentId);
        const late = new Date(a.due_at) < new Date();
        return <article className="s-panel s-assignment-card" key={a.id}><div className="s-assignment-top"><span className={`s-icon tone-${i % 4}`}><ClipboardList size={22} /></span><Badge tone={a.status === 'draft' ? 'amber' : own ? 'green' : 'purple'}>{staff ? a.status : own ? own.graded_at ? 'Reviewed' : 'Submitted' : a.status === 'closed' ? 'Closed' : 'To do'}</Badge></div><span className="s-eyebrow">{a.subject_name} · {classNameFor(data, a.class_id)}</span><h2>{a.title}</h2><p>{a.instructions}</p><div className="s-assignment-meta"><span><Clock3 size={15} />{fullDate(a.due_at)}</span><span>{a.max_score} points</span>{late && !own && a.status === 'published' && <Badge tone="rose">Overdue</Badge>}</div><div className="s-assignment-bottom"><span>{staff ? `${submissions.length} submission${submissions.length === 1 ? '' : 's'}` : own?.score !== null && own?.score !== undefined ? `${own.score}/${a.max_score} points` : 'Show your learning'}</span><button className="s-text-button" onClick={() => openAssignment(a.id)}>{staff ? 'Review classwork' : own ? 'View your work' : 'Open assignment'} <FileText size={15} /></button></div></article>;
      })}</div>{!rows.length && <Empty title="A clear desk for now">Assignments appear here when a teacher publishes them. Try another filter if you’re looking for something specific.</Empty>}</>;
}
function FileUpload({
  assignmentId,
  refresh
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  return <Field label="Upload a PDF, PNG or JPEG (up to 10 MB)" hint="Files stay private to this classroom and the appropriate student/guardian."><input type="file" accept="application/pdf,image/png,image/jpeg" disabled={busy} onChange={async e => {
      const file = e.target.files[0];
      if (!file) return;
      setError('');
      if (file.size > 10 * 1024 * 1024) {
        setError('File is larger than 10 MB.');
        return;
      }
      setBusy(true);
      try {
        const content = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result).split(',')[1]);
          r.onerror = () => reject(new Error('File could not be read.'));
          r.readAsDataURL(file);
        });
        await api('/school/files', {
          method: 'POST',
          body: {
            assignmentId,
            name: file.name,
            mime: file.type,
            content
          }
        });
        await refresh();
        e.target.value = '';
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy(false);
      }
    }} />{busy && <small>Uploading securely…</small>}{error && <span className="s-error" role="alert">{error}</span>}</Field>;
}
function Submission({
  row,
  assignment,
  staff,
  mutate
}) {
  return <article className="s-submission"><div className="s-section-head"><div><h3>{row.student_name || 'Your submission'}</h3><small>{dateTime(row.submitted_at)} {new Date(row.submitted_at) > new Date(assignment.due_at) && '· Submitted late'}</small></div><Badge tone={row.graded_at ? 'green' : 'purple'}>{row.graded_at ? 'Reviewed' : 'Awaiting review'}</Badge></div>{row.body && <p className="s-preserve">{row.body}</p>}{row.link && <a href={row.link} target="_blank" rel="noopener noreferrer" className="s-file-link"><ExternalLink size={16} />Open submitted link</a>}{row.file_id && <a className="s-file-link" href={`/api/school/files/${row.file_id}`}><FileText size={16} />Download submitted file</a>}{row.graded_at && <div className="s-review-note"><strong>{row.score} / {assignment.max_score} points</strong><p>{row.feedback || 'Your teacher has reviewed this work.'}</p><small>Reviewed {dateTime(row.graded_at)}</small></div>}{staff && <RecordForm label={row.graded_at ? 'Update review' : 'Return feedback'} initial={{
      score: row.score ?? '',
      feedback: row.feedback
    }} fields={[{
      name: 'score',
      label: `Score (out of ${assignment.max_score})`,
      type: 'number',
      min: 0,
      max: assignment.max_score,
      step: 'any'
    }, {
      name: 'feedback',
      label: 'Feedback on this work',
      type: 'textarea',
      required: false,
      maxLength: 3000
    }]} submit={body => mutate(`/submissions/${row.id}/review`, body, 'PUT')} />}</article>;
}
export function AssignmentDetails({
  id: assignmentId,
  user,
  data,
  mutate,
  refresh
}) {
  const a = data.assignments.find(a => a.id === assignmentId);
  if (!a) return <Empty title="This assignment is no longer available">The teacher may have changed its visibility.</Empty>;
  const staff = ['admin', 'teacher'].includes(user.role);
  const sub = data.submissions.filter(s => s.assignment_id === a.id);
  const own = sub.find(s => s.student_id === user.id);
  const teacher = data.subjects.find(s => s.id === a.subject_id)?.teacher_id;
  const attachments = data.files.filter(f => f.assignment_id === a.id && (staff || f.owner_id === teacher || f.owner_role === 'admin'));
  const myFiles = data.files.filter(f => f.assignment_id === a.id && f.owner_id === user.id);
  return <div className="s-assignment-detail"><div className="s-detail-info"><Badge tone="purple">{a.subject_name}</Badge><h2>{a.title}</h2><p className="s-preserve">{a.instructions}</p><div className="s-detail-facts"><span><Clock3 size={17} />Due {dateTime(a.due_at)}</span><span>{a.max_score} points</span><Badge>{a.status}</Badge></div></div>{attachments.length > 0 && <section><h3>Classroom files</h3><div className="s-file-list">{attachments.map(f => <a href={`/api/school/files/${f.id}`} key={f.id}><FileText size={16} />{f.name}</a>)}</div></section>}{staff && <><FileUpload assignmentId={a.id} refresh={refresh} /><div className="s-inline-actions"><Button onClick={() => mutate(`/assignments/${a.id}/status`, {
          status: a.status === 'published' ? 'closed' : 'published'
        }, 'PUT').catch(() => {})}>{a.status === 'published' ? 'Close submissions' : a.status === 'draft' ? 'Publish assignment' : 'Reopen submissions'}</Button></div><h3>Student submissions ({sub.length})</h3>{sub.map(s => <Submission key={s.id} row={s} assignment={a} staff mutate={mutate} />)}{!sub.length && <Empty title="Waiting for the first submission">Student work will appear here, ready for feedback.</Empty>}</>}{!staff && sub.map(s => <Submission key={s.id} row={s} assignment={a} mutate={mutate} />)}{user.role === 'student' && a.status === 'published' && !own?.graded_at && <section className="s-submission-form"><h3>{own ? 'Update your work' : 'Your work belongs here.'}</h3><p>Write your response, add a link, or upload a file and select it below. Late work is accepted and labelled for your teacher.</p><FileUpload assignmentId={a.id} refresh={refresh} /><RecordForm key={own?.id || 'new'} label={own ? 'Update submission' : 'Turn in assignment'} initial={{
        body: own?.body || '',
        link: own?.link || '',
        fileId: own?.file_id || ''
      }} fields={[{
        name: 'body',
        label: 'Written response',
        type: 'textarea',
        required: false
      }, {
        name: 'link',
        label: 'Project or document link',
        type: 'url',
        required: false
      }, {
        name: 'fileId',
        label: 'Attach one of your uploaded files',
        options: myFiles.map(f => ({
          id: f.id,
          name: f.name
        })),
        required: false
      }]} submit={body => mutate(`/assignments/${a.id}/submission`, body, 'PUT')} /></section>}{user.role === 'guardian' && <div className="s-notice"><LockKeyhole size={18} /><p>You can follow your child’s submitted work and teacher feedback. Only the student can turn in or edit an assignment.</p></div>}</div>;
}
