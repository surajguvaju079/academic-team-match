import { ProjectTools } from './operations.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { categoryIcons, colors, Badge, Empty, Button, PageTitle } from '../components/ui.jsx';
export function ProjectCard({
  project: p,
  setModal,
  compact = false,
  student = true
}) {
  const Icon = categoryIcons[p.category] || BookOpen;
  return <article className={`project-card ${compact ? 'compact' : ''}`}><div className={`project-visual ${colors[p.category] || 'peach'}`}><div className="project-pattern" /><Icon size={compact ? 30 : 42} strokeWidth={1.4} />{!compact && <Badge>{p.category}</Badge>}</div><div className="project-content"><div className="project-meta"><span>{p.category}</span>{student ? <Badge tone={p.fit.eligible ? 'green' : 'neutral'}>{p.fit.eligible ? <Sparkles size={12} /> : <ShieldCheck size={12} />} {p.fit.eligible ? `${p.fit.score}% fit` : 'Prerequisite needed'}</Badge> : <Badge tone="green">{p.status}</Badge>}</div><button className="project-title" onClick={() => setModal({
        type: 'project',
        project: p
      })}>{p.title}</button><p>{p.description}</p><div className="skill-chips">{p.requirements.skills.slice(0, compact ? 3 : 4).map(s => <span key={s.name}>{s.name}</span>)}{p.requirements.skills.length > (compact ? 3 : 4) && <span>+{p.requirements.skills.length - (compact ? 3 : 4)}</span>}</div><div className="project-card-footer"><span><Users size={14} />{p.requirements.minSize}–{p.requirements.maxSize} members</span><span><Clock3 size={14} />{p.requirements.duration}</span>{compact ? <button className="icon-button" onClick={() => setModal({
          type: 'project',
          project: p
        })} aria-label={`View ${p.title}`}><ChevronRight size={20} /></button> : <button className="text-button" onClick={() => setModal({
          type: 'project',
          project: p
        })}>Explore project <ChevronRight size={15} /></button>}</div></div></article>;
}
export function Projects({
  user,
  data,
  setModal,
  search,
  act
}) {
  const [category, setCategory] = useState('All projects'),
    [query, setQuery] = useState(''),
    [eligible, setEligible] = useState(false),
    [sort, setSort] = useState('fit');
  const isTeacher = user.role === 'teacher';
  const projects = data.projects.filter(p => (!isTeacher || p.teacher_id === user.id) && (category === 'All projects' || p.category === category) && (!eligible || p.fit.eligible) && `${p.title} ${p.description} ${p.requirements.skills.map(s => s.name).join(' ')}`.toLowerCase().includes((search || query).toLowerCase())).sort((a, b) => sort === 'fit' ? Number(b.fit.eligible) - Number(a.fit.eligible) || b.fit.score - a.fit.score : a.title.localeCompare(b.title));
  return <><PageTitle eyebrow={isTeacher ? 'IDEAS WORTH BUILDING' : 'FIND YOUR NEXT CHAPTER'} title={isTeacher ? 'Your project studio' : 'Small beginnings. Big possibilities.'} description={isTeacher ? 'Give students a meaningful challenge and a clear path forward.' : 'Explore meaningful projects, discover where you fit, and make your strengths count.'} action={isTeacher && <Button className="primary" onClick={() => setModal({
      type: 'edit-project'
    })}><Plus size={17} />Create project</Button>} /><div className="filter-tabs">{['All projects', 'Education', 'Sustainability', 'Health', 'Community'].map(c => <button key={c} className={category === c ? 'selected' : ''} onClick={() => setCategory(c)}>{c}{c === 'All projects' && <span>{data.projects.filter(p => !isTeacher || p.teacher_id === user.id).length}</span>}</button>)}</div><div className="filter-bar"><div className="input-with-icon"><Search size={18} /><input placeholder="Search by project, skill, or idea…" aria-label="Filter projects" value={search || query} onChange={e => setQuery(e.target.value)} disabled={!!search} /></div><div className="filter-options">{user.role === 'student' && <label className="checkbox-label"><input type="checkbox" checked={eligible} onChange={e => setEligible(e.target.checked)} />Eligible for me</label>}<span className="select-wrap"><SlidersHorizontal size={16} /><select aria-label="Sort projects" value={sort} onChange={e => setSort(e.target.value)}><option value="fit">Best fit first</option><option value="name">Project name</option></select><ChevronDown size={14} /></span></div></div><div className="results-label"><span>{projects.length} project{projects.length !== 1 ? 's' : ''} to {isTeacher ? 'manage' : 'explore'}</span><span><Sparkles size={14} /> Transparent matching. Real possibilities.</span></div><div className="projects-grid">{projects.map(p => <div key={p.id}><ProjectCard project={p} setModal={setModal} student={user.role === 'student'} />{isTeacher && <ProjectTools project={p} act={act} />}</div>)}</div>{!projects.length && <Empty title="A fresh start for your search" icon={Search}>Try another category or clear your filters to see more projects.</Empty>}</>;
}
