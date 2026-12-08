import React, { useEffect, useState, useRef } from 'react';
import { LayoutDashboard, BookOpen, CalendarCheck2, ClipboardList, MessageSquare, GraduationCap, CalendarDays, Users, ShieldCheck, Bell, LogOut, Menu, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../components/ui.jsx';
import { Brand, Badge, Button, Heading, Modal, RecordForm, Empty, initials, dateTime } from './ui.jsx';
import { SchoolLogin, SchoolRecovery } from './auth.jsx';
import { Dashboard } from './dashboard.jsx';
import { Classes, Management } from './classes.jsx';
import { Attendance } from './attendance.jsx';
import { Assignments, AssignmentDetails } from './assignments.jsx';
import { Feedback } from './feedback.jsx';
import { Routine } from './routine.jsx';
import { Results } from './results.jsx';
const empty = {
  classes: [],
  subjects: [],
  students: [],
  children: [],
  users: [],
  enrolments: [],
  guardianLinks: [],
  schedule: [],
  assignments: [],
  submissions: [],
  files: [],
  attendance: [],
  feedback: [],
  exams: [],
  marks: [],
  notifications: [],
  today: new Date().toISOString().slice(0, 10),
  timezone: 'Asia/Kathmandu',
  selectedStudentId: ''
};
const getPage = () => location.pathname.startsWith('/school/') ? location.pathname.split('/')[2] || 'overview' : 'overview';
export function SchoolApp() {
  const [user, setUser] = useState(null),
    [boot, setBoot] = useState(true),
    [page, setPage] = useState(getPage),
    [data, setData] = useState(empty),
    [child, setChild] = useState(''),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(''),
    [modal, setModal] = useState(null),
    [mobile, setMobile] = useState(false),
    [toast, setToast] = useState(null);
  const flashTimer = useRef(),
    requestVersion = useRef(0),
    sessionVersion = useRef(0);
  const flash = (message, type = 'success') => {
    setToast({
      message,
      type
    });
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setToast(null), 5000);
  };
  const refresh = async () => {
    const version = ++requestVersion.current,
      session = sessionVersion.current;
    const result = await api('/school/state' + (child ? `?studentId=${encodeURIComponent(child)}` : ''));
    if (version === requestVersion.current && session === sessionVersion.current) {
      setData(result);
      setError('');
    }
    return result;
  };
  useEffect(() => {
    api('/auth/me').then(r => setUser(r.user)).catch(() => {}).finally(() => setBoot(false));
    return () => clearTimeout(flashTimer.current);
  }, []);
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    refresh().catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [user, child]);
  useEffect(() => {
    const event = () => {
      setPage(getPage());
      setModal(null);
      setMobile(false);
    };
    window.addEventListener('popstate', event);
    const expired = () => {
      sessionVersion.current++;
      requestVersion.current++;
      setUser(null);
      setChild('');
      setData(empty);
      setModal(null);
    };
    window.addEventListener('teammatch:unauthorized', expired);
    return () => {
      window.removeEventListener('popstate', event);
      window.removeEventListener('teammatch:unauthorized', expired);
    };
  }, []);
  useEffect(() => {
    if (!user) return;
    const update = () => {
      if (document.visibilityState === 'visible' && !modal && ['overview', 'classes', 'routine', 'feedback'].includes(page)) refresh().catch(() => {});
    };
    const timer = setInterval(update, 30000);
    window.addEventListener('focus', update);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', update);
    };
  }, [user, child, page, modal]);
  const navigate = next => {
    history.pushState({}, '', `/school/${next}`);
    setPage(next);
    setMobile(false);
    setModal(null);
  };
  const mutate = async (path, body = {}, method = 'POST') => {
    try {
      const result = await api('/school' + path, {
        method,
        body
      });
      await refresh();
      flash('Changes saved to your school workspace.');
      return result;
    } catch (e) {
      flash(e.message, 'error');
      throw e;
    }
  };
  const form = (title, fields, path, initial = {}, method = 'POST', description = '') => setModal({
    type: 'form',
    title,
    fields,
    path,
    initial,
    method,
    description
  });
  const logout = async () => {
    try {
      await api('/auth/logout', {
        method: 'POST',
        body: {}
      });
      sessionVersion.current++;
      requestVersion.current++;
      setUser(null);
      setData(empty);
      setChild('');
      setModal(null);
      setPage('overview');
      history.replaceState({}, '', '/');
    } catch (e) {
      flash(e.message, 'error');
    }
  };
  const nav = [['overview', 'Overview', LayoutDashboard], ['classes', 'My classes', BookOpen], ['attendance', 'Attendance', CalendarCheck2], ['assignments', 'Classwork', ClipboardList], ['routine', 'Class routine', CalendarDays], ['feedback', 'Student feedback', MessageSquare], ['results', 'Results & marksheets', GraduationCap], ...(user?.role === 'admin' ? [['management', 'School management', Users]] : []), ['account', 'My account', ShieldCheck]];
  const current = nav.find(n => n[0] === page);
  const ctx = {
    user,
    data,
    form,
    mutate,
    navigate,
    refresh,
    openAssignment: id => setModal({
      type: 'assignment',
      id
    })
  };
  if (new URLSearchParams(location.search).has('action')) return <SchoolRecovery />;
  if (boot) return <div className="s-boot"><Brand /><span className="s-spinner" />Opening your school workspace…</div>;
  if (!user) return <SchoolLogin onLogin={u => {
    sessionVersion.current++;
    setChild('');
    setData(empty);
    setUser(u);
    setPage(getPage());
  }} />;
  return <div className="school-app">{mobile && <div className="s-nav-scrim" onClick={() => setMobile(false)} />}<aside className={`s-sidebar ${mobile ? 'open' : ''}`}><Brand /><span className="s-nav-caption">YOUR SCHOOL WORKSPACE</span><nav>{nav.map(([key, label, Icon]) => <button key={key} aria-label={label} aria-current={page === key ? 'page' : undefined} className={page === key ? 'active' : ''} onClick={() => navigate(key)}><Icon size={19} /><span>{label}</span>{key === 'assignments' && data.assignments.filter(a => a.status === 'published').length > 0 && <small aria-hidden="true">{data.assignments.filter(a => a.status === 'published').length}</small>}</button>)}</nav><div className="s-sidebar-bottom"><div className="s-sidebar-note"><GraduationCap size={25} /><strong>A little clarity.<br />A better school day.</strong><p>Learning, teaching, and home.<br />Connected in one place.</p><Badge tone="purple">{user.role} workspace</Badge></div><div className="s-sidebar-person"><span className="s-avatar lavender">{initials(user.name)}</span><span><strong>{user.name}</strong><small>{user.role}</small></span><button aria-label="Sign out" onClick={logout}><LogOut size={17} /></button></div></div></aside><div className="s-main-shell"><header className="s-topbar"><button className="s-icon-button s-menu" aria-label="Open navigation" onClick={() => setMobile(true)}><Menu size={22} /></button><div className="s-breadcrumb"><span>Workspace</span><span>/</span><strong>{current?.[1] || 'Page not found'}</strong></div><div className="s-topbar-actions">{user.role === 'guardian' && <label className="s-child-picker"><span>Viewing</span><select aria-label="Select your child" value={child || data.selectedStudentId || ''} onChange={e => {
              requestVersion.current++;
              setData({
                ...empty,
                children: data.children
              });
              setChild(e.target.value);
            }}>{data.children.length ? data.children.map(c => <option key={c.id} value={c.id}>{c.name}</option>) : <option value="">No child linked</option>}</select></label>}<button className="s-bell s-icon-button" aria-label="Notifications" onClick={() => setModal({
            type: 'notifications'
          })}><Bell size={20} />{data.notifications.some(n => !n.seen) && <i />}</button><span className="s-header-line" /><span className="s-avatar lavender">{initials(user.name)}</span></div></header><main className="s-main">{error && <div role="alert" className="s-error s-error-banner"><AlertCircle size={19} /><span>{error}</span><Button onClick={() => refresh().catch(e => setError(e.message))}>Retry</Button></div>}{loading ? <div className="s-skeleton" role="status" aria-label="Loading school data"><div /><div /><div /></div> : <>{page === 'overview' && <Dashboard {...ctx} />} {page === 'classes' && <Classes {...ctx} />} {page === 'attendance' && <Attendance {...ctx} />} {page === 'assignments' && <Assignments {...ctx} />} {page === 'routine' && <Routine {...ctx} />} {page === 'feedback' && <Feedback {...ctx} />} {page === 'results' && <Results {...ctx} />} {page === 'management' && user.role === 'admin' && <Management {...ctx} />} {page === 'account' && <Account user={user} flash={flash} refreshSchool={refresh} />} {(!current || page === 'management' && user.role !== 'admin') && <Empty title="Let’s find your workspace" action={<Button onClick={() => navigate('overview')}>Return to overview</Button>}>This page is unavailable for your account.</Empty>}</>}<footer className="s-footer"><span>Classora · School management</span><span>Built around the people behind every school day.</span><span>{user.email.endsWith('@demo.classora.test') ? 'Synthetic demonstration data' : 'Private school workspace'}</span></footer></main></div>{toast && <div role="status" className={`s-toast ${toast.type}`}><CheckCircle2 size={19} /><span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button></div>}{modal && <Modal title={modal.type === 'form' ? modal.title : modal.type === 'assignment' ? 'Inside the classroom' : 'Around your school'} wide={modal.type === 'assignment'} onClose={() => setModal(null)}><div className="s-modal-body">{modal.type === 'form' && <><p>{modal.description}</p><RecordForm key={modal.title} fields={modal.fields} initial={modal.initial} label={modal.fields.length ? 'Save changes' : 'Confirm'} submit={async body => {
            const values = {
              ...modal.initial,
              ...body
            };
            for (const key of ['dueAt']) if (values[key]) values[key] = new Date(values[key]).toISOString();
            await mutate(modal.path, values, modal.method);
            setModal(null);
          }} /></>}{modal.type === 'assignment' && <AssignmentDetails id={modal.id} {...ctx} />} {modal.type === 'notifications' && <><div className="s-section-head"><p>Useful updates, shared at the right time.</p><Button onClick={async () => {
              try {
                await api('/notifications/read', {
                  method: 'POST',
                  body: {}
                });
                await refresh();
              } catch (e) {
                flash(e.message, 'error');
              }
            }}>Mark all read</Button></div>{data.notifications.map(n => <button className={`s-notification ${n.seen ? '' : 'unread'}`} key={n.id} onClick={() => navigate(n.destination?.split('/')[2] || 'overview')}><Bell size={18} /><span><strong>{n.body}</strong><small>{dateTime(n.created_at)}</small></span>{!n.seen && <i />}</button>)}{!data.notifications.length && <Empty title="A quiet moment">Classroom updates will appear here.</Empty>}</>}</div></Modal>}</div>;
}
function Account({
  user,
  flash
}) {
  const [account, setAccount] = useState(null),
    [mail, setMail] = useState([]),
    [error, setError] = useState('');
  const load = () => api('/account').then(setAccount).catch(e => setError(e.message));
  useEffect(() => {
    load();
    if (user.role === 'admin') api('/account/mail').then(setMail).catch(() => {});
  }, []);
  return <><Heading eyebrow="YOUR ACCOUNT, IN GOOD HANDS" title="A space that’s yours." description="Manage sign-in security and keep access to your school records private." />{error && <p role="alert" className="s-error">{error}</p>}<div className="s-account-grid"><section className="s-panel"><span className="s-avatar s-avatar-large lavender">{initials(user.name)}</span><h2>{user.name}</h2><p>{user.email}</p><Badge tone="purple">{user.role}</Badge><div className="s-notice"><ShieldCheck size={20} /><p>{user.role === 'guardian' ? 'Guardian permissions are read-only and limited to the children linked by your school administrator.' : 'Your school administrator controls class membership and role permissions.'}</p></div></section><section className="s-panel"><h2>Change your password</h2><RecordForm fields={[{
          name: 'current',
          label: 'Current password',
          type: 'password',
          autoComplete: 'current-password'
        }, {
          name: 'password',
          label: 'New password',
          type: 'password',
          autoComplete: 'new-password',
          hint: 'At least 10 characters. Other sessions will be signed out.'
        }]} label="Update password" submit={async body => {
          await api('/account/password', {
            method: 'POST',
            body
          });
          flash('Password changed. Other sessions have been revoked.');
        }} /></section>{account && <section className="s-panel"><h2>Signed-in sessions</h2>{account.sessions.map((s, i) => <div className="s-management-row" key={s.id}><div><strong>Session {i + 1}</strong><small>Expires {dateTime(s.expires_at)}</small></div><Button onClick={async () => {
            try {
              await api(`/account/sessions/${s.id}`, {
                method: 'DELETE',
                body: {}
              });
              await load();
              flash('Session revoked.');
            } catch (e) {
              setError(e.message);
            }
          }}>Revoke</Button></div>)}</section>}{mail.length > 0 && <section className="s-panel"><h2>Development mail viewer</h2><p className="s-muted">Local demo only. Disabled in production or when SMTP delivery is configured.</p>{mail.map(m => <div className="s-mail" key={m.id}><strong>{m.subject}</strong><small>{m.email}</small><p>{m.body.split('\n').map((l, i) => l.startsWith('http') ? <a href={l} key={i}>{l}</a> : <React.Fragment key={i}>{l}<br /></React.Fragment>)}</p></div>)}</section>}</div></>;
}
