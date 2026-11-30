import React, { useState } from 'react';
import { api, Logo, Field, Button } from '../components/ui.jsx';
export function Recovery() {
  const params = new URLSearchParams(location.search);
  const mode = params.get('action') || 'forgot';
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  return <div className="recovery-page"><section className="panel"><Logo /><h1>{mode === 'reset' ? 'Choose a new password' : mode === 'verify' ? 'Verify your email' : 'Recover your account'}</h1><p>Secure access to your academic workspace.</p><form onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const form = Object.fromEntries(new FormData(e.currentTarget));
          await api('/auth/' + (mode === 'reset' ? 'reset-password' : mode === 'verify' ? 'verify-email' : 'forgot-password'), {
            method: 'POST',
            body: {
              ...form,
              token: params.get('token')
            }
          });
          setMessage(mode === 'reset' ? 'Password updated. Sign in with your new password.' : mode === 'verify' ? 'Your email address is verified.' : 'If the account exists, a recovery email has been sent.');
        } catch (e) {
          setError(e.message);
        } finally {
          setBusy(false);
        }
      }}>{mode === 'reset' ? <Field label="New password"><input name="password" required type="password" minLength={10} maxLength={128} autoComplete="new-password" /></Field> : mode !== 'verify' && <Field label="Email address"><input required name="email" type="email" autoComplete="email" /></Field>}{error && <p className="form-error" role="alert">{error}</p>}{message ? <p role="status">{message}</p> : <Button className="primary full" busy={busy}>{mode === 'verify' ? 'Verify email' : mode === 'reset' ? 'Reset password' : 'Send recovery email'}</Button>}</form><a className="text-button" href="/">Return to sign in</a></section></div>;
}
