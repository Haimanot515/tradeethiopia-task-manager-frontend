'use client';
import { useState } from 'react';
import { useApi } from '../../../lib/useApi';

export default function Profile() {
  const profile = useApi('/profile'), me = useApi('/auth/me'), health = useApi('/health');
  const [msg, setMsg] = useState('');
  const p = profile.data;
  const email = me.data?.email || me.data?.user?.email;

  async function save(e) {
    e.preventDefault();
    setMsg('');
    // emailNotifications is kept as-is here; it is changed on the Preferences page
    if (await profile.act('/profile', 'PATCH', { name: e.currentTarget.elements.displayName.value, emailNotifications: p.emailNotifications })) setMsg('Profile saved.');
  }

  return <>
    <h1>Profile</h1>
    {profile.error && <p className="error">{profile.error}</p>}
    <div className="acct">
      <div className="acct-card">
        <span className="avatar">{(p?.name || email || '?')[0].toUpperCase()}</span>
        <h3>{p?.name || 'Your account'}</h3>
        <small>{email || 'Loading…'}</small>
        <span className={`pill-s ${health.data?.status ? 'ok' : ''}`}>● Server {health.data?.status || 'checking'}</span>
      </div>
      {p && <form onSubmit={save} className="box stack">
        <h3>Personal details</h3>
        <label>Display name <input name="displayName" defaultValue={p.name} required maxLength={80} /></label>
        <label>Email <input value={email || ''} disabled readOnly /></label>
        <button>Save changes</button>
        {msg && <p role="status" className="ok-msg">{msg}</p>}
      </form>}
    </div>
  </>;
}
