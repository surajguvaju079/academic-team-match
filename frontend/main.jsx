import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import './styles.css';
async function api(path, {
  method = 'GET',
  body
} = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json'
    },
    ...(body ? {
      body: JSON.stringify(body)
    } : {})
  });
  const data = await response.json().catch(() => ({
    error: 'The server could not be reached. Please try again.'
  }));
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}
const initials = name => name.split(' ').filter(n => n !== 'Dr.').map(n => n[0]).slice(0, 2).join('');
const pretty = value => value.replaceAll('_', ' ');
const dateLabel = value => new Date(value).toLocaleDateString(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
});
const categoryIcons = {
  Education: BookOpen,
  Sustainability: Leaf,
  Health: HeartPulse,
  Community: Globe2
};
const colors = {
  Education: 'peach',
  Sustainability: 'green',
  Health: 'purple',
  Community: 'blue'
};
function Avatar({
  name,
  size = '',
  index = 0
}) {
  return <span className={`avatar avatar-${index % 5} ${size}`} aria-label={name}>{initials(name)}</span>;
}
function Badge({
  children,
  tone = ''
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
function Empty({
  icon: Icon = Users,
  title,
  children,
  action
}) {
  return <div className="empty"><span className="empty-icon"><Icon size={30} /></span><h3>{title}</h3><p>{children}</p>{action}</div>;
}
function Modal({
  title,
  children,
  onClose,
  wide = false
}) {
  const ref = useRef(null),
    closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    dialog?.focus();
    const listener = e => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab') {
        const all = [...dialog.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]')].filter(n => !n.disabled);
        const first = all[0],
          last = all[all.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', listener);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', listener);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, []);
  return <div className="modal-backdrop" onClick={e => {
    if (e.target === e.currentTarget) onClose();
  }}><section className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabIndex={-1} ref={ref}><div className="modal-head"><h2 id="dialog-title">{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={21} /></button></div>{children}</section></div>;
}
function Field({
  label,
  children,
  hint
}) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
function Button({
  children,
  busy,
  className = '',
  ...props
}) {
  return <button {...props} className={`button ${className}`} disabled={busy || props.disabled}>{busy ? <span className="spinner" /> : null}{children}</button>;
}
function Login({
  onLogin
}) {
  const [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [name, setName] = useState('');
  const submit = async (e, demoEmail) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api(`/auth/${register && !demoEmail ? 'register' : 'login'}`, {
        method: 'POST',
        body: {
          name,
          email: demoEmail || email,
          password: demoEmail ? 'TeamMatch2026!' : password
        }
      });
      onLogin(data.user);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return <div className="login-page"><div className="login-story"><Logo /><div className="login-copy"><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h1>Big ideas.<br />Different strengths.<br /><em>Better together.</em></h1><p>Find a project that excites you and the people who help you bring it to life.</p><TeamArt large /><div className="login-foot"><ShieldCheck size={18} /> Designed for students. Guided by educators.</div></div></div><div className="login-form-wrap"><div className="login-form"><Badge tone="green"><span className="live-dot" /> A space to do your best work</Badge><h2>{register ? 'Make room for possibility.' : 'Welcome to TeamMatch.'}</h2><p>{register ? 'Create your student account and find where you fit.' : 'Your skills have a place. Let’s find it.'}</p><form onSubmit={submit}>{register && <Field label="Full name"><input required value={name} onChange={e => setName(e.target.value)} autoComplete="name" maxLength={120} /></Field>}<Field label="Email address"><input type="email" required placeholder="you@university.edu" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></Field><Field label="Password" hint={register ? 'At least 10 characters.' : null}><input required type="password" minLength={register ? 10 : 1} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} autoComplete={register ? 'new-password' : 'current-password'} /></Field>{error && <p className="form-error" role="alert">{error}</p>}<Button busy={busy} className="primary full">{register ? 'Create account' : 'Sign in'}</Button></form><p className="auth-switch">{register ? 'Already have an account?' : 'New around here?'} <button onClick={() => {
            setRegister(!register);
            setError('');
          }}>{register ? 'Sign in' : 'Create an account'}</button></p><div className="demo-divider"><span>EXPLORE WITH A DEMO ACCOUNT</span></div><div className="demo-accounts">{[['Tanisha Thapa', 'Student', 'tanisha'], ['Dr. Maya Shrestha', 'Teacher', 'maya'], ['Alex Morgan', 'Administrator', 'admin']].map(([name, role, key], i) => <button key={key} onClick={e => submit(e, `${key}@demo.teammatch.test`)} disabled={busy}><Avatar name={name} index={i} /><span><strong>{role}</strong><small>{name}</small></span><ChevronRight size={16} /></button>)}</div><p className="demo-note">Demo accounts use fictional data and a shared demo password.<br />You can also sign in as Aarav or Priya to test invitations.</p></div></div></div>;
}
function Logo() {
  return <div className="logo"><span className="logo-mark"><i /><i /><i /><i /></span><span>Team<span className="logo-light">Match</span><small>ACADEMIC COLLABORATION</small></span></div>;
}
function TeamArt({
  large = false
}) {
  return <div className={`team-art ${large ? 'large' : ''}`} aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-line line-one" /><div className="orbit-line line-two" /><div className="art-center"><Layers3 size={large ? 44 : 31} /></div><span className="art-person person-one">TT</span><span className="art-person person-two">AS</span><span className="art-person person-three">PP</span><span className="art-spark"><Sparkles size={23} /></span><span className="art-label"><Check size={13} /> A better fit</span><span className="art-dot dot-one" /><span className="art-dot dot-two" /></div>;
}
function App() {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [page, setPage] = useState('overview'),
    [data, setData] = useState({
      projects: [],
      teams: [],
      teachers: [],
      guidance: [],
      notifications: [],
      invitations: [],
      users: [],
      audit: []
    }),
    [modal, setModal] = useState(null),
    [toast, setToast] = useState(null),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(''),
    [loadError, setLoadError] = useState('');
  const timer = useRef();
  const flash = (message, type = 'success') => {
    setToast({
      message,
      type
    });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 5500);
  };
  const refresh = async (current = user) => {
    if (!current) return;
    const paths = {
      projects: '/projects',
      teams: '/teams',
      teachers: '/teachers',
      guidance: '/guidance',
      notifications: '/notifications',
      invitations: '/invitations',
      ...(current.role === 'admin' ? {
        users: '/admin/users',
        audit: '/admin/audit'
      } : {})
    };
    const results = await Promise.all(Object.entries(paths).map(async ([key, path]) => [key, await api(path)]));
    setData(Object.fromEntries(results));
    setLoadError('');
  };
  useEffect(() => {
    api('/auth/me').then(({
      user
    }) => setUser(user)).catch(() => {}).finally(() => setLoading(false));
    return () => clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (user) refresh(user).catch(e => setLoadError(e.message));
  }, [user, page]);
  useEffect(() => {
    if (!user) return;
    const update = () => refresh(user).catch(e => setLoadError(e.message));
    window.addEventListener('focus', update);
    return () => window.removeEventListener('focus', update);
  }, [user]);
  const act = async (path, body, success = 'Saved successfully.', method = 'POST') => {
    try {
      const result = await api(path, {
        method,
        body
      });
      await refresh();
      flash(success);
      return result;
    } catch (e) {
      flash(e.message, 'error');
      throw e;
    }
  };
  const navigate = next => {
    setPage(next);
    setMobile(false);
    setSearch('');
  };
  const logout = async () => {
    try {
      await api('/auth/logout', {
        method: 'POST'
      });
      setUser(null);
      setModal(null);
      setPage('overview');
      setData({
        projects: [],
        teams: [],
        teachers: [],
        guidance: [],
        notifications: [],
        invitations: [],
        users: [],
        audit: []
      });
    } catch (e) {
      flash(e.message, 'error');
    }
  };
  if (loading) return <div className="boot"><Logo /><span className="spinner" />Finding your space…</div>;
  if (!user) return <Login onLogin={setUser} />;
  const unread = data.notifications.filter(n => !n.seen).length;
  const nav = [['overview', 'Overview', LayoutDashboard], ['projects', user.role === 'teacher' ? 'Project studio' : 'Explore projects', Compass], ['teams', user.role === 'student' ? 'My team' : 'Team reviews', Users], ['teachers', 'Find a mentor', GraduationCap], ['guidance', 'Guidance & messages', MessageSquare], ['profile', 'My profile', UserRound], ...(user.role === 'admin' ? [['admin', 'Administration', ShieldCheck]] : [])];
  const context = {
    user,
    data,
    navigate,
    setModal,
    act,
    flash,
    refresh
  };
  return <div className="app-shell">{mobile && <div className="mobile-overlay" onClick={() => setMobile(false)} />}<aside className={`sidebar ${mobile ? 'open' : ''}`}><Logo /><div className="workspace-label">YOUR WORKSPACE</div><nav>{nav.map(([key, label, Icon]) => <button key={key} className={page === key ? 'active' : ''} onClick={() => navigate(key)}><Icon size={19} /><span>{label}</span>{key === 'guidance' && data.guidance.filter(g => g.status === 'pending' && g.teacher_id === user.id).length > 0 && <span className="nav-count">{data.guidance.filter(g => g.status === 'pending').length}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-note"><span className="note-icon"><Sparkles size={19} /></span><strong>Great work starts<br />with a great team.</strong><p>Different skills.<br />Shared possibilities.</p><button onClick={() => setModal({
            type: 'help'
          })}>How TeamMatch works <CircleHelp size={15} /></button></div><div className="sidebar-user"><Avatar name={user.name} /><span><strong>{user.name}</strong><small>{user.role === 'student' ? 'Student workspace' : user.role === 'teacher' ? 'Teacher workspace' : 'Administration'}</small></span><button className="icon-button" onClick={logout} aria-label="Sign out"><LogOut size={17} /></button></div></div></aside><div className="main-shell"><header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobile(true)}><Menu /></button><div className="breadcrumb">Workspace <ChevronRight size={14} /><strong>{nav.find(n => n[0] === page)?.[1]}</strong></div><div className="topbar-actions"><form className="global-search" onSubmit={e => {
            e.preventDefault();
            setPage('projects');
          }}><Search size={16} /><input aria-label="Search projects" placeholder="Search projects…" value={search} onChange={e => setSearch(e.target.value)} /><kbd>↵</kbd></form><button className="notification-button icon-button" aria-label={`Notifications, ${unread} unread`} onClick={() => setModal({
            type: 'notifications'
          })}><Bell size={20} />{unread > 0 && <i />}</button><span className="header-separator" /><Avatar name={user.name} size="small" /></div></header><main>{loadError && <div className="error-banner" role="alert"><AlertCircle size={19} />{loadError}<button onClick={() => refresh().catch(e => setLoadError(e.message))}>Retry</button></div>}{page === 'overview' && <Overview {...context} />} {page === 'projects' && <Projects {...context} search={search} />} {page === 'teams' && <Teams {...context} />} {page === 'teachers' && <Teachers {...context} />} {page === 'guidance' && <Guidance {...context} />} {page === 'profile' && <Profile user={user} setUser={setUser} flash={flash} />} {page === 'admin' && <Admin {...context} />}<footer className="page-footer"><span>Academic TeamMatch</span><span>Built on individual strengths. Made for shared success.</span><span className="synthetic-label">Synthetic demo data</span></footer></main></div>{toast && <div className={`toast ${toast.type}`} role="status">{toast.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}<span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={17} /></button></div>}{modal && <AppModal {...context} modal={modal} onClose={() => setModal(null)} />}</div>;
}
function PageTitle({
  eyebrow,
  title,
  description,
  action
}) {
  return <div className="page-title"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
function Overview(ctx) {
  const {
    user,
    data,
    navigate,
    setModal
  } = ctx;
  const student = user.role === 'student';
  const recommended = data.projects.filter(p => p.status === 'open').sort((a, b) => Number(b.fit.eligible) - Number(a.fit.eligible) || b.fit.score - a.fit.score).slice(0, 3);
  const profile = user.profile;
  const fields = [profile.skills?.length, profile.courses?.length, profile.interests?.length, profile.roles?.length, profile.availability?.length, profile.bio?.length];
  const completion = Math.round(fields.filter(Boolean).length / fields.length * 100);
  const pending = data.invitations.filter(i => i.status === 'pending');
  return <><PageTitle eyebrow="A LITTLE DIRECTION. A LOT OF POSSIBILITY." title={`Hello, ${user.name.replace('Dr. ', '').split(' ')[0]}`} description={student ? 'Good things happen when the right people come together.' : user.role === 'teacher' ? 'Help promising ideas become meaningful student projects.' : 'Keep your academic community connected and supported.'} action={<div className="today"><CalendarDays size={16} />{new Date().toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      })}</div>} /><section className="hero-card"><div className="hero-copy"><span className="hero-tag"><span /> YOUR NEXT GREAT COLLABORATION</span><h2>{student ? <>Find your people.<br />Build your <em>possibility.</em></> : <>A little guidance.<br />A world of <em>possibility.</em></>}</h2><p>{student ? 'Discover projects that fit your strengths. Connect with teammates who bring something different.' : 'Create purposeful projects, build balanced teams, and guide students toward their next breakthrough.'}</p><Button className="dark" onClick={() => navigate('projects')}><Compass size={17} />{student ? 'Discover your next project' : 'Open project studio'}</Button><span className="hero-caption">Individual strengths. Collective impact.</span></div><TeamArt /></section><section className="stats-grid" aria-label="Workspace statistics">{[[Compass, student ? 'Projects to explore' : 'Open projects', data.projects.filter(p => p.status === 'open').length, 'Find something meaningful', 'peach'], [Users, student ? 'Your team' : 'Teams to review', student ? data.teams.length : data.teams.filter(t => t.status === 'submitted').length, student ? data.teams[0]?.name || 'Your people are out there' : 'Support their next step', 'purple'], [GraduationCap, 'Academic mentors', data.teachers.length, 'A little expert guidance', 'green'], [student ? UserRound : MessageSquare, student ? 'Profile strength' : 'Guidance requests', student ? `${completion}%` : data.guidance.filter(g => g.status === 'pending').length, student ? 'Make your strengths visible' : 'Conversations that count', 'blue']].map(([Icon, label, value, caption, color], i) => <button className="stat-card" key={label} onClick={() => navigate(['projects', 'teams', 'teachers', student ? 'profile' : 'guidance'][i])}><div><span className={`stat-icon ${color}`}><Icon size={20} /></span><span className="stat-label">{label}</span></div><strong>{value}</strong><small>{caption}</small></button>)}</section><div className="overview-columns"><section className="recommend-section"><div className="section-heading"><div><span className="eyebrow">A PLACE TO PUT YOUR STRENGTHS</span><h2>{student ? 'Projects for your next chapter' : 'Discover what’s possible'}</h2></div><button className="text-button" onClick={() => navigate('projects')}>View all projects <ChevronRight size={16} /></button></div><div className="project-list">{recommended.map(p => <ProjectCard key={p.id} project={p} setModal={setModal} compact student={student} />)}{!recommended.length && <Empty title="Your next idea belongs here" icon={Compass}>Create a project or check back for new opportunities.</Empty>}</div><div className="explain-note"><Sparkles size={17} /><p><strong>Made to fit, explained clearly.</strong> Recommendations consider your skills, interests, availability, and academic prerequisites. Your choices stay yours.</p></div></section><aside className="overview-right"><section className="next-step-card"><div className="section-heading"><h3>Your next steps</h3><span className="step-number">{student ? '01' : '02'}</span></div><div className="checklist-item"><span className={completion === 100 ? 'check-icon' : 'empty-check'}>{completion === 100 ? <Check size={14} /> : <UserRound size={14} />}</span><div><strong>{student ? 'Make it feel like you' : 'Share your expertise'}</strong><p>{student ? 'A complete profile makes better connections.' : 'Let students know how you can help.'}</p><div className="progress-track"><span style={{
                  width: `${completion}%`
                }} /></div><button className="text-button" onClick={() => navigate('profile')}>{completion === 100 ? 'Review your profile' : 'Complete your profile'} <ChevronRight size={14} /></button></div></div><div className="checklist-item"><span className="empty-check"><Users size={14} /></span><div><strong>{student ? 'Find your complementary people' : 'Review a team'}</strong><p>{student ? 'Look for different strengths and shared goals.' : 'Check coverage and help close the gaps.'}</p><button className="text-button" onClick={() => navigate('teams')}>{student ? 'Build your team' : 'Open team reviews'} <ChevronRight size={14} /></button></div></div></section><section className="activity-card"><div className="section-heading"><h3>Around your workspace</h3><span className="activity-dot" /></div>{data.notifications.slice(0, 3).map(n => <div className="activity-item" key={n.id}><span><Bell size={15} /></span><div><p>{n.body}</p><small>{dateLabel(n.created_at)}</small></div></div>)}{!data.notifications.length && <p className="muted">You’re all caught up. New activity will appear here.</p>}{pending.length > 0 && <button className="text-button" onClick={() => navigate('teams')}>{pending.length} team invitation{pending.length > 1 ? 's' : ''} waiting <ChevronRight size={14} /></button>}</section><div className="quote-card"><span>“</span><p>Great things are done by a series of small things brought together.</p><small>MAKE YOUR NEXT SMALL THING COUNT.</small></div></aside></div></>;
}
function ProjectCard({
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
function Projects({
  user,
  data,
  setModal,
  search
}) {
  const [category, setCategory] = useState('All projects'),
    [query, setQuery] = useState(''),
    [eligible, setEligible] = useState(false),
    [sort, setSort] = useState('fit');
  const isTeacher = user.role === 'teacher';
  const projects = data.projects.filter(p => (!isTeacher || p.teacher_id === user.id) && (category === 'All projects' || p.category === category) && (!eligible || p.fit.eligible) && `${p.title} ${p.description} ${p.requirements.skills.map(s => s.name).join(' ')}`.toLowerCase().includes((search || query).toLowerCase())).sort((a, b) => sort === 'fit' ? Number(b.fit.eligible) - Number(a.fit.eligible) || b.fit.score - a.fit.score : a.title.localeCompare(b.title));
  return <><PageTitle eyebrow={isTeacher ? 'IDEAS WORTH BUILDING' : 'FIND YOUR NEXT CHAPTER'} title={isTeacher ? 'Your project studio' : 'Small beginnings. Big possibilities.'} description={isTeacher ? 'Give students a meaningful challenge and a clear path forward.' : 'Explore meaningful projects, discover where you fit, and make your strengths count.'} action={isTeacher && <Button className="primary" onClick={() => setModal({
      type: 'edit-project'
    })}><Plus size={17} />Create project</Button>} /><div className="filter-tabs">{['All projects', 'Education', 'Sustainability', 'Health', 'Community'].map(c => <button key={c} className={category === c ? 'selected' : ''} onClick={() => setCategory(c)}>{c}{c === 'All projects' && <span>{data.projects.filter(p => !isTeacher || p.teacher_id === user.id).length}</span>}</button>)}</div><div className="filter-bar"><div className="input-with-icon"><Search size={18} /><input placeholder="Search by project, skill, or idea…" aria-label="Filter projects" value={search || query} onChange={e => setQuery(e.target.value)} disabled={!!search} /></div><div className="filter-options">{user.role === 'student' && <label className="checkbox-label"><input type="checkbox" checked={eligible} onChange={e => setEligible(e.target.checked)} />Eligible for me</label>}<span className="select-wrap"><SlidersHorizontal size={16} /><select aria-label="Sort projects" value={sort} onChange={e => setSort(e.target.value)}><option value="fit">Best fit first</option><option value="name">Project name</option></select><ChevronDown size={14} /></span></div></div><div className="results-label"><span>{projects.length} project{projects.length !== 1 ? 's' : ''} to {isTeacher ? 'manage' : 'explore'}</span><span><Sparkles size={14} /> Transparent matching. Real possibilities.</span></div><div className="projects-grid">{projects.map(p => <ProjectCard key={p.id} project={p} setModal={setModal} student={user.role === 'student'} />)}</div>{!projects.length && <Empty title="A fresh start for your search" icon={Search}>Try another category or clear your filters to see more projects.</Empty>}</>;
}
function Coverage({
  report
}) {
  return <div className="coverage-report"><div className="coverage-summary"><div><strong>{report.threshold}%</strong><span>Skills meeting required levels</span></div><div><strong>{report.weighted}%</strong><span>Proficiency-weighted coverage</span></div></div><div className="coverage-skills">{report.skills.map(s => <div key={s.name}><span>{s.covered ? <CheckCircle2 size={16} /> : <Circle size={16} />}<strong>{s.name}</strong><small>Level {s.actual} / {s.level} required</small></span><div className={`progress-track ${s.covered ? 'covered' : ''}`}><span style={{
            width: `${Math.min(100, s.actual / s.level * 100)}%`
          }} /></div></div>)}</div><div className="role-coverage"><strong>Role coverage</strong><div className="skill-chips">{report.roles.map(r => <span className={r.covered ? 'covered' : ''} key={r.name}>{r.covered && <Check size={12} />} {r.name}</span>)}</div></div><div className="availability-line"><CalendarDays size={17} /><span>{report.sharedAvailability.length ? `Shared time: ${report.sharedAvailability.join(', ')}` : 'No common time recorded. Agree a shared schedule before starting.'}</span></div>{report.actions.length > 0 && <div className="gap-actions"><strong><Sparkles size={16} />Turn gaps into next steps</strong>{report.actions.map((a, i) => <p key={i}>{a}</p>)}</div>}</div>;
}
function Teams(ctx) {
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
          })}><span className="milestone-top">{m.status === 'completed' ? <CheckCircle2 size={22} /> : <Target size={22} />}<Badge>{pretty(m.status)}</Badge></span><strong>{m.title}</strong><small>Due {dateLabel(m.due_at)}</small>{m.note && <p>{m.note}</p>}<span className="text-button">Update check-in <Pencil size={13} /></span></button>)}</div></div>}</section>)}</>;
}
function Teachers({
  user,
  data,
  setModal
}) {
  const [query, setQuery] = useState('');
  const teachers = data.teachers.filter(t => `${t.name} ${t.profile.expertise?.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageTitle eyebrow="A LITTLE GUIDANCE GOES A LONG WAY" title="Good ideas deserve good guidance." description="Connect with educators who understand your interests and can help you take the next step." /><div className="filter-bar"><div className="input-with-icon"><Search size={18} /><input aria-label="Search mentors" placeholder="Search mentors or areas of expertise…" value={query} onChange={e => setQuery(e.target.value)} /></div><span className="muted">Matched by shared topics and availability</span></div><div className="mentor-grid">{teachers.map((t, i) => <article className="mentor-card" key={t.id}><div className={`mentor-top ${i % 2 ? 'purple' : 'green'}`}><div className="mentor-pattern" /></div><Avatar name={t.name} index={i + 2} size="large" /><div className="mentor-content"><h2>{t.name}</h2><span className="mentor-title">{t.profile.headline}</span><p>{t.profile.bio}</p><div className="skill-chips">{t.profile.expertise?.map(e => <span key={e}>{e}</span>)}</div><div className="mentor-details"><span><CalendarDays size={16} />{t.profile.availability?.join(', ') || 'Ask about availability'}</span>{t.sharedTopics.length > 0 && <span className="shared"><Sparkles size={16} />{t.sharedTopics.length} shared interest{t.sharedTopics.length > 1 ? 's' : ''}: {t.sharedTopics.join(', ')}</span>}</div>{user.role === 'student' && <Button className="full" onClick={() => setModal({
            type: 'guidance',
            teacher: t
          })}><MessageSquare size={16} />Request guidance</Button>}</div></article>)}</div>{!teachers.length && <Empty title="No mentors found" icon={GraduationCap}>Try another name or area of expertise.</Empty>}<div className="privacy-note"><ShieldCheck size={20} /><p><strong>A connection on your terms.</strong> Contact details and messaging become available after a mentor accepts your request. Recommendations don’t guarantee supervision.</p></div></>;
}
function Guidance({
  user,
  data,
  setModal,
  act
}) {
  const [selected, setSelected] = useState(null),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const current = data.guidance.find(g => g.id === selected) || data.guidance[0];
  const send = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      await act(`/guidance/${current.id}/messages`, {
        body: message
      }, 'Message sent.');
      setMessage('');
    } catch {} finally {
      setBusy(false);
    }
  };
  const respond = async action => {
    setBusy(true);
    try {
      await act(`/guidance/${current.id}/respond`, {
        action
      }, `Request ${action}.`);
    } catch {} finally {
      setBusy(false);
    }
  };
  return <><PageTitle eyebrow="KEEP THE CONVERSATION GOING" title="A space for your next question." description="Thoughtful guidance, useful conversations, and time to work things through." />{!data.guidance.length ? <Empty title="Every connection starts with a question." icon={MessageSquare}>Find a mentor and send a guidance request. Your conversations and meeting proposals will appear here.</Empty> : <div className="messaging-layout"><aside className="conversation-list"><h3>Your conversations <Badge>{data.guidance.length}</Badge></h3>{data.guidance.map(g => <button key={g.id} className={current?.id === g.id ? 'selected' : ''} onClick={() => setSelected(g.id)}><Avatar name={user.role === 'student' ? g.teacher_name : g.student_name} index={2} /><span><strong>{user.role === 'student' ? g.teacher_name : g.student_name}</strong><small>{g.topic}</small><Badge tone={g.status === 'accepted' ? 'green' : ''}>{g.status}</Badge></span></button>)}</aside><section className="conversation"><div className="conversation-head"><div><h2>{current.topic}</h2><p>With {user.role === 'student' ? current.teacher_name : current.student_name}</p></div><Badge tone={current.status === 'accepted' ? 'green' : ''}>{current.status}</Badge></div><div className="conversation-body"><div className="request-bubble"><span className="eyebrow">GUIDANCE REQUEST · {dateLabel(current.created_at)}</span><p>{current.body}</p></div>{current.status === 'pending' && <div className="conversation-notice"><ShieldCheck size={22} /><p>{user.role === 'teacher' ? 'Accept this request to open messaging and share your contact details with this student.' : 'Your request is with the mentor. Messaging and meeting proposals open after acceptance.'}</p>{user.role === 'teacher' && <div className="inline-actions"><Button busy={busy} className="primary" onClick={() => respond('accepted')}>Accept request</Button><Button disabled={busy} onClick={() => respond('rejected')}>Decline</Button></div>}</div>}{current.status === 'rejected' && <div className="conversation-notice">This request was declined. You can connect with another mentor through Find a mentor.</div>}{current.status === 'accepted' && <><div className="contact-strip"><Mail size={15} /><a href={`mailto:${current.contact?.email}`}>{current.contact?.email}</a><button className="text-button" onClick={() => setModal({
                type: 'meeting',
                guidance: current
              })}><CalendarDays size={15} />Propose a meeting</button></div>{current.messages.map(m => <div key={m.id} className={`chat-bubble ${m.sender_id === user.id ? 'own' : ''}`}><small>{m.sender_name} · {new Date(m.created_at).toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit'
                })}</small><p>{m.body}</p></div>)}{current.meetings.map(m => <div className="meeting-card" key={m.id}><CalendarDays size={23} /><div><strong>{new Date(m.starts_at).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short'
                  })}</strong><p>{m.duration} minutes · {Intl.DateTimeFormat().resolvedOptions().timeZone} · <Badge>{m.status}</Badge></p></div>{m.status === 'pending' && m.proposer_id !== user.id && <div className="inline-actions"><Button onClick={() => act(`/meetings/${m.id}/respond`, {
                  action: 'accepted'
                }, 'Meeting accepted.').catch(() => {})}>Accept</Button><Button onClick={() => act(`/meetings/${m.id}/respond`, {
                  action: 'rejected'
                }, 'Meeting declined.').catch(() => {})}>Decline</Button></div>}</div>)}</>}</div>{current.status === 'accepted' && <form className="message-form" onSubmit={send}><input required maxLength={3000} aria-label="Message" placeholder="Share a question, idea, or update…" value={message} onChange={e => setMessage(e.target.value)} /><Button busy={busy} className="primary" aria-label="Send message"><Send size={18} /></Button></form>}</section></div>}</>;
}
function Profile({
  user,
  setUser,
  flash
}) {
  const [profile, setProfile] = useState(() => structuredClone(user.profile)),
    [busy, setBusy] = useState(false);
  const change = (key, value) => setProfile(p => ({
    ...p,
    [key]: value
  }));
  const submit = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await api('/profile', {
        method: 'PUT',
        body: profile
      });
      setUser(result.user);
      flash('Your profile is ready for new possibilities.');
    } catch (e) {
      flash(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return <><PageTitle eyebrow="LET YOUR STRENGTHS SPEAK" title="There’s a place for what you bring." description="Share what you know, what you’re curious about, and when you can make things happen." /><form onSubmit={submit} className="profile-layout"><aside className="panel profile-summary"><Avatar name={user.name} size="extra-large" /><h2>{user.name}</h2><Badge tone="green">{user.role} · {user.status}</Badge><p>{user.email}</p><div className="profile-summary-note"><ShieldCheck size={21} /><p>Your email is shared with accepted teammates and guidance connections.</p></div><div className="profile-summary-note"><Sparkles size={21} /><p>Missing information stays unknown in your recommendations. Add it to see a more useful fit.</p></div></aside><div className="profile-sections"><section className="panel"><div className="section-heading"><h2>A little about you</h2><UserRound size={21} /></div><Field label="Academic headline"><input value={profile.headline || ''} maxLength={160} placeholder="Computer Science · Year 3" onChange={e => change('headline', e.target.value)} /></Field><Field label="Bio"><textarea rows={3} value={profile.bio || ''} maxLength={2000} placeholder="What do you enjoy building or exploring?" onChange={e => change('bio', e.target.value)} /></Field><Field label="Learning goals"><textarea rows={2} value={profile.goals || ''} maxLength={1000} placeholder="What would you like to learn with your next team?" onChange={e => change('goals', e.target.value)} /></Field></section><section className="panel"><div className="section-heading"><div><h2>Your toolkit</h2><p>Levels: 1 beginner · 2 developing · 3 proficient · 4 advanced · 5 expert</p></div><Button type="button" onClick={() => change('skills', [...(profile.skills || []), {
              name: '',
              level: 1,
              evidence: ''
            }])}><Plus size={15} />Add skill</Button></div><div className="skills-editor">{profile.skills?.map((s, i) => <div className="skill-editor-row" key={i}><Field label="Skill"><input required aria-label={`Skill ${i + 1} name`} value={s.name} maxLength={80} onChange={e => change('skills', profile.skills.map((x, j) => j === i ? {
                  ...x,
                  name: e.target.value
                } : x))} /></Field><Field label="Level"><select aria-label={`Skill ${i + 1} level`} value={s.level} onChange={e => change('skills', profile.skills.map((x, j) => j === i ? {
                  ...x,
                  level: Number(e.target.value)
                } : x))}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></Field><Field label="Evidence or portfolio reference"><input aria-label={`Skill ${i + 1} evidence`} value={s.evidence || ''} maxLength={500} placeholder="Coursework, project, or portfolio link" onChange={e => change('skills', profile.skills.map((x, j) => j === i ? {
                  ...x,
                  evidence: e.target.value
                } : x))} /></Field><button type="button" className="icon-button" aria-label={`Remove skill ${i + 1}`} onClick={() => change('skills', profile.skills.filter((_, j) => i !== j))}><X size={18} /></button></div>)}</div>{!profile.skills?.length && <p className="muted">Add your first skill to make your strengths visible.</p>}<p className="muted">Skills and evidence are self-reported. They are not independently verified.</p></section><section className="panel"><h2>Your direction</h2><div className="form-two-col"><CsvField label="Completed courses" values={profile.courses} onChange={v => change('courses', v)} placeholder="Web Development, Database Systems" /><CsvField label="Interests" values={profile.interests} onChange={v => change('interests', v)} placeholder="Education, Sustainability" /><CsvField label="Preferred roles" values={profile.roles} onChange={v => change('roles', v)} placeholder="Designer, Frontend developer" />{user.role === 'teacher' && <CsvField label="Areas of expertise" values={profile.expertise} onChange={v => change('expertise', v)} placeholder="Web development, Research" />}</div><Field label="Weekly availability" hint="Select the recurring times you can reliably meet. All times follow your institution’s local time."><div className="availability-grid">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(day => <div key={day}><strong>{day}</strong>{['morning', 'afternoon'].map(time => {
                  const slot = `${day} ${time}`;
                  return <button type="button" key={slot} className={profile.availability?.includes(slot) ? 'selected' : ''} onClick={() => change('availability', profile.availability?.includes(slot) ? profile.availability.filter(s => s !== slot) : [...(profile.availability || []), slot])} aria-pressed={profile.availability?.includes(slot)}>{time}{profile.availability?.includes(slot) && <Check size={12} />}</button>;
                })}</div>)}</div></Field></section><div className="profile-save"><span><ShieldCheck size={16} />Your profile stays in your academic workspace.</span><Button busy={busy} className="primary">Save profile</Button></div></div></form></>;
}
function CsvField({
  label,
  values,
  onChange,
  placeholder
}) {
  const [value, setValue] = useState((values || []).join(', '));
  return <Field label={label} hint="Separate each item with a comma."><input value={value} placeholder={placeholder} onChange={e => {
      setValue(e.target.value);
      onChange(e.target.value.split(',').map(s => s.trim()).filter(Boolean));
    }} /></Field>;
}
function Admin({
  user,
  data,
  act
}) {
  const [tab, setTab] = useState('accounts');
  return <><PageTitle eyebrow="A WELL-SUPPORTED COMMUNITY" title="Keep good collaboration possible." description="Verify accounts, manage access, and review an auditable history of important changes." /><div className="filter-tabs">{['accounts', 'audit history'].map(t => <button className={tab === t ? 'selected' : ''} key={t} onClick={() => setTab(t)}>{t === 'accounts' ? 'Accounts' : 'Audit history'}</button>)}</div><div className="panel table-panel"><div className="table-scroll">{tab === 'accounts' ? <table><thead><tr><th>Person</th><th>Role</th><th>Status</th><th>Moderation</th></tr></thead><tbody>{data.users.map(u => <AdminUser key={u.id} person={u} current={user} act={act} />)}</tbody></table> : <table><thead><tr><th>Action</th><th>Actor</th><th>Details</th><th>Date</th></tr></thead><tbody>{data.audit.map(a => <tr key={a.id}><td><Badge>{a.action}</Badge></td><td>{a.actor_name}</td><td>{a.detail || a.target_id}</td><td>{new Date(a.created_at).toLocaleString()}</td></tr>)}</tbody></table>}{tab !== 'accounts' && !data.audit.length && <Empty title="A clear trail starts here" icon={ShieldCheck}>Account moderation, team decisions, and project updates will appear in this log.</Empty>}</div></div></>;
}
function AdminUser({
  person: u,
  current,
  act
}) {
  const [role, setRole] = useState(u.role),
    [status, setStatus] = useState(u.status),
    [busy, setBusy] = useState(false);
  return <tr><td><div className="table-user"><Avatar name={u.name} /><span><strong>{u.name}</strong><small>{u.email}</small></span></div></td><td><select aria-label={`Role for ${u.name}`} disabled={current.id === u.id} value={role} onChange={e => setRole(e.target.value)}>{['student', 'teacher', 'admin'].map(r => <option key={r}>{r}</option>)}</select></td><td><select aria-label={`Status for ${u.name}`} disabled={current.id === u.id} value={status} onChange={e => setStatus(e.target.value)}>{['active', 'pending', 'suspended'].map(s => <option key={s}>{s}</option>)}</select></td><td>{current.id === u.id ? <small>Your account</small> : <Button busy={busy} disabled={role === u.role && status === u.status} onClick={async () => {
        setBusy(true);
        try {
          await act(`/admin/users/${u.id}`, {
            role,
            status
          }, 'Account updated. Existing sessions were revoked.', 'PUT');
        } catch {} finally {
          setBusy(false);
        }
      }}>Save changes</Button>}</td></tr>;
}
function AppModal(ctx) {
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
    return <Modal title="A closer look" wide onClose={onClose}><div className={`project-detail-banner ${colors[p.category] || 'peach'}`}><Icon size={38} /><Badge>{p.category}</Badge><h2>{p.title}</h2><span>Guided by {p.teacher_name}</span></div><div className="modal-body"><p className="project-description">{p.description}</p><div className="project-detail-facts"><span><Users size={19} /><strong>{p.requirements.minSize}–{p.requirements.maxSize}</strong> members</span><span><Clock3 size={19} /><strong>{p.requirements.hours} hours</strong> per week</span><span><CalendarDays size={19} /><strong>{p.requirements.duration}</strong> duration</span></div><h3>What you’ll bring together</h3><div className="skill-chips large-chips">{p.requirements.skills.map(s => <span key={s.name}>{s.name}<small>Level {s.level}</small></span>)}</div><h3>Academic prerequisites</h3><p>{p.requirements.courses.join(' · ') || 'No prerequisite courses.'}</p>{user.role === 'student' && <div className="fit-breakdown"><div className="section-heading"><h3>Your fit, explained</h3><Badge tone={p.fit.eligible ? 'green' : 'peach'}>{p.fit.eligible ? `${p.fit.score}% fit` : 'Prerequisites unmet'}</Badge></div><div className="fit-components">{Object.entries(p.fit.components).map(([key, value]) => <div key={key}><span>{key}<small>{Math.round(p.fit.weights[key] * 100)}% weight</small></span><div className="progress-track"><span style={{
                  width: `${value || 0}%`
                }} /></div><strong>{value === null ? 'Unknown' : `${value}%`}</strong></div>)}</div><ul className="fit-reasons">{p.fit.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul><p className="muted">These are configurable heuristics, not a prediction of success. Missing information earns no points. Skills are self-reported.</p></div>}<h3>The road ahead</h3><div className="milestone-pills">{p.requirements.milestones.map(m => <span key={m}><Target size={15} />{m}</span>)}</div>{err}<div className="modal-actions">{user.role === 'student' && <Button className="primary" disabled={!p.fit.eligible || data.teams.length > 0 || p.status !== 'open'} onClick={() => ctx.setModal({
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
    }}><p>Due {dateLabel(modal.milestone.due_at)}. Share a useful update with your team and teacher.</p><Field label="Progress"><select value={status} onChange={e => setStatus(e.target.value)}>{['pending', 'in_progress', 'completed'].map(s => <option value={s} key={s}>{pretty(s)}</option>)}</select></Field><Field label="Check-in note"><textarea rows={4} maxLength={2000} value={body} onChange={e => setBody(e.target.value)} /></Field>{err}<div className="modal-actions"><Button busy={busy} className="primary">Save check-in</Button><Button type="button" onClick={onClose}>Cancel</Button></div></form></Modal>;
  if (modal.type === 'leave') return <Modal title={`Leave ${modal.team.name}?`} onClose={onClose}><div className="modal-body"><p>You’ll be able to join another team. Your team lead will be notified that you’ve left.</p>{err}<div className="modal-actions"><Button busy={busy} className="primary" onClick={() => run(`/teams/${modal.team.id}/leave`, {}, 'You left the team.')}>Leave team</Button><Button onClick={onClose}>Stay on team</Button></div></div></Modal>;
  if (modal.type === 'edit-project') return <ProjectEditor {...ctx} />;
  if (modal.type === 'notifications') return <Modal title="Around your workspace" onClose={onClose}><div className="modal-body"><div className="section-heading"><p>Invitations, decisions, and useful updates.</p><button className="text-button" onClick={() => act('/notifications/read', {}, 'All caught up.').catch(() => {})}>Mark all read</button></div>{data.notifications.map(n => <div key={n.id} className={`notification-row ${n.seen ? '' : 'unread'}`}><Bell size={18} /><div><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString()}</small></div>{!n.seen && <span className="activity-dot" />}</div>)}{!data.notifications.length && <Empty icon={Bell} title="A quiet moment.">New activity will appear here.</Empty>}</div></Modal>;
  return <Modal title="From individual strengths to shared success." onClose={onClose}><div className="modal-body how-it-works">{[[UserRound, 'Start with your strengths', 'Add your skills, evidence, courses, interests, roles, and availability.'], [Compass, 'Find a project that fits', 'Check the prerequisites and see how each part of your profile contributes to the fit score.'], [Users, 'Build a balanced team', 'Find people who add skills and roles your team needs. Invite them, then submit your team for teacher approval.'], [GraduationCap, 'Keep moving, with guidance', 'Connect with a mentor, arrange meetings, and share progress through milestone check-ins.']].map(([Icon, title, copy]) => <div key={title}><span className="round-icon peach"><Icon size={22} /></span><div><h3>{title}</h3><p>{copy}</p></div></div>)}<div className="privacy-note"><ShieldCheck size={20} /><p>Recommendations are advisory. Students choose their teammates, and teachers retain final approval.</p></div></div></Modal>;
}
function CandidatesModal({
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
function ProjectEditor({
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
        } : x))}>{[1, 2, 3, 4, 5].map(n => <option value={n} key={n}>Level {n}</option>)}</select><button type="button" className="icon-button" disabled={r.skills.length === 1} aria-label={`Remove required skill ${i + 1}`} onClick={() => req('skills', r.skills.filter((_, j) => j !== i))}><X size={17} /></button></div>)}<div className="form-two-col"><CsvField label="Prerequisite courses" values={r.courses} onChange={v => req('courses', v)} placeholder="Web Development, Database Systems" /><CsvField label="Team roles" values={r.roles} onChange={v => req('roles', v)} placeholder="Designer, Backend developer" /><CsvField label="Suggested availability" values={r.availability} onChange={v => req('availability', v)} placeholder="Mon afternoon, Wed afternoon" /><CsvField label="Milestones" values={r.milestones} onChange={v => req('milestones', v)} placeholder="Research, Prototype, Evaluation" /></div>{error && <p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><Button className="primary" busy={busy}>{existing ? 'Save project' : 'Create project'}</Button><Button type="button" onClick={onClose}>Cancel</Button></div></form></Modal>;
}
const root = import.meta.hot?.data.root || createRoot(document.getElementById('root'));
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(<App />);
