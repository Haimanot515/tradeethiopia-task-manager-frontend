'use client';
import { useEffect, useRef, useState } from 'react';
import { useApi } from '../../../lib/useApi';

const TZ = 'Africa/Addis_Ababa';
const ICON = { task: '✅', auth: '🔐', profile: '👤', category: '🏷️', notification: '🔔', payment: '💳' };
const LABEL = {
  'auth.token_refreshed': 'Session renewed',
  'auth.login': 'Logged in',
  'auth.logout': 'Logged out',
  'auth.logout_all': 'Logged out of every device',
  'auth.register': 'Account created',
  'auth.registered': 'Account created',
  'auth.password_reset': 'Password changed',
  'auth.email_verified': 'Email verified',
};
const noise = (a) => /token[_.\s]?refresh/i.test(a);

function describe(action = '') {
  const key = String(action).toLowerCase().replace(/\s+/g, '_');
  const [res, ...rest] = key.split('.');
  const text = LABEL[key] || (rest.length
    ? `${res[0].toUpperCase()}${res.slice(1)} ${rest.join(' ').replaceAll('_', ' ')}`
    : key.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase()));
  const verb = rest.join('_');
  const tone = /delet|remov/.test(verb) ? 'bad' : /complet|creat|regist|verif/.test(verb) ? 'good' : 'plain';
  return { text, icon: ICON[res] || '📌', tone };
}

const dayKey = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ });
function dayLabel(iso) {
  const k = dayKey(iso), now = Date.now();
  if (k === dayKey(now)) return 'Today';
  if (k === dayKey(now - 864e5)) return 'Yesterday';
  return new Date(iso).toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
const clock = (iso) => new Date(iso).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

export default function Activity() {
  const [page, setPage] = useState(1);
  const [all, setAll] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !menuRef.current?.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [menu]);
  const log = useApi(`/audit-logs/me?page=${page}&limit=30`);

  const items = (log.data?.items || []).filter((a) => all || !noise(a.action));
  const groups = [];
  for (const a of items) {
    const label = dayLabel(a.createdAt);
    const g = groups[groups.length - 1];
    if (g && g.label === label) g.items.push(a); else groups.push({ label, items: [a] });
  }

  return <>
    <h1 className="pg-title">Recent activity <small>What happened in your account</small></h1>
    {log.error && <p className="error">{log.error}</p>}
    <div className="act-bar" ref={menuRef}>
      <button type="button" className="act-kebab" aria-label="Filter activity" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
      </button>
      {menu && (
        <div className="act-menu" role="menu">
          <label role="menuitemcheckbox" aria-checked={all}>
            <input type="checkbox" checked={all} onChange={(e) => { setAll(e.target.checked); setMenu(false); }} />
            Show background events
          </label>
        </div>
      )}
    </div>
    {!log.data ? <div className="sk sk-h" /> : <>
      {!groups.length && <p className="muted">No activity to show on this page.</p>}
      {groups.map((g) => (
        <section key={g.label} className="act-day">
          <h3>{g.label}</h3>
          {g.items.map((a) => {
            const d = describe(a.action);
            return (
              <div key={a._id} className={`act-item ${d.tone}${noise(a.action) ? ' dim' : ''}`}>
                <span className="act-ico">{d.icon}</span>
                <b>{d.text}</b>
                <small title={new Date(a.createdAt).toLocaleString('en-GB', { timeZone: TZ })}>{clock(a.createdAt)}</small>
              </div>
            );
          })}
        </section>
      ))}
      <div className="row act-pager">
        <button className="alt" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button>
        <small>Page {page} of {log.data.totalPages || 1}</small>
        <button className="alt" disabled={page >= log.data.totalPages} onClick={() => setPage(page + 1)}>Older →</button>
      </div>
    </>}
  </>;
}
