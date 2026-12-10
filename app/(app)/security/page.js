'use client';
import { useEffect, useState } from 'react';
import { api, clearSession } from '../../../lib/api';

const ERRORS = {
  invalid_current_password: 'The current password is wrong.',
  new_password_must_differ: 'The new password must be different from the current one.',
  invalid_otp: 'That code is wrong.',
  invalid_or_expired_otp: 'The code has expired. Start again.',
  too_many_otp_attempts: 'Too many wrong attempts. Start again.',
  too_many_otp_requests: 'Too many codes requested. Try again in an hour.',
  invalid_verification: 'This request is no longer valid. Start again.',
  resend_too_soon: 'Please wait before asking for another code.',
};
const explain = (e) => ERRORS[e.data?.message] || e.message;

function ChangePassword() {
  const [otp, setOtp] = useState(null);
  const [msg, setMsg] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setOtp((o) => o && { ...o, wait: Math.max(0, o.wait - 1), expires: Math.max(0, o.expires - 1) }), 1000);
    return () => clearInterval(t);
  }, []);

  const startOtp = (r) => {
    setOtp({ verificationId: r.verificationId, wait: r.resendCooldownSeconds ?? 60, expires: r.expiresInSeconds ?? 300 });
    setMsg('We emailed you a 6-digit code.');
  };

  async function run(fn) {
    setBusy(true); setError(''); setMsg('');
    try { await fn(); } catch (e) { setError(explain(e)); }
    setBusy(false);
  }

  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      if (!otp) return startOtp(await api('/auth/change-password', 'POST', { currentPassword: f.currentPassword }));
      if (f.newPassword !== f.confirmPassword) throw new Error('The new passwords do not match.');
      await api('/auth/change-password/verify', 'POST', { verificationId: otp.verificationId, otp: f.otp, newPassword: f.newPassword });
      setOtp(null);
      setMsg('Password changed. Your other devices were logged out.');
    });
  }

  const rule = { type: 'password', required: true, minLength: 8, maxLength: 128, pattern: '(?=.*[A-Za-z])(?=.*\\d).{8,}', title: 'At least 8 characters with a letter and a number', autoComplete: 'new-password' };

  return (
    <form key={String(!!otp)} onSubmit={submit} className="box stack pref">
      <h3>Change password</h3>
      {!otp ? (
        <label>Current password <input name="currentPassword" type="password" required maxLength={128} autoComplete="current-password" /></label>
      ) : <>
        <label>6-digit code <input name="otp" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="one-time-code" /></label>
        <label>New password <input name="newPassword" {...rule} /></label>
        <label>Confirm new password <input name="confirmPassword" {...rule} /></label>
        <small className="muted">Code expires in {otp.expires}s</small>
        <div className="row">
          <button type="button" className="alt" disabled={busy || otp.wait > 0}
            onClick={() => run(async () => startOtp(await api('/auth/change-password/resend', 'POST', { verificationId: otp.verificationId })))}>
            Resend code {otp.wait > 0 && `(${otp.wait}s)`}
          </button>
          <button type="button" className="alt" onClick={() => { setOtp(null); setError(''); setMsg(''); }}>Cancel</button>
        </div>
      </>}
      <button disabled={busy}>{busy ? 'Please wait…' : otp ? 'Change password' : 'Send code'}</button>
      {msg && <p role="status" className="ok-msg">{msg}</p>}
      {error && <p role="alert" className="error">{error}</p>}
    </form>
  );
}

export default function Security() {
  const [msg, setMsg] = useState('');
  async function logoutAll() {
    if (!confirm('Log out of every device?')) return;
    try { await api('/auth/logout-all', 'POST'); clearSession(); location.href = '/'; } catch (e) { setMsg(e.message); }
  }
  return <>
    <h1>Security</h1>
    <ChangePassword />
    <div className="box stack pref">
      <h3>Active sessions</h3>
      <p className="muted" style={{ margin: 0 }}>Signed in on a shared or lost device? End every session at once. You will need to log in again.</p>
      <button className="danger" onClick={logoutAll}>Log out of every device</button>
      {msg && <p role="alert" className="error">{msg}</p>}
    </div>
  </>;
}
