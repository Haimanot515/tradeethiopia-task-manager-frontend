'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';

// Animated number that counts up from 0
function Count({ to }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const end = Number(to) || 0;
    let raf, start;
    const tick = (t) => {
      start ??= t;
      const p = Math.min(1, (t - start) / 900);
      setN(Math.round(end * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return n;
}

const TZ = 'Africa/Addis_Ababa';

// Time in Addis Ababa, whatever timezone the device is set to
function addis(d = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d);
  return { h: Number(parts.find((x) => x.type === 'hour').value), m: Number(parts.find((x) => x.type === 'minute').value) };
}

function greeting({ h }) {
  if (h >= 5 && h < 12) return ['Good morning', 'እንደምን አደሩ'];
  if (h >= 12 && h < 17) return ['Good afternoon', 'እንደምን ዋሉ'];
  if (h >= 17 && h < 21) return ['Good evening', 'እንደምን አመሹ'];
  return ['Good night', 'መልካም ሌሊት'];
}

// Ethiopian clock: the day starts at sunrise, so 6:00 AM is 12:00
function ethiopianClock({ h, m }) {
  const eh = ((h + 6) % 12) || 12;
  const period = h >= 6 && h < 12 ? 'ጠዋት' : h >= 12 && h < 18 ? 'ከሰዓት' : h >= 18 ? 'ማታ' : 'ሌሊት';
  return `${eh}:${String(m).padStart(2, '0')} ${period}`;
}

function ethiopianDate(d = new Date()) {
  try { return d.toLocaleDateString('am-ET-u-ca-ethiopic', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  catch { return ''; }
}

export default function Dashboard() {
  const [d, setD] = useState(null), [error, setError] = useState('');
  const [go, setGo] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { api('/dashboard').then(setD).catch((e) => setError(e.message)); }, []);
  useEffect(() => { if (d) { const t = setTimeout(() => setGo(true), 80); return () => clearTimeout(t); } }, [d]);

  if (error) return <p className="error">{error}</p>;
  if (!d) return (
    <div className="dash">
      <div className="sk sk-h" />
      <div className="d-stats">{[0, 1, 2, 3].map((i) => <div key={i} className="sk sk-card" />)}</div>
      <p className="muted">Loading… the server may take a minute to wake.</p>
    </div>
  );

  const pct = Math.max(0, Math.min(100, Number(d.completionPercentage) || 0));
  const C = 2 * Math.PI * 54;
  const cards = [
    ['Total tasks', d.total, '📋', 'c-all'],
    ['Pending', d.pending, '⏳', 'c-pend'],
    ['In progress', d.inProgress, '🚀', 'c-prog'],
    ['Completed', d.completed, '✅', 'c-done'],
  ];
  const total = d.total || 1;
  const bars = [['Pending', d.pending, 'c-pend'], ['In progress', d.inProgress, 'c-prog'], ['Completed', d.completed, 'c-done'], ['Overdue', d.overdue, 'c-over']];

  return (
    <div className="dash">
      {d.overdue > 0 && <Link href="/tasks" className="alert-d"><span>⚠️</span><b>{d.overdue} overdue</b> View and fix them →</Link>}

      <div className="hero-d">
        <div>
          <h1>{greeting(addis(now))[0]}</h1>
          <p>{d.overdue > 0 ? `You have ${d.overdue} overdue ${d.overdue === 1 ? 'task' : 'tasks'}. Let's clear ${d.overdue === 1 ? 'it' : 'them'} first.` : d.total ? 'Nothing is overdue. Keep up the good work!' : 'Create your first task to get started.'}</p>
          <div className="d-actions">
            <Link href="/tasks?new=1" className="d-btn gold">+ Add task</Link>
            <Link href="/board" className="d-btn">Open board</Link>
            <Link href="/calendar" className="d-btn">Calendar</Link>
          </div>
        </div>
        <div className="ring" aria-label={`${pct}% complete`}>
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="54" className="ring-bg" />
            <circle cx="60" cy="60" r="54" className="ring-fg" style={{ strokeDasharray: C, strokeDashoffset: go ? C * (1 - pct / 100) : C }} />
          </svg>
          <div><b><Count to={pct} />%</b><small>Complete</small></div>
        </div>
      </div>

      <div className="d-stats">
        {cards.map(([k, v, ico, cls], i) => (
          <div key={k} className={`d-card ${cls}`} style={{ '--i': i }}>
            <span className="d-ico">{ico}</span>
            <b><Count to={v} /></b>
            <small>{k}</small>
          </div>
        ))}
      </div>

      <div className="d-panel" style={{ '--i': 4 }}>
        <h3>Task breakdown</h3>
        {bars.map(([k, v, cls]) => (
          <div key={k} className="d-bar">
            <span>{k}</span>
            <div className="track"><i className={cls} style={{ width: go ? `${Math.min(100, (v / total) * 100)}%` : 0 }} /></div>
            <b>{v}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
