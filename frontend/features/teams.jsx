import { TeacherMilestones, TeamRoleAssignments } from './team-progress.jsx';
import { TeamControls, ReportForm } from './operations.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { pretty, dateLabel, Avatar, Badge, Empty, Button, PageTitle } from '../components/ui.jsx';
export function Coverage({
  report
}) {
  return <div className="coverage-report"><div className="coverage-summary"><div><strong>{report.threshold}%</strong><span>Skills meeting required levels</span></div><div><strong>{report.weighted}%</strong><span>Proficiency-weighted coverage</span></div></div><div className="coverage-skills">{report.skills.map(s => <div key={s.name}><span>{s.covered ? <CheckCircle2 size={16} /> : <Circle size={16} />}<strong>{s.name}</strong><small>Level {s.actual} / {s.level} required</small></span><div className={`progress-track ${s.covered ? 'covered' : ''}`}><span style={{
            width: `${Math.min(100, s.actual / s.level * 100)}%`
          }} /></div></div>)}</div><div className="role-coverage"><strong>Role coverage</strong><div className="skill-chips">{report.roles.map(r => <span className={r.covered ? 'covered' : ''} key={r.name}>{r.covered && <Check size={12} />} {r.name}</span>)}</div></div><div className="availability-line"><CalendarDays size={17} /><span>{report.sharedAvailability.length ? `Shared time: ${report.sharedAvailability.join(', ')}` : 'No common time recorded. Agree a shared schedule before starting.'}</span></div>{report.actions.length > 0 && <div className="gap-actions"><strong><Sparkles size={16} />Turn gaps into next steps</strong><a className="text-button" href="/teachers">Find guidance for these gaps</a>{report.actions.map((a, i) => <p key={i}>{a}</p>)}</div>}</div>;
}
export function Teams(ctx) {
  const {
    user,
    data,
    navigate,
    setModal,
    act
  } = ctx;
  const invitations = data.invitations.filter(i => i.status === 'pending');
  const [busy, setBusy] = useState('');
  const run = async (key, path, body, message) => {
    setBusy(key);
    try {
      await act(path, body, message);
    } catch {} finally {
      setBusy('');
    }
  };
  return <><PageTitle eyebrow="DIFFERENT STRENGTHS. SHARED AMBITION." title={user.role === 'student' ? 'Better, together.' : 'Help good teams become great.'} description={user.role === 'student' ? 'Build a team where everyone brings something valuable.' : 'Review team eligibility, complementary strengths, and the support they need.'} action={user.role === 'student' && !data.teams.length && <Button className="primary" onClick={() => navigate('projects')}><Plus size={17} />Find a project</Button>} />{invitations.length > 0 && <section className="panel invitation-panel"><h2>You’ve been invited</h2>{invitations.map(i => <div className="invitation-row" key={i.id}><div className="round-icon purple"><Mail size={22} /></div><div><strong>{i.team_name}</strong><p>{i.project_title}</p></div><div className="inline-actions"><Button busy={busy === i.id} className="primary" onClick={() => run(i.id, `/invitations/${i.id}/respond`, {
            action: 'accepted'
          }, 'You joined the team.')}>Accept</Button><Button disabled={!!busy} onClick={() => run(i.id, `/invitations/${i.id}/respond`, {
            action: 'rejected'
          }, 'Invitation declined.')}>Decline</Button></div></div>)}</section>}{!data.teams.length && <Empty title={user.role === 'student' ? 'Your people are out there.' : 'No teams to review yet.'} action={user.role === 'student' && <Button className="primary" onClick={() => navigate('projects')}>Explore projects</Button>}>{user.role === 'student' ? 'Choose a project to start your team, then find people whose strengths complement yours.' : 'Submitted teams will appear here with their skills, eligibility, and coverage report.'}</Empty>}{data.teams.map(t => <section className="panel team-panel" key={t.id}><div className="team-header"><div className="round-icon peach"><Users size={25} /></div><div><div className="title-with-badge"><h2>{t.name}</h2><Badge tone={t.status === 'approved' ? 'green' : t.status === 'submitted' ? 'purple' : 'peach'}>{pretty(t.status)}</Badge></div><p>{t.project.title} · {t.members.length} / {t.project.requirements.maxSize} members</p></div>{user.id === t.leader_id && t.status === 'forming' && <Button className="primary" onClick={() => setModal({
          type: 'candidates',
          team: t
        })}><Plus size={16} />Find teammates</Button>}</div>{t.feedback && <div className="feedback-note"><MessageSquare size={18} /><div><strong>Teacher feedback</strong><p>{t.feedback}</p></div></div>}<div className="team-columns"><div><h3>The people behind the project</h3><div className="member-list">{t.members.map((m, i) => <div className="member-row" key={m.id}><Avatar name={m.name} index={i} /><div><strong>{m.name} {m.id === t.leader_id && <Badge>Team lead</Badge>}</strong><p>{m.profile.roles?.join(' · ') || 'Role to be decided'}</p><small>{m.email}</small></div></div>)}</div>{t.invitations.filter(i => i.status === 'pending').length > 0 && <div className="pending-invitations"><h4>Waiting to hear back</h4>{t.invitations.filter(i => i.status === 'pending').map(i => <div key={i.id}><span>{i.recipient_name}</span>{user.id === t.leader_id ? <button className="text-button" onClick={() => run(i.id, `/invitations/${i.id}/withdraw`, {}, 'Invitation withdrawn.')}>Withdraw</button> : <Badge>Pending</Badge>}</div>)}</div>}<div className="team-facts"><span><Users size={16} />{t.project.requirements.minSize}–{t.project.requirements.maxSize} members required</span><span><Clock3 size={16} />{t.project.requirements.hours} hours / week</span><span><GraduationCap size={16} />{data.teachers.find(u => u.id === t.project.teacher_id)?.name || 'Project supervisor'}</span></div>{t.status === 'forming' && user.id === t.leader_id && <div className="submit-review"><p>Ready for a second pair of eyes? Your teacher will review the team and its remaining gaps.</p><Button busy={busy === t.id} className="dark" onClick={() => run(t.id, `/teams/${t.id}/submit`, {}, 'Your team has been submitted for review.')}>Submit for teacher review</Button></div>}{t.status === 'forming' && user.role === 'student' && user.id !== t.leader_id && <Button onClick={() => setModal({
            type: 'leave',
            team: t
          })}>Leave this team</Button>}{t.status === 'submitted' && user.role === 'teacher' && <div className="submit-review"><p>Check the team’s prerequisites, skill coverage, and schedule before deciding. Skill gaps are advisory and can be addressed with guidance.</p><Button className="primary" onClick={() => setModal({
              type: 'review',
              team: t
            })}>Review this team</Button></div>}</div><div><h3>Stronger by design</h3><Coverage report={t.coverage} /></div></div>{t.status === 'approved' && <div className="milestone-section"><div className="section-heading"><h3>The road ahead</h3><span>{t.milestones.filter(m => m.status === 'completed').length}/{t.milestones.length} milestones complete</span></div><div className="milestone-grid">{t.milestones.map((m, i) => <button key={m.id} className={`milestone-card ${m.status}`} onClick={() => setModal({
            type: 'milestone',
            milestone: m
          })}><span className="milestone-top">{m.status === 'completed' ? <CheckCircle2 size={22} /> : <Target size={22} />}<Badge>{pretty(m.status)}</Badge></span><strong>{m.title}</strong><small>Due {dateLabel(m.due_at)} {m.status!=='completed'&&new Date(m.due_at)<new Date()&&<Badge tone="peach">Overdue</Badge>}</small>{m.note && <p>{m.note}</p>}<span className="text-button">Update check-in <Pencil size={13} /></span></button>)}</div></div>}</section>)}{data.teams.map(t => <React.Fragment key={t.id}><TeacherMilestones team={t} user={user} refresh={ctx.refresh} flash={ctx.flash} /><TeamRoleAssignments team={t} user={user} refresh={ctx.refresh} flash={ctx.flash} /><TeamControls team={t} user={user} flash={ctx.flash} refresh={ctx.refresh} /><ReportForm targetType="team" targetId={t.id} flash={ctx.flash} /></React.Fragment>)}</>;
}
