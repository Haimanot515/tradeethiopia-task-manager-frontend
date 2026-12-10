'use client';
import { useEffect, useState } from 'react';
import { useApi } from '../../../lib/useApi';

const THEMES = [['light', 'Light', '☀️'], ['dark', 'Dark', '🌙'], ['system', 'System', '💻'], ['midnight', 'Midnight', '🌌'], ['ocean', 'Ocean', '🌊'], ['forest', 'Forest', '🌲'], ['violet', 'Violet', '🔮'], ['crimson', 'Crimson', '🍷'], ['sunset', 'Sunset', '🌅'], ['slate', 'Slate', '🪨'], ['sky', 'Sky', '☁️'], ['lavender', 'Lavender', '💜'], ['rose', 'Rose', '🌸'], ['sand', 'Sand', '🏜️'], ['aqua', 'Aqua', '💧']];

export default function Preferences() {
  const profile = useApi('/profile');
  const [msg, setMsg] = useState('');
  const [theme, setTheme] = useState('light');
  const p = profile.data;

  useEffect(() => setTheme(localStorage.getItem('theme') || 'light'), []);
  const pick = (t) => {
    setTheme(t);
    localStorage.setItem('theme', t);
    window.dispatchEvent(new Event('themechange'));
  };

  async function save(e) {
    e.preventDefault();
    setMsg('');
    const on = e.currentTarget.elements.emails.checked;
    if (await profile.act('/profile', 'PATCH', { name: p.name, emailNotifications: on })) setMsg('Preferences saved.');
  }

  return <>
    <h1>Preferences</h1>
    {profile.error && <p className="error">{profile.error}</p>}

    <div className="box stack pref">
      <h3>Theme</h3>
      <p className="muted" style={{ margin: 0 }}>Choose how the app looks. It is saved on this device.</p>
      <div className="themes" role="radiogroup" aria-label="Theme">
        {THEMES.map(([k, label, ico]) => (
          <button key={k} type="button" role="radio" aria-checked={theme === k} className={`theme t-${k}${theme === k ? ' on' : ''}`} onClick={() => pick(k)}>
            <span className="t-prev"><i /><i /><i /></span>
            <b>{ico} {label}</b>
          </button>
        ))}
      </div>
    </div>

    {p && <form onSubmit={save} className="box stack pref">
      <h3>Notifications</h3>
      <label className="switch">
        <input name="emails" type="checkbox" defaultChecked={p.emailNotifications} />
        <i />
        <span>Email me deadline reminders<small>We send an email before a task is due.</small></span>
      </label>
      <button>Save preferences</button>
      {msg && <p role="status" className="ok-msg">{msg}</p>}
    </form>}
  </>;
}
