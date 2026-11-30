import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Compass, Users, GraduationCap, MessageSquare, UserRound, Bell, Search, Plus, X, Check, ChevronRight, ChevronDown, LogOut, Menu, Sparkles, Clock3, CalendarDays, BookOpen, Leaf, HeartPulse, Globe2, SlidersHorizontal, CircleHelp, ShieldCheck, CheckCircle2, Circle, Send, ExternalLink, Pencil, Target, Layers3, Mail, AlertCircle } from 'lucide-react';
import { api, Avatar, Badge, Field, Button, Logo, TeamArt } from '../components/ui.jsx';
export function Login({
  onLogin
}) {
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    api('/health').then(data => setDemo(data.demo)).catch(() => {});
  }, []);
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
  return <div className="login-page"><div className="login-story"><Logo /><div className="login-copy"><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h1>Big ideas.<br />Different strengths.<br /><em>Better together.</em></h1><p>Find a project that excites you and the people who help you bring it to life.</p><TeamArt large /><div className="login-foot"><ShieldCheck size={18} /> Designed for students. Guided by educators.</div></div></div><div className="login-form-wrap"><div className="login-form"><Badge tone="green"><span className="live-dot" /> A space to do your best work</Badge><h2>{register ? 'Make room for possibility.' : 'Welcome to TeamMatch.'}</h2><p>{register ? 'Create your student account and find where you fit.' : 'Your skills have a place. Let’s find it.'}</p><form onSubmit={submit}>{register && <Field label="Full name"><input required value={name} onChange={e => setName(e.target.value)} autoComplete="name" maxLength={120} /></Field>}<Field label="Email address"><input type="email" required placeholder="you@university.edu" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></Field><Field label="Password" hint={register ? 'At least 10 characters.' : null}><input required type="password" minLength={register ? 10 : 1} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} autoComplete={register ? 'new-password' : 'current-password'} /></Field>{error && <p className="form-error" role="alert">{error}</p>}<Button busy={busy} className="primary full">{register ? 'Create account' : 'Sign in'}</Button></form><a className="recovery-link" href="/?action=forgot">Forgot your password?</a><p className="auth-switch">{register ? 'Already have an account?' : 'New around here?'} <button onClick={() => {
            setRegister(!register);
            setError('');
          }}>{register ? 'Sign in' : 'Create an account'}</button></p><div hidden={!demo}><div className="demo-divider"><span>EXPLORE WITH A DEMO ACCOUNT</span></div><div className="demo-accounts">{[['Tanisha Thapa', 'Student', 'tanisha'], ['Dr. Maya Shrestha', 'Teacher', 'maya'], ['Alex Morgan', 'Administrator', 'admin']].map(([name, role, key], i) => <button key={key} onClick={e => submit(e, `${key}@demo.teammatch.test`)} disabled={busy}><Avatar name={name} index={i} /><span><strong>{role}</strong><small>{name}</small></span><ChevronRight size={16} /></button>)}</div><p className="demo-note">Demo accounts use fictional data and a shared demo password.<br />You can also sign in as Aarav or Priya to test invitations.</p></div></div></div></div>;
}
