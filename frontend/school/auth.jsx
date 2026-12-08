import { useEffect, useState } from 'react';
import { ShieldCheck, BookOpen, CheckCircle2 } from 'lucide-react';
import { api } from '../components/ui.jsx';
import { Brand, Field, Button, Badge, initials } from './ui.jsx';
export function SchoolLogin({
  onLogin
}) {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [demo, setDemo] = useState(false);
  useEffect(() => {
    api('/health').then(x => setDemo(x.demo)).catch(() => {});
  }, []);
  const login = async (e, key) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    try {
      onLogin((await api('/auth/login', {
        method: 'POST',
        body: {
          email: key ? `${key}@demo.classora.test` : email,
          password: key ? 'Classora2026!' : password
        }
      })).user);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return <div className="school-login"><section className="s-login-story"><Brand /><div><span className="s-eyebrow">LESS ADMIN. MORE POSSIBILITY.</span><h1>A clearer day.<br />A connected school.<br /><em>A better way to learn.</em></h1><p>One shared space for the classroom, the staffroom, and the people supporting every student.</p><div className="s-login-preview"><div><span className="s-icon lavender"><BookOpen size={22} /></span><div><strong>Everything in its place.</strong><small>Attendance · Assignments · Results</small></div><CheckCircle2 size={20} /></div><div className="s-preview-people"><span>MS</span><span>TT</span><span>ST</span><p>Teachers, students, and guardians.<br /><strong>Connected, with the right access.</strong></p></div></div></div><small><ShieldCheck size={16} /> Private by role. Personal to every learner.</small></section><section className="s-login-form"><div><Badge tone="purple">YOUR SCHOOL, IN SYNC</Badge><h2>Welcome to Classora.</h2><p>Pick up where your school day left off.</p><form onSubmit={login}><Field label="Email address"><input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@school.edu" /></Field><Field label="Password"><input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} maxLength={128} /></Field><a className="s-forgot" href="/?action=forgot">Forgot password?</a>{error && <p role="alert" className="s-error">{error}</p>}<Button variant="primary full" busy={busy}>Sign in to your workspace</Button></form>{demo && <><div className="s-demo-divider">EXPLORE A DEMONSTRATION</div><div className="s-demo-grid">{[['admin', 'Administrator', 'Alex Morgan'], ['teacher', 'Teacher', 'Maya Shrestha'], ['student', 'Student', 'Tanisha Thapa'], ['guardian', 'Guardian', 'Sunita Thapa']].map(([key, role, name], i) => <button key={key} disabled={busy} onClick={e => login(e, key)}><span className={`s-avatar tone-${i}`}>{initials(name)}</span><span><strong>{role}</strong><small>{name}</small></span></button>)}</div><p className="s-demo-note">Fictional school records · Demo password: Classora2026!</p></>}<div className="s-login-help"><ShieldCheck size={17} /><p>New to your school? Ask your administrator to create an account and connect you to the right class.</p></div></div></section></div>;
}
export function SchoolRecovery() {
  const params = new URLSearchParams(location.search),
    mode = params.get('action');
  const [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  return <div className="s-recovery"><section className="s-panel"><Brand /><h1>{mode === 'reset' ? 'Set a new password' : mode === 'verify' ? 'Verify your email' : 'Let’s get you back in.'}</h1><p>Secure access to your school workspace.</p><form onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const data = Object.fromEntries(new FormData(e.currentTarget));
          await api('/auth/' + (mode === 'reset' ? 'reset-password' : mode === 'verify' ? 'verify-email' : 'forgot-password'), {
            method: 'POST',
            body: {
              ...data,
              token: params.get('token')
            }
          });
          setMessage(mode === 'reset' ? 'Password updated. You can sign in now.' : mode === 'verify' ? 'Email address verified.' : 'If this account exists, a recovery email has been sent.');
        } catch (e) {
          setError(e.message);
        } finally {
          setBusy(false);
        }
      }}>{mode === 'reset' ? <Field label="New password"><input type="password" name="password" minLength={10} maxLength={128} autoComplete="new-password" required /></Field> : mode !== 'verify' && <Field label="Email address"><input type="email" name="email" required autoComplete="username" /></Field>}{error && <p role="alert" className="s-error">{error}</p>}{message ? <p role="status" className="s-success">{message}</p> : <Button variant="primary" busy={busy}>{mode === 'reset' ? 'Reset password' : mode === 'verify' ? 'Verify email' : 'Send recovery email'}</Button>}</form><a href="/">Return to sign in</a></section></div>;
}
