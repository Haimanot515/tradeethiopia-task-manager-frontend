'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, clearSession, hasSession } from '../../lib/api';
import './app.css';
import './responsive.css';

const LINKS = [
  ['dashboard', 'Dashboard', '📊'],
  ['tasks', 'Tasks', '✅'],
  ['categories', 'Categories', '🏷️'],
  ['board', 'Board', '🗂️'],
  ['calendar', 'Calendar', '📅'],
  ['notifications', 'Notifications', '🔔'],
  'Account',
  ['profile', 'Profile', '👤'],
  ['preferences', 'Preferences', '⚙️'],
  ['security', 'Security', '🔒'],
  ['activity', 'Recent activity', '🕘'],
];

export default function Private({ children }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState('light'); // resolved: 'light' | 'dark'
  const path = usePathname();
  const router = useRouter();
  useEffect(() => { if (hasSession()) setReady(true); else location.replace('/'); }, []);
  useEffect(() => setOpen(false), [path]);
  // Theme chosen on the Preferences page (stored in this browser)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = localStorage.getItem('theme') || 'light';
      setTheme(t === 'system' ? (mq.matches ? 'dark' : 'light') : t);
    };
    apply();
    window.addEventListener('themechange', apply);
    mq.addEventListener('change', apply);
    return () => { window.removeEventListener('themechange', apply); mq.removeEventListener('change', apply); };
  }, []);
  // Mobile drawer: Esc closes it, page scroll is locked while it is open, and it closes when the screen grows to desktop size
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const mq = window.matchMedia('(max-width: 52rem)');
    const onChange = (e) => !e.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    mq.addEventListener('change', onChange);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); mq.removeEventListener('change', onChange); };
  }, [open]);
  if (!ready) return <div className="shell-load"><span className="spin" />Loading…</div>;

  const logout = async () => {
    await api('/auth/logout', 'POST').catch(() => {});
    clearSession(); location.href = '/';
  };
  const current = LINKS.find((x) => Array.isArray(x) && path.startsWith(`/${x[0]}`));

  return (
    <div className="shell" data-theme={theme}>
      <aside id="app-sidebar" className={`side${open ? ' open' : ''}`}>
        <Link href="/dashboard" className="s-logo"><i>✓</i><span>TradeEthiopia<small>Task Manager</small></span></Link>
        <nav className="s-nav" aria-label="Main">
          {LINKS.map((x, i) => !Array.isArray(x) ? <span key={x} className="s-sep">{x}</span> : (([l, label, ico]) => (
            <Link key={l} href={`/${l}`} className={path.startsWith(`/${l}`) ? 'on' : ''} style={{ '--i': i }}>
              <span className="s-ico">{ico}</span>{label}
            </Link>
          ))(x))}
        </nav>
        <button className="s-out" onClick={logout}><span className="s-ico">🚪</span>Log out</button>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="body">
        <header className="bar">
          <button className="s-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="app-sidebar" onClick={() => setOpen(!open)}>☰</button>
          <h2>{current ? current[1] : 'TradeEthiopia'}</h2>
          <span className="bar-date">📅 {new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Addis_Ababa', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
          <a href="/tasks?new=1" className="bar-add" onClick={(e) => { e.preventDefault(); router.push(`/tasks?new=${Date.now()}`); }}>+ New task</a>
        </header>
        <div className="content" key={path}>{children}</div>
      </div>
    </div>
  );
}
