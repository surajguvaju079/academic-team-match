import React, { useEffect, useState } from 'react';
import { ShieldCheck, Mail, Plus, FileText, Settings2, CalendarDays, CheckCircle2, Users, Flag } from 'lucide-react';
import { api, PageTitle, Field, Button, Badge, Empty, dateLabel } from '../components/ui.jsx';
export function Operations({
  user,
  flash,
  page,
  act
}) {
  const [records, setRecords] = useState([]),
    [account, setAccount] = useState(null),
    [catalogue, setCatalogue] = useState([]),
    [mail, setMail] = useState([]),
    [weights, setWeights] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const load = async () => {
    setError('');
    try {
      if (page === 'account') setAccount(await api('/account'));
      if (page === 'evaluations') setRecords(await api('/evaluations'));
      if (page === 'verification') setRecords(await api('/verification'));
      if (page === 'catalogue') setCatalogue(await api('/catalogue'));
      if (page === 'reports') setRecords(await api('/admin/reports'));
      if (page === 'settings') {
        setWeights((await api('/matching/settings')).weights);
        try {
          setMail(await api('/account/mail'));
        } catch {
          setMail([]);
        }
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    setLoading(true);
    load();
  }, [page]);
  const action = async (path, body, method = 'POST') => {
    setBusy(true);
    setError('');
    try {
      await api(path, {
        method,
        body
      });
      await load();
      flash('Changes saved.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const submit = (path, method = 'POST', transform = x => x) => e => {
    e.preventDefault();
    action(path, transform(Object.fromEntries(new FormData(e.currentTarget))), method);
  };
  const upload = async e => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('Maximum evidence size is 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => action('/evidence', {
      name: file.name,
      mime: file.type,
      content: reader.result.split(',')[1]
    });
    reader.readAsDataURL(file);
  };
  const title = {
    evaluations: 'Your matching evidence',
    account: 'Your account, your control.',
    verification: 'Academic verification',
    catalogue: 'Academic catalogue',
    settings: 'Platform settings',
    reports: 'Community moderation'
  }[page];
  return <><PageTitle eyebrow="WORKSPACE MANAGEMENT" title={title} description="Clear records, trusted connections, and practical controls." />{error && <div className="error-banner" role="alert">{error}<button onClick={load}>Retry</button></div>}{loading ? <div className="skeleton-grid"><div /><div /><div /></div> : <>
 {page === 'account' && account && <div className="operations-grid"><section className="panel"><h2><ShieldCheck size={22} /> Verification</h2><p>Email ownership: <Badge tone={account.verification.email_verified ? 'green' : ''}>{account.verification.email_verified ? 'Verified' : 'Not verified'}</Badge></p><Button busy={busy} onClick={() => action('/account/verify', {})}>Send verification email</Button><p className="muted">Academic records are reviewed separately from email ownership.</p><p>Academic records: <Badge>{account.verification.academic_status}</Badge></p>{account.verification.feedback && <p>{account.verification.feedback}</p>}<Button busy={busy} onClick={() => action('/account/academic-review', {})}>Request academic review</Button></section><section className="panel"><h2>Private evidence</h2><p>Upload portfolio evidence or course records for academic review. PDF, PNG or JPEG, up to 10 MB.</p><input aria-label="Upload private evidence" type="file" accept="application/pdf,image/png,image/jpeg" onChange={upload} disabled={busy} /><div className="file-list">{account.files.map(f => <a key={f.id} href={`/api/evidence/${f.id}`}><FileText size={17} />{f.name}<small>{Math.round(f.size / 1024)} KB</small></a>)}</div></section><form className="panel" onSubmit={submit('/account/password')}><h2>Change password</h2><Field label="Current password"><input type="password" name="current" required autoComplete="current-password" /></Field><Field label="New password"><input type="password" minLength={10} maxLength={128} name="password" required autoComplete="new-password" /></Field><Button busy={busy} className="primary">Update password</Button></form><section className="panel"><h2>Signed-in sessions</h2>{account.sessions.map((s, i) => <div className="management-row" key={s.id}><div><strong>Session {i + 1}</strong><p>Expires {dateLabel(s.expires_at)}</p></div><Button busy={busy} onClick={() => action(`/account/sessions/${s.id}`, {}, 'DELETE')}>Revoke</Button></div>)}</section></div>}
 {page === 'verification' && <>{!records.length && <Empty icon={ShieldCheck} title="No pending academic reviews">Students can submit their academic profile and private evidence for review.</Empty>}{records.map(r => <form key={r.user_id} className="panel" onSubmit={submit(`/verification/${r.user_id}`, 'PUT')}><div className="section-heading"><h2>{r.name}</h2><Badge>{r.academic_status}</Badge></div><p>{r.email}</p><p>Courses: {JSON.parse(r.profile).courses.join(', ') || 'No courses declared'}</p><p>Skills: {JSON.parse(r.profile).skills.map(s => `${s.name} · Level ${s.level}`).join(', ')}</p><ReviewFiles userId={r.user_id} /><Field label="Decision"><select name="status"><option value="verified">Verify academic records</option><option value="changes_requested">Request corrections</option></select></Field><Field label="Review feedback"><textarea name="feedback" maxLength={2000} required /></Field><Button busy={busy} className="primary">Record review</Button></form>)}</>}
 {page === 'evaluations' && <>{!records.length && <Empty title="No saved explanations yet">Save an explanation from a project to keep a dated record of its fit and matching configuration.</Empty>}{records.map(r => {
          const result = JSON.parse(r.result);
          return <section className="panel" key={r.id}><div className="section-heading"><h2>{r.title}</h2><Badge>{result.score}% fit</Badge></div><p>{dateLabel(r.created_at)} · Configuration {r.version}</p><p>{result.reasons.join(' ')}</p><p>Eligibility: {result.eligible ? 'Eligible' : 'Prerequisites unmet'}</p></section>;
        })}</>}
 {page === 'catalogue' && <div className="operations-grid"><form className="panel" onSubmit={submit('/catalogue')}><h2>Add a catalogue item</h2><Field label="Item type"><select name="kind">{['course', 'skill', 'interest', 'role'].map(k => <option key={k}>{k}</option>)}</select></Field><Field label="Name"><input name="name" maxLength={120} required /></Field><Button busy={busy} className="primary"><Plus size={17} />Add item</Button></form><section className="panel"><h2>Shared academic vocabulary</h2>{catalogue.map(c => <div className="management-row" key={c.id}><span>{c.name}</span><Badge>{c.kind}</Badge></div>)}</section></div>}
 {page === 'reports' && <>{!records.length && <Empty icon={Flag} title="No reports to review">Submitted concerns will appear here.</Empty>}{records.map(r => <form className="panel" key={r.id} onSubmit={submit(`/admin/reports/${r.id}`, 'PUT')}><div className="section-heading"><h2>{r.target_type} report</h2><Badge>{r.status}</Badge></div><p>{r.reason}</p><small>Reported by {r.name} · Target {r.target_id}</small>{r.status === 'open' ? <><Field label="Resolution and reason"><textarea name="resolution" required maxLength={2000} /></Field><Button className="primary" busy={busy}>Resolve report</Button></> : <p>{r.resolution}</p>}</form>)}</>}
 {page === 'settings' && weights && <><form className="panel" onSubmit={e => {
          e.preventDefault();
          action('/matching/settings', {
            weights
          });
        }}><h2>Explainable matching weights</h2><p>Weights must total 100%. Each saved configuration receives a new version.</p><div className="form-two-col">{Object.entries(weights).map(([key, value]) => <Field key={key} label={`${key} weight (%)`}><input type="number" min={0} max={100} step={1} value={Math.round(value * 100)} onChange={e => setWeights(w => ({
                ...w,
                [key]: Number(e.target.value) / 100
              }))} /></Field>)}</div><p>Total: {Math.round(Object.values(weights).reduce((a, b) => a + b, 0) * 100)}%</p><Button className="primary" busy={busy}>Save matching configuration</Button></form>{mail.length > 0 && <section className="panel"><h2>Development mail viewer</h2><p>Local demo only. Disabled when SMTP is configured or NODE_ENV is production.</p>{mail.map(m => <article className="mail-item" key={m.id}><strong>{m.subject}</strong><small>{m.email}</small><p>{m.body.split('\n').map((line, i) => line.startsWith('http') ? <a key={i} href={line}>{line}</a> : <React.Fragment key={i}>{line}<br /></React.Fragment>)}</p></article>)}</section>}</>}
 </>}</>;
}
function ReviewFiles({
  userId
}) {
  const [files, setFiles] = useState([]);
  useEffect(() => {
    api(`/verification/${userId}/files`).then(setFiles).catch(() => {});
  }, [userId]);
  return <div className="file-list">{files.map(f => <a key={f.id} href={`/api/evidence/${f.id}`}><FileText size={16} />{f.name}</a>)}</div>;
}
export function TeamControls({
  team,
  user,
  flash,
  refresh
}) {
  const [history, setHistory] = useState({
      approvals: [],
      requests: []
    }),
    [error, setError] = useState('');
  const load = () => api(`/teams/${team.id}/history`).then(setHistory).catch(e => setError(e.message));
  useEffect(() => {
    load();
  }, [team.id, team.status]);
  const send = async (path, body) => {
    try {
      await api(path, {
        method: 'POST',
        body
      });
      await load();
      await refresh();
      flash('Team workspace updated.');
    } catch (e) {
      setError(e.message);
    }
  };
  return <section className="panel team-controls"><h2>Team decisions & history</h2>{error && <p role="alert" className="form-error">{error}</p>}{team.leader_id === user.id && team.status !== 'dissolved' && <form onSubmit={e => {
      e.preventDefault();
      send(`/teams/${team.id}/requests`, Object.fromEntries(new FormData(e.currentTarget)));
    }}><div className="form-two-col"><Field label="Team change"><select name="kind"><option value="transfer">Transfer leadership (member accepts)</option>{team.status === 'forming' && <option value="dissolve">Dissolve forming team</option>}<option value="remove_member">Request member removal (teacher reviews)</option></select></Field><Field label="Member"><select name="targetId">{team.members.filter(m => m.id !== user.id).map(m => <option value={m.id} key={m.id}>{m.name}</option>)}</select></Field></div><Field label="Reason for change"><textarea name="reason" required maxLength={2000} /></Field><Button>Submit change request</Button></form>}{history.requests.map(r => <div className="management-row" key={r.id}><div><Badge>{r.kind} · {r.status}</Badge><p>{r.reason}</p></div>{r.status === 'pending' && (r.kind === 'transfer' ? r.target_id === user.id : team.project.teacher_id === user.id) && <div className="inline-actions">{['accepted', 'rejected'].map(action => <Button key={action} onClick={() => send(`/team-requests/${r.id}/respond`, {
          action
        })}>{action === 'accepted' ? 'Accept' : 'Decline'}</Button>)}</div>}</div>)}{history.approvals.map(r => <div className="management-row" key={r.id}><div><strong>{r.name}</strong><p>{r.feedback || r.decision}</p></div><Badge>{r.decision}</Badge></div>)}</section>;
}
export function ReportForm({
  targetType,
  targetId,
  flash
}) {
  const [open, setOpen] = useState(false),
    [error, setError] = useState('');
  return <div className="report-control"><button className="text-button" onClick={() => setOpen(!open)}><Flag size={14} />Report a concern</button>{open && <form onSubmit={async e => {
      e.preventDefault();
      try {
        await api('/reports', {
          method: 'POST',
          body: {
            targetType,
            targetId,
            reason: new FormData(e.currentTarget).get('reason')
          }
        });
        setOpen(false);
        flash('Report submitted to the administrator.');
      } catch (e) {
        setError(e.message);
      }
    }}><Field label="Describe your concern"><textarea name="reason" required maxLength={2000} /></Field>{error && <p role="alert">{error}</p>}<Button>Submit report</Button></form>}</div>;
}
export function ProjectTools({
  project,
  act
}) {
  return <div className="inline-actions project-tools"><select aria-label={`Status for ${project.title}`} value={project.status} onChange={e => act(`/projects/${project.id}/state`, {
      status: e.target.value
    }, 'Project status updated.').catch(() => {})}>{['draft', 'open', 'closed', 'archived'].map(s => <option key={s}>{s}</option>)}</select><Button onClick={() => act(`/projects/${project.id}/duplicate`, {}, 'Draft copy created.').catch(() => {})}>Duplicate project</Button></div>;
}
export function ConversationTools({
  guidance,
  user,
  act
}) {
  return <div className="conversation-tools">{['accepted', 'pending'].includes(guidance.status) && <Button onClick={() => act(`/guidance/${guidance.id}/close`, {}, 'Guidance request closed.').catch(() => {})}>{guidance.status === 'pending' ? 'Withdraw request' : 'Close guidance'}</Button>}{guidance.meetings.filter(m => !['cancelled', 'rejected'].includes(m.status)).map(m => <div className="management-row" key={m.id}><span><CalendarDays size={16} /> {new Date(m.starts_at).toLocaleString()}</span><div className="inline-actions">{m.status === 'accepted' && <a className="text-button" href={`/api/meetings/${m.id}/calendar`}>Calendar invitation</a>}<Button onClick={() => act(`/meetings/${m.id}`, {
          action: 'cancel'
        }, 'Meeting cancelled.', 'PUT').catch(() => {})}>Cancel</Button></div><form onSubmit={e => {
        e.preventDefault();
        act(`/meetings/${m.id}`, {
          startsAt: new Date(new FormData(e.currentTarget).get('startsAt')).toISOString()
        }, 'New meeting time proposed.', 'PUT').catch(() => {});
      }}><input aria-label="Reschedule meeting" type="datetime-local" name="startsAt" required /><Button>Propose new time</Button></form></div>)}</div>;
}
