'use client';
import { useState } from 'react';
import { api, clearSession } from '../../../lib/api';

export default function Security() {
  const [msg, setMsg] = useState('');
  async function logoutAll() {
    if (!confirm('Log out of every device?')) return;
    try { await api('/auth/logout-all', 'POST'); clearSession(); location.href = '/'; } catch (e) { setMsg(e.message); }
  }
  return <>
    <h1>Security</h1>
    <div className="box stack pref">
      <h3>Active sessions</h3>
      <p className="muted" style={{ margin: 0 }}>Signed in on a shared or lost device? End every session at once. You will need to log in again.</p>
      <button className="danger" onClick={logoutAll}>Log out of every device</button>
      {msg && <p role="alert" className="error">{msg}</p>}
    </div>
  </>;
}
