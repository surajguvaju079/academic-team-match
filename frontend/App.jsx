import { Recovery } from './features/recovery.jsx';
import { Operations } from './features/operations.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { api, Avatar, Logo } from './components/ui.jsx';
import { Login } from './features/auth.jsx';
import { Projects } from './features/projects.jsx';
import { Overview } from './features/overview.jsx';
import { Teams } from './features/teams.jsx';
import { Teachers } from './features/mentors.jsx';
import { Guidance } from './features/guidance.jsx';
import { Profile } from './features/profile.jsx';
import { Admin } from './features/admin.jsx';
import { AppModal } from './features/dialogs.jsx';
export function App() {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [page, setPage] = useState(location.pathname.split('/')[1] || 'overview'),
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
    [modal, setModalState] = useState(null),
    [toast, setToast] = useState(null),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(''),
    [loadError, setLoadError] = useState('');
  const setModal = value => {
    setModalState(value);
    if (value?.type === 'project') history.pushState({}, '', `/projects/${value.project.id}`);else if (!value && location.pathname.split('/').length > 2) history.replaceState({}, '', '/' + page);
  };
  useEffect(() => {
    if(modal && modal.type!=='project')return;
    const projectId = location.pathname.split('/')[2];
    if (page === 'projects' && projectId && data.projects.length) {
      const project = data.projects.find(p => p.id === projectId);
      if (project) setModalState({
        type: 'project',
        project
      });
    }
  }, [data.projects, page]);
  useEffect(() => {
    const expired = () => {
      setUser(null);
      setModalState(null);
    };
    window.addEventListener('teammatch:unauthorized', expired);
    return () => window.removeEventListener('teammatch:unauthorized', expired);
  }, []);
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
  useEffect(() => {
    const listener = () => {
      setPage(location.pathname.split('/')[1] || 'overview');
      setModalState(null);
    };
    window.addEventListener('popstate', listener);
    return () => window.removeEventListener('popstate', listener);
  }, []);
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refresh(user).catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [user]);
  const navigate = next => {
    history.pushState({}, '', '/' + next);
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
  if (new URLSearchParams(location.search).has('action')) return <Recovery />;
  if (loading) return <div className="boot"><Logo /><span className="spinner" />Finding your space…</div>;
  if (!user) return <Login onLogin={setUser} />;
  const unread = data.notifications.filter(n => !n.seen).length;
  const nav = [['overview', 'Overview', LayoutDashboard], ['projects', user.role === 'teacher' ? 'Project studio' : 'Explore projects', Compass], ['teams', user.role === 'student' ? 'My team' : 'Team reviews', Users], ['teachers', 'Find a mentor', GraduationCap], ['guidance', 'Guidance & messages', MessageSquare], ['profile', 'My profile', UserRound], ['account', 'Account & evidence', ShieldCheck], ['evaluations', 'Saved explanations', Sparkles], ...(user.role !== 'student' ? [['verification', 'Academic reviews', GraduationCap]] : []), ...(user.role === 'admin' ? [['admin', 'Administration', ShieldCheck], ['catalogue', 'Catalogue', BookOpen], ['reports', 'Moderation', ShieldCheck], ['settings', 'Platform settings', SlidersHorizontal]] : [])];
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
          })}><Bell size={20} />{unread > 0 && <i />}</button><span className="header-separator" /><Avatar name={user.name} size="small" /></div></header><main>{loadError && <div className="error-banner" role="alert"><AlertCircle size={19} />{loadError}<button onClick={() => refresh().catch(e => setLoadError(e.message))}>Retry</button></div>}{page === 'overview' && <Overview {...context} />} {page === 'projects' && <Projects {...context} search={search} />} {page === 'teams' && <Teams {...context} />} {page === 'teachers' && <Teachers {...context} />} {page === 'guidance' && <Guidance {...context} />} {page === 'profile' && <Profile user={user} setUser={setUser} flash={flash} />} {page === 'admin' && <Admin {...context} />}{['account', 'verification', 'catalogue', 'reports', 'settings', 'evaluations'].includes(page) && <Operations {...context} page={page} />}<footer className="page-footer"><span>Academic TeamMatch</span><span>Built on individual strengths. Made for shared success.</span><span className="synthetic-label">{user.email.endsWith('@demo.teammatch.test') ? 'Synthetic demo data' : 'Academic workspace'}</span></footer></main></div>{toast && <div className={`toast ${toast.type}`} role="status">{toast.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}<span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={17} /></button></div>}{modal && <AppModal {...context} modal={modal} onClose={() => setModal(null)} />}</div>;
}
