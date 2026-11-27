import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

// Subscribe immediately, before React mounts, to capture the recovery event.
let recoverySession = null;
const listeners = new Set();
if (supabase && window.location.pathname.replace(/\/$/, '') === '/reset-password') {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') recoverySession = session;
    if (event === 'SIGNED_OUT') recoverySession = null;
    listeners.forEach(fn => fn(recoverySession));
  });
}

export default function ResetPassword() {
  const [ready, setReady] = useState(Boolean(recoverySession));
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const update = session => setReady(Boolean(session));
    listeners.add(update);
    update(recoverySession);
    return () => listeners.delete(update);
  }, []);
  async function save(e) {
    e.preventDefault();
    if (!ready || busy || !supabase) return;
    setError('');
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setDone(true); setPassword(''); setConfirm('');
      await supabase.auth.signOut({ scope: 'local' });
    } catch (err) { setError(err.message || 'Could not update your password.'); }
    finally { setBusy(false); }
  }
  return <main className="merk-recovery"><section className="modal auth-modal" aria-labelledby="reset-title">
    <a className="logo" href="/">MERK<b>.</b></a>
    <h2 id="reset-title">Reset your password</h2>
    {done ? <div className="auth-info" role="status">Your password has been changed. Return to MERK and sign in with your new password.</div> : ready ? <form onSubmit={save}>
      <p>Choose a new password for your MERK account.</p>
      <label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)}/></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={e => setConfirm(e.target.value)}/></label>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <button className="sell submit" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
    </form> : <p role="status">{supabase ? 'Waiting for a valid recovery link. If the form does not appear, return to MERK and request a fresh password reset email.' : 'MERK is not connected to Supabase.'}</p>}
    <a className="auth-reset" href="/">Return to MERK</a>
  </section></main>;
}
