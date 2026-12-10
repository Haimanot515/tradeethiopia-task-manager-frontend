'use client';
import { useEffect, useState } from 'react';
import { api, saveSession } from '../lib/api';

const TITLES = { login: 'Log in', register: 'Create account', 'forgot-password': 'Reset password' };
const SUBS = {
  login: 'Welcome back. Log in to see your tasks.',
  register: 'Start organising your work in under a minute.',
  'forgot-password': 'We will email you a code to set a new password.',
};

// Popup version of the /login page (same API calls and OTP flow)
export default function AuthModal({ initialMode = 'login', initialEmail = '', onClose }) {
  const [mode, setMode] = useState(initialMode);
  const [otp, setOtp] = useState(null); // { verificationId, wait, expires }
  const [msg, setMsg] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setOtp((o) => o && { ...o, wait: Math.max(0, o.wait - 1), expires: Math.max(0, o.expires - 1) }), 1000);
    return () => clearInterval(t);
  }, []);

  // Esc to close + lock page scroll while open
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [onClose]);

  const startOtp = (r) => setOtp({ verificationId: r.verificationId, wait: r.resendCooldownSeconds ?? 60, expires: r.expiresInSeconds ?? 300 });
  const go = (m) => { setMode(m); setOtp(null); setError(''); setMsg(''); setShow(false); };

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

  const password = { type: show ? 'text' : 'password', required: true, minLength: 8, maxLength: 128 };
  const rule = { ...password, pattern: '(?=.*[A-Za-z])(?=.*\\d).{8,}', title: 'At least 8 characters with a letter and a number' };

  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={TITLES[mode]}>
        <button className="modal-x" aria-label="Close" onClick={onClose}>✕</button>

        <div className="modal-head">
          <span className="modal-logo">✓</span>
          <small>TradeETHIOPIA TASK MANAGER</small>
          <h2>{otp ? 'Enter your code' : TITLES[mode]}</h2>
          <p>{otp ? 'We sent a 6-digit code to your email.' : SUBS[mode]}</p>
        </div>

        {!otp && mode !== 'forgot-password' && (
          <div className="tabs">
            <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => go('login')}>Log in</button>
            <button type="button" className={mode === 'register' ? 'on' : ''} onClick={() => go('register')}>Register</button>
          </div>
        )}

        <form key={mode + !!otp} onSubmit={submit} className="m-form">
          {!otp ? <>
            {mode === 'register' && <label>Name<input name="name" placeholder="Your full name" required maxLength={80} autoFocus /></label>}
            <label>Email<input name="email" type="email" placeholder="you@example.com" defaultValue={initialEmail} required autoFocus={mode !== 'register'} /></label>
            {mode !== 'forgot-password' && (
              <label>Password
                <span className="pw">
                  <input name="password" placeholder={mode === 'register' ? 'Letter + number, 8+ chars' : 'Your password'} {...(mode === 'register' ? rule : password)} />
                  <button type="button" className="eye" onClick={() => setShow(!show)} aria-label="Show or hide password">{show ? '🙈' : '👁'}</button>
                </span>
              </label>
            )}
            {mode === 'login' && <button type="button" className="link" onClick={() => go('forgot-password')}>Forgot password?</button>}
          </> : <>
            <label>6-digit code<input className="code" name="otp" placeholder="······" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoFocus /></label>
            {mode === 'forgot-password' && <label>New password<input name="newPassword" placeholder="Letter + number, 8+ chars" {...rule} /></label>}
            <small className="muted">Code expires in {otp.expires}s</small>
            <button type="button" className="resend" disabled={busy || otp.wait > 0}
              onClick={() => run(async () => startOtp(await api(`/auth/${mode}/resend`, 'POST', { verificationId: otp.verificationId })))}>
              Resend code {otp.wait > 0 && `(${otp.wait}s)`}
            </button>
          </>}

          <button className="submit" disabled={busy}>{busy ? 'Please wait…' : otp ? 'Verify' : mode === 'register' ? 'Create account' : mode === 'login' ? 'Log in' : 'Send code'}</button>
          {msg && <p role="status" className="m-ok">{msg}</p>}
          {error && <p role="alert" className="m-err">{error}</p>}
        </form>

        <p className="m-foot">
          {mode === 'forgot-password' || otp
            ? <button type="button" className="link" onClick={() => go('login')}>← Back to log in</button>
            : mode === 'login'
              ? <>New here? <button type="button" className="link" onClick={() => go('register')}>Create an account</button></>
              : <>Already have an account? <button type="button" className="link" onClick={() => go('login')}>Log in</button></>}
        </p>
      </div>
    </div>
  );
}
