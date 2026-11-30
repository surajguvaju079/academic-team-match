import {MilestoneHistory} from './milestone-history.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { api, pretty, dateLabel, categoryIcons, colors, Avatar, Badge, Empty, Modal, Field, Button, CsvField } from '../components/ui.jsx';
import { Coverage } from '../features/teams.jsx';
export function AppModal(ctx) {
  const {
    modal,
    onClose,
    user,
    data,
    act,
    navigate,
    flash
  } = ctx;
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [name, setName] = useState(''),
    [topic, setTopic] = useState(''),
    [body, setBody] = useState(modal.milestone?.note || ''),
    [decision, setDecision] = useState('approved'),
    [startsAt, setStartsAt] = useState(''),
    [duration, setDuration] = useState(30),
    [status, setStatus] = useState(modal.milestone?.status || 'in_progress');
  const run = async (path, body, message, method = 'POST') => {
    setBusy(true);
    setError('');
    try {
      await act(path, body, message, method);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const err = error && <p className="form-error" role="alert">{error}</p>;
  if (modal.type === 'project') {
    const p = modal.project;
    const Icon = categoryIcons[p.category] || BookOpen;
    return <Modal title="A closer look" wide onClose={onClose}><div className={`project-detail-banner ${colors[p.category] || 'peach'}`}><Icon size={38} /><Badge>{p.category}</Badge><h2>{p.title}</h2><span>Guided by {p.teacher_name}</span></div><div className="modal-body"><p className="project-description">{p.description}</p><div className="project-detail-facts"><span><Users size={19} /><strong>{p.requirements.minSize}–{p.requirements.maxSize}</strong> members</span><span><Clock3 size={19} /><strong>{p.requirements.hours} hours</strong> per week</span><span><CalendarDays size={19} /><strong>{p.requirements.duration}</strong> duration</span></div><h3>What you’ll bring together</h3><div className="skill-chips large-chips">{p.requirements.skills.map(s => <span key={s.name}>{s.name}<small>Level {s.level}</small></span>)}</div><h3>Optional skills</h3><div className="skill-chips">{(p.requirements.optionalSkills || []).map(s => <span key={s.name}>{s.name} · Level {s.level}</span>)}</div><h3>Academic prerequisites</h3><p>{p.requirements.courses.join(' · ') || 'No prerequisite courses.'}</p>{user.role === 'student' && <div className="fit-breakdown"><div className="section-heading"><h3>Your fit, explained</h3><Badge tone={p.fit.eligible ? 'green' : 'peach'}>{p.fit.eligible ? `${p.fit.score}% fit` : 'Prerequisites unmet'}</Badge></div><div className="fit-components">{Object.entries(p.fit.components).map(([key, value]) => <div key={key}><span>{key}<small>{Math.round(p.fit.weights[key] * 100)}% weight</small></span><div className="progress-track"><span style={{
                  width: `${value || 0}%`
                }} /></div><strong>{value === null ? 'Unknown' : `${value}%`}</strong></div>)}</div><ul className="fit-reasons">{p.fit.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul><p className="muted">These are configurable heuristics, not a prediction of success. Missing information earns no points. Skills are self-reported.</p></div>}{p.fit.effort && <p className="muted">Weekly effort: {p.fit.effort.available || 'unknown'} available / {p.fit.effort.required || 'unspecified'} required.</p>}<h3>The road ahead</h3><div className="milestone-pills">{p.requirements.milestones.map(m => <span key={m}><Target size={15} />{m}</span>)}</div>{err}<div className="modal-actions">{user.role === 'student' && <Button busy={busy} onClick={() => run(`/projects/${p.id}/evaluate`, {}, 'Explanation saved to your evaluation history.')}>Save explanation</Button>}{user.role === 'student' && <Button className="primary" disabled={!p.fit.eligible || data.teams.length > 0 || p.status !== 'open'} onClick={() => ctx.setModal({
            type: 'create-team',
            project: p
          })}><Plus size={16} />{data.teams.length ? 'You already have a team' : p.fit.eligible ? 'Start a team for this project' : 'Complete the prerequisites first'}</Button>}{user.id === p.teacher_id && <Button onClick={() => ctx.setModal({
            type: 'edit-project',
            project: p
          })}><Pencil size={16} />Edit project</Button>}<Button onClick={onClose}>Close</Button></div></div></Modal>;
  }
  if (modal.type === 'create-team') return <Modal title="A great team starts with you." onClose={onClose}><form className="modal-body" onSubmit={e => {
      e.preventDefault();
      run('/teams', {
        projectId: modal.project.id,
        name
      }, 'Your team is ready. Find your complementary people.');
    }}><p>Start a team for <strong>{modal.project.title}</strong>. You’ll be the team lead and can invite eligible teammates next.</p><Field label="Give your team a name"><input required autoFocus maxLength={120} placeholder="Something you’ll be proud to build together" value={name} onChange={e => setName(e.target.value)} /></Field>{err}<div className="modal-actions"><Button className="primary" busy={busy}>Create team</Button><Button type="button" onClick={onClose}>Cancel</Button></div></form></Modal>;
  if (modal.type === 'candidates') return <CandidatesModal {...ctx} />;
  if (modal.type === 'guidance') return <Modal title={`Connect with ${modal.teacher.name}`} onClose={onClose}><form className="modal-body" onSubmit={e => {
      e.preventDefault();
      run('/guidance', {
        teacherId: modal.teacher.id,
        topic,
        body
      }, 'Your guidance request is on its way.');
    }}><p>Share what you’re working on and the help you need. Your mentor can accept or decline before messaging opens.</p><Field label="What would you like to discuss?"><input required maxLength={160} value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Designing an accessible learning platform" /></Field><Field label="Tell them a little more"><textarea rows={5} required maxLength={3000} value={body} onChange={e => setBody(e.target.value)} placeholder="Your project, the challenge, and what guidance would help…" /></Field>{err}<div className="modal-actions"><Button busy={busy} className="primary">Send request</Button><Button type="button" onClick={onClose}>Cancel</Button></div></form></Modal>;
  if (modal.type === 'review') return <Modal title={`Review ${modal.team.name}`} onClose={onClose}><form className="modal-body" onSubmit={e => {
      e.preventDefault();
      run(`/teams/${modal.team.id}/review`, {
        decision,
        feedback: body
      }, decision === 'approved' ? 'Team approved. Milestones are ready.' : 'Feedback sent. The team can revise and resubmit.');
    }}><p>Consider the prerequisites, member count, skill gaps, and shared availability. Final approval stays with you.</p><Coverage report={modal.team.coverage} /><Field label="Your decision"><select value={decision} onChange={e => setDecision(e.target.value)}><option value="approved">Approve team</option><option value="changes_requested">Request changes</option></select></Field><Field label={decision === 'changes_requested' ? 'Feedback (required)' : 'Feedback (optional)'}><textarea rows={3} required={decision === 'changes_requested'} maxLength={2000} value={body} onChange={e => setBody(e.target.value)} /></Field>{err}<div className="modal-actions"><Button busy={busy} className="primary">Send decision</Button><Button type="button" onClick={onClose}>Cancel</Button></div></form></Modal>;
  if (modal.type === 'meeting') return <Modal title="Make time for a good conversation." onClose={onClose}><form className="modal-body" onSubmit={e => {
      e.preventDefault();
      run(`/guidance/${modal.guidance.id}/meetings`, {
        startsAt: new Date(startsAt).toISOString(),
        duration
      }, 'Meeting proposal sent.');
    }}><p>This is a proposal. The other participant will confirm or decline it.</p><Field label={`Date and time (${Intl.DateTimeFormat().resolvedOptions().timeZone})`}><input type="datetime-local" required value={startsAt} onChange={e => setStartsAt(e.target.value)} /></Field><Field label="Duration"><select value={duration} onChange={e => setDuration(Number(e.target.value))}>{[15, 30, 45, 60, 90, 120].map(n => <option value={n} key={n}>{n} minutes</option>)}</select></Field>{err}<div className="modal-actions"><Button busy={busy} className="primary">Propose meeting</Button><Button type="button" onClick={onClose}>Cancel</Button></div></form></Modal>;
  if (modal.type === 'milestone') return <Modal title={modal.milestone.title} onClose={onClose}><form className="modal-body" onSubmit={e => {
      e.preventDefault();
      run(`/milestones/${modal.milestone.id}`, {
        status,
        note: body
      }, 'Milestone check-in saved.', 'PUT');
    }}><p>Due {dateLabel(modal.milestone.due_at)}. Share a useful update with your team and teacher.</p><Field label="Progress"><select value={status} onChange={e => setStatus(e.target.value)}>{['pending', 'in_progress', 'completed'].map(s => <option value={s} key={s}>{pretty(s)}</option>)}</select></Field><Field label="Check-in note"><textarea rows={4} maxLength={2000} value={body} onChange={e => setBody(e.target.value)} /></Field><MilestoneHistory milestoneId={modal.milestone.id}/>{err}<div className="modal-actions"><Button busy={busy} className="primary">Save check-in</Button><Button type="button" onClick={onClose}>Cancel</Button></div></form></Modal>;
  if (modal.type === 'leave') return <Modal title={`Leave ${modal.team.name}?`} onClose={onClose}><div className="modal-body"><p>You’ll be able to join another team. Your team lead will be notified that you’ve left.</p>{err}<div className="modal-actions"><Button busy={busy} className="primary" onClick={() => run(`/teams/${modal.team.id}/leave`, {}, 'You left the team.')}>Leave team</Button><Button onClick={onClose}>Stay on team</Button></div></div></Modal>;
  if (modal.type === 'edit-project') return <ProjectEditor {...ctx} />;
  if (modal.type === 'notifications') return <Modal title="Around your workspace" onClose={onClose}><div className="modal-body"><div className="section-heading"><p>Invitations, decisions, and useful updates.</p><button className="text-button" onClick={() => act('/notifications/read', {}, 'All caught up.').catch(() => {})}>Mark all read</button></div>{data.notifications.map(n => <div key={n.id} className={`notification-row ${n.seen ? '' : 'unread'}`}><Bell size={18} /><div><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString()}</small><button className="text-button" onClick={() => {
            navigate((n.destination || '/overview').split('/')[1]);
            onClose();
          }}>Open related workspace</button></div>{!n.seen && <span className="activity-dot" />}</div>)}{!data.notifications.length && <Empty icon={Bell} title="A quiet moment.">New activity will appear here.</Empty>}</div></Modal>;
  return <Modal title="From individual strengths to shared success." onClose={onClose}><div className="modal-body how-it-works">{[[UserRound, 'Start with your strengths', 'Add your skills, evidence, courses, interests, roles, and availability.'], [Compass, 'Find a project that fits', 'Check the prerequisites and see how each part of your profile contributes to the fit score.'], [Users, 'Build a balanced team', 'Find people who add skills and roles your team needs. Invite them, then submit your team for teacher approval.'], [GraduationCap, 'Keep moving, with guidance', 'Connect with a mentor, arrange meetings, and share progress through milestone check-ins.']].map(([Icon, title, copy]) => <div key={title}><span className="round-icon peach"><Icon size={22} /></span><div><h3>{title}</h3><p>{copy}</p></div></div>)}<div className="privacy-note"><ShieldCheck size={20} /><p>Recommendations are advisory. Students choose their teammates, and teachers retain final approval.</p></div></div></Modal>;
}
export function CandidatesModal({
  modal,
  onClose,
  act,
  data
}) {
  const [candidates, setCandidates] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState('');
  useEffect(() => {
    api(`/teams/${modal.team.id}/candidates`).then(setCandidates).catch(e => setError(e.message));
  }, [modal.team.id]);
  const t = data.teams.find(t => t.id === modal.team.id) || modal.team;
  return <Modal title="Find the strengths you’re missing." wide onClose={onClose}><div className="modal-body"><p>Ranked by the new skill and role coverage they bring to <strong>{t.name}</strong>, plus shared availability.</p>{error && <p className="form-error" role="alert">{error}</p>}{candidates === null && !error && <div className="loading-inline"><span className="spinner" /> Finding complementary people…</div>}{candidates?.map((c, i) => {
        const pending = t.invitations.some(inv => inv.recipient_id === c.id && inv.status === 'pending');
        const comp = c.complementarity;
        return <article className="candidate-card" key={c.id}><div className="candidate-top"><Avatar name={c.name} index={i} /><div><h3>{c.name}</h3><p>{c.profile.headline}</p></div><Badge tone={c.eligible ? 'green' : 'neutral'}>{c.eligible ? `+${comp.coverageGain}% skill coverage` : 'Not eligible'}</Badge></div><p>{c.profile.bio}</p><div className="skill-chips">{c.profile.skills.map(s => <span key={s.name} className={comp.addedSkills.includes(s.name) ? 'covered' : ''}>{s.name} · {s.level}</span>)}</div><div className="candidate-reasons">{comp.addedSkills.length > 0 && <span><CheckCircle2 size={15} />Adds {comp.addedSkills.join(', ')}</span>}{comp.addedRoles.length > 0 && <span><Users size={15} />Adds {comp.addedRoles.join(', ')}</span>}<span><CalendarDays size={15} />{comp.sharedAvailability.length ? `Shared: ${comp.sharedAvailability.join(', ')}` : 'No common time recorded'}</span>{!c.eligible && c.reasons.map(r => <span key={r}>{r}</span>)}</div><Button className={pending ? '' : 'primary'} disabled={pending || !c.eligible || t.members.length >= t.project.requirements.maxSize || !!busy} busy={busy === c.id} onClick={async () => {
            setBusy(c.id);
            setError('');
            try {
              await act(`/teams/${t.id}/invitations`, {
                userId: c.id
              }, `Invitation sent to ${c.name}.`);
            } catch (e) {
              setError(e.message);
            } finally {
              setBusy('');
            }
          }}>{pending ? 'Invitation pending' : 'Invite to team'}</Button></article>;
      })}{candidates?.length === 0 && <Empty title="You’ve found everyone available." icon={Users}>More candidates will appear as eligible students join or update their profiles.</Empty>}<p className="muted">Complementarity uses 70% incremental proficiency coverage, 20% additional role coverage, and 10% shared schedule. These weights are heuristics; they don’t guarantee team success.</p></div></Modal>;
}
export function ProjectEditor({
  modal,
  onClose,
  act
}) {
  const existing = modal.project;
  const [form, setForm] = useState(existing ? structuredClone(existing) : {
    title: '',
    description: '',
    category: 'Education',
    status: 'open',
    requirements: {
      skills: [{
        name: 'React',
        level: 3
      }],
      courses: [],
      roles: [],
      availability: [],
      minSize: 2,
      maxSize: 4,
      hours: 6,
      duration: '12 weeks',
      milestones: ['Research & discovery', 'Prototype review', 'Final presentation']
    }
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const change = (key, value) => setForm(f => ({
    ...f,
    [key]: value
  }));
  const req = (key, value) => setForm(f => ({
    ...f,
    requirements: {
      ...f.requirements,
      [key]: value
    }
  }));
  const r = form.requirements;
  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await act(existing ? `/projects/${existing.id}` : '/projects', form, existing ? 'Project updated.' : 'Your project is ready to discover.', existing ? 'PUT' : 'POST');
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return <Modal title={existing ? 'Shape your project' : 'Make room for a new idea.'} wide onClose={onClose}><form className="modal-body" onSubmit={submit}><Field label="Project title"><input required maxLength={160} value={form.title} onChange={e => change('title', e.target.value)} /></Field><Field label="The idea"><textarea required rows={4} maxLength={5000} value={form.description} onChange={e => change('description', e.target.value)} /></Field><div className="form-two-col"><Field label="Category"><select value={form.category} onChange={e => change('category', e.target.value)}>{['Education', 'Sustainability', 'Health', 'Community'].map(c => <option key={c}>{c}</option>)}</select></Field><Field label="Duration"><input required value={r.duration} onChange={e => req('duration', e.target.value)} maxLength={80} /></Field><Field label="Minimum members"><input type="number" required min={2} max={12} value={r.minSize} onChange={e => req('minSize', Number(e.target.value))} /></Field><Field label="Maximum members"><input type="number" required min={r.minSize} max={12} value={r.maxSize} onChange={e => req('maxSize', Number(e.target.value))} /></Field><Field label="Weekly hours"><input type="number" min={1} max={40} required value={r.hours} onChange={e => req('hours', Number(e.target.value))} /></Field>{existing && <Field label="Status"><select value={form.status} onChange={e => change('status', e.target.value)}><option value="open">Open</option><option value="closed">Closed</option></select></Field>}</div><div className="section-heading"><h3>Required skills</h3><Button type="button" onClick={() => req('skills', [...r.skills, {
          name: '',
          level: 3
        }])}><Plus size={15} />Add skill</Button></div>{r.skills.map((s, i) => <div className="requirement-row" key={i}><input required aria-label={`Required skill ${i + 1}`} placeholder="Skill name" value={s.name} onChange={e => req('skills', r.skills.map((x, j) => j === i ? {
          ...x,
          name: e.target.value
        } : x))} /><select aria-label={`Required level ${i + 1}`} value={s.level} onChange={e => req('skills', r.skills.map((x, j) => j === i ? {
          ...x,
          level: Number(e.target.value)
        } : x))}>{[1, 2, 3, 4, 5].map(n => <option value={n} key={n}>Level {n}</option>)}</select><button type="button" className="icon-button" disabled={r.skills.length === 1} aria-label={`Remove required skill ${i + 1}`} onClick={() => req('skills', r.skills.filter((_, j) => j !== i))}><X size={17} /></button></div>)}<div className="form-two-col"><CsvField label="Optional skills (level 3)" values={(r.optionalSkills || []).map(s => s.name)} onChange={v => req('optionalSkills', v.map(name => ({
          name,
          level: 3
        })))} /><CsvField label="Prerequisite courses" values={r.courses} onChange={v => req('courses', v)} placeholder="Web Development, Database Systems" /><CsvField label="Team roles" values={r.roles} onChange={v => req('roles', v)} placeholder="Designer, Backend developer" /><CsvField label="Suggested availability" values={r.availability} onChange={v => req('availability', v)} placeholder="Mon afternoon, Wed afternoon" /><CsvField label="Milestones" values={r.milestones} onChange={v => req('milestones', v)} placeholder="Research, Prototype, Evaluation" /></div>{error && <p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><Button className="primary" busy={busy}>{existing ? 'Save project' : 'Create project'}</Button><Button type="button" onClick={onClose}>Cancel</Button></div></form></Modal>;
}
