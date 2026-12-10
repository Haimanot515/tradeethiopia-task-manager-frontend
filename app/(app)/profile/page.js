'use client';
import { useState } from 'react';
import { useApi } from '../../../lib/useApi';

export default function Profile() {
  const profile = useApi('/profile'), me = useApi('/auth/me'), health = useApi('/health');
  const [msg, setMsg] = useState('');
  const [typed, setTyped] = useState(null);
  const [saved, setSaved] = useState(null);
  const p = profile.data;
  const email = me.data?.email || me.data?.user?.email;

  // The saved name is the baseline; the button is only active when the typed name differs from it
  const baseline = saved ?? p?.name ?? '';
  const name = typed ?? baseline;
  const changed = name.trim() !== baseline && name.trim().length > 0;

  async function save(e) {
    e.preventDefault();
    if (!changed) return;
    setMsg('');
    const next = name.trim();
    // emailNotifications is kept as-is here; it is changed on the Preferences page
    if (await profile.act('/profile', 'PATCH', { name: next, emailNotifications: p.emailNotifications })) {
      setSaved(next);
      setTyped(null);
      setMsg('Profile saved.');
    }
  }

  return <>
    <h1>Profile</h1>
    {profile.error && <p className="error">{profile.error}</p>}
    <div className="acct">
      <div className="acct-card">
        <span className="avatar">{(baseline || email || '?')[0].toUpperCase()}</span>
        <h3>{baseline || 'Your account'}</h3>
        <small>{email || 'Loading…'}</small>
        <span className={`pill-s ${health.data?.status ? 'ok' : ''}`}>● Server {health.data?.status || 'checking'}</span>
      </div>
      {p && <form onSubmit={save} className="box stack">
        <h3>Personal details</h3>
        <label>Display name <input name="displayName" value={name} onChange={(e) => { setTyped(e.target.value); setMsg(''); }} required maxLength={80} /></label>
        <label>Email <input value={email || ''} disabled readOnly /></label>
        <button disabled={!changed}>Save changes</button>
        {!changed && !msg && <small className="muted">Change your name to enable saving.</small>}
        {msg && <p role="status" className="ok-msg">{msg}</p>}
      </form>}
    </div>
  </>;
}
