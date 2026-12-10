'use client';
import { useEffect, useState } from 'react';
import { api, saveSession } from '../../lib/api';

const TITLES = { login: 'Log in', register: 'Create account', 'forgot-password': 'Reset password' };

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [otp, setOtp] = useState(null); // { verificationId, wait, expires }
  const [msg, setMsg] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);

  useEffect(() => {
    const m = new URLSearchParams(location.search).get('mode');
    if (m && TITLES[m]) setMode(m);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setOtp((o) => o && { ...o, wait: Math.max(0, o.wait - 1), expires: Math.max(0, o.expires - 1) }), 1000);
    return () => clearInterval(t);
  }, []);

  const startOtp = (r) => setOtp({ verificationId: r.verificationId, wait: r.resendCooldownSeconds ?? 60, expires: r.expiresInSeconds ?? 300 });
  const go = (m) => { setMode(m); setOtp(null); setError(''); setMsg(''); };

  async function run(fn) {
    setBusy(true); setError(''); setMsg('');
    try { await fn(); } catch (e) { setError(e.message); }
    setBusy(false);
  }

  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      if (!otp) {
        try { startOtp(await api(`/auth/${mode}`, 'POST', f)); setMsg('Check your email for the code.'); }
        catch (err) {
          if (err.data?.message !== 'email_not_verified') throw err;
          setMode('register'); startOtp(err.data); setMsg('Verify your email first.');
        }
        return;
      }
      const body = { verificationId: otp.verificationId, otp: f.otp };
      if (mode === 'forgot-password') {
        await api('/auth/reset-password', 'POST', { ...body, newPassword: f.newPassword });
        go('login'); setMsg('Password changed. Log in.');
      } else {
        const r = await api(`/auth/${mode}/verify`, 'POST', body);
        if (mode === 'register') { go('login'); setMsg('Email verified. Log in.'); }
        else { saveSession(r); location.href = '/dashboard'; }
      }
    });
  }

  const password = { type: 'password', required: true, minLength: 8, maxLength: 128 };
  const rule = { ...password, pattern: '(?=.*[A-Za-z])(?=.*\\d).{8,}', title: 'At least 8 characters with a letter and a number' };

  return (
    <main className="auth">
      <h1><small style={{ color: "#fff", display: "block", fontSize: "1rem" }}>TradeEthiopia TASK MANAGER</small>{TITLES[mode]}</h1>
      <form key={mode + !!otp} onSubmit={submit} className="stack box">
        {!otp ? <>
          {mode === 'register' && <input name="name" placeholder="Name" required maxLength={80} />}
          <input name="email" type="email" placeholder="Email" required />
          {mode !== 'forgot-password' && <input name="password" placeholder="Password" {...(mode === 'register' ? rule : password)} />}
        </> : <>
          <input name="otp" placeholder="6-digit code" inputMode="numeric" pattern="\d{6}" required />
          {mode === 'forgot-password' && <input name="newPassword" placeholder="New password" {...rule} />}
          <small>Code expires in {otp.expires}s</small>
          <button type="button" className="alt" disabled={busy || otp.wait > 0}
            onClick={() => run(async () => startOtp(await api(`/auth/${mode}/resend`, 'POST', { verificationId: otp.verificationId })))}>
            Resend code {otp.wait > 0 && `(${otp.wait}s)`}
          </button>
        </>}
        <button disabled={busy}>{busy ? 'Please wait…' : otp ? 'Verify' : 'Continue'}</button>
        {msg && <p role="status">{msg}</p>}
        {error && <p role="alert" className="error">{error}</p>}
      </form>
      <div className="row">
        {Object.keys(TITLES).filter((m) => m !== mode || otp).map((m) => <button key={m} className="alt" onClick={() => go(m)}>{TITLES[m]}</button>)}
      </div>
    </main>
  );
}
