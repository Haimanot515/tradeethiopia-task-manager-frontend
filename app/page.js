'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { hasSession } from '../lib/api';
import AuthModal from './AuthModal';
import './landing.css';
import './landing.responsive.css';

const WORDS = ['plan your day', 'track progress', 'meet deadlines', 'stay organised'];

const START = {
  todo: [{ id: 'a', t: 'Send export documents', tag: 'hi', d: 'Fri' }, { id: 'b', t: 'Book shipping', tag: 'mid', d: 'Mon' }],
  doing: [{ id: 'c', t: 'Supplier call', tag: 'mid', d: 'Today' }, { id: 'd', t: 'Prepare invoice', tag: 'lo', d: 'Tue' }],
  done: [{ id: 'e', t: 'Weekly report', tag: 'lo', d: 'Mon' }],
};
const COLS = [['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']];

const GUIDE = [
  { icon: '👤', title: 'Create your account', text: 'Click Register, enter your name, email and a password, then type the 6-digit code we email you.' },
  { icon: '📝', title: 'Add your tasks', text: 'Open Tasks and add a title, a priority (High, Medium, Low), a category and a due date.' },
  { icon: '🗂️', title: 'Organise on the board', text: 'Group work into categories and move tasks across the board as they go from to-do to done.' },
  { icon: '📅', title: 'Plan on the calendar', text: 'See every deadline by day. Spot busy days early and spread your work out.' },
  { icon: '⏰', title: 'Get reminded', text: 'We email you before a task is due and show alerts in your notification centre.' },
];

function Preview({ step }) {
  // Small animated mock for each step (re-mounted on change so animations replay)
  if (step === 0) return (
    <div className="pv" key={0}>
      <div className="pv-title">Create account</div>
      <div className="pv-in"><i className="type" style={{ '--w': '9ch' }}>Haimanot</i></div>
      <div className="pv-in"><i className="type" style={{ '--w': '17ch', '--dl': '.9s' }}>you@example.com</i></div>
      <div className="pv-code">{[4, 8, 1, 5, 9, 2].map((n, i) => <b key={i} style={{ '--i': i }}>{n}</b>)}</div>
      <div className="pv-btn">Verify ✓</div>
    </div>
  );
  if (step === 1) return (
    <div className="pv" key={1}>
      <div className="pv-title">New task</div>
      <div className="pv-in"><i className="type" style={{ '--w': '20ch' }}>Send export documents</i></div>
      <div className="pv-row"><span className="chip hi pop" style={{ '--i': 1 }}>High</span><span className="chip pop" style={{ '--i': 2 }}>Documents</span><span className="chip pop" style={{ '--i': 3 }}>📅 Fri 12</span></div>
      <div className="pv-btn">Add task</div>
      <div className="pv-task pop" style={{ '--i': 5 }}><span className="chk" />Send export documents<small>Fri</small></div>
    </div>
  );
  if (step === 2) return (
    <div className="pv" key={2}>
      <div className="pv-title">Board</div>
      <div className="pv-cols">
        {['To do', 'Doing', 'Done'].map((c, ci) => (
          <div key={c}><small>{c}</small>
            <div className={`pv-card pop${ci === 1 ? ' move' : ''}`} style={{ '--i': ci }}>{['Call buyer', 'Prepare invoice', 'Weekly report'][ci]}</div>
            {ci === 0 && <div className="pv-card pop" style={{ '--i': 3 }}>Book shipping</div>}
          </div>
        ))}
      </div>
    </div>
  );
  if (step === 3) return (
    <div className="pv" key={3}>
      <div className="pv-title">December</div>
      <div className="pv-cal">
        {Array.from({ length: 21 }, (_, i) => <span key={i} className={[3, 9, 14].includes(i) ? 'mark pop' : i === 10 ? 'today' : ''} style={{ '--i': i % 7 }}>{i + 1}</span>)}
      </div>
    </div>
  );
  return (
    <div className="pv" key={4}>
      <div className="pv-title">Reminders</div>
      <div className="pv-note pop" style={{ '--i': 0 }}><span>✉️</span><div><b>Email sent</b><small>“Send export documents” is due tomorrow</small></div></div>
      <div className="pv-note pop" style={{ '--i': 2 }}><span>🔔</span><div><b>In-app alert</b><small>2 tasks due today</small></div></div>
      <div className="pv-note ok pop" style={{ '--i': 4 }}><span>✅</span><div><b>Task completed</b><small>Nice work, on time!</small></div></div>
    </div>
  );
}

export default function Home() {
  const [signedIn, setSignedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [auth, setAuth] = useState(null); // null | 'login' | 'register'
  const [word, setWord] = useState({ i: 0, n: 0, del: false });
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [email, setEmail] = useState('');
  const [lists, setLists] = useState(START);
  const [over, setOver] = useState('');
  const [drag, setDrag] = useState(null); // { from, id }
  const [draft, setDraft] = useState({});

  useEffect(() => setSignedIn(hasSession()), []);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  // Typewriter in hero
  useEffect(() => {
    const full = WORDS[word.i];
    let t;
    if (!word.del && word.n < full.length) t = setTimeout(() => setWord({ ...word, n: word.n + 1 }), 85);
    else if (!word.del) t = setTimeout(() => setWord({ ...word, del: true }), 1500);
    else if (word.n > 0) t = setTimeout(() => setWord({ ...word, n: word.n - 1 }), 40);
    else t = setTimeout(() => setWord({ i: (word.i + 1) % WORDS.length, n: 0, del: false }), 250);
    return () => clearTimeout(t);
  }, [word]);

  // Auto-advance the how-to steps
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setStep((s) => (s + 1) % GUIDE.length), 5000);
    return () => clearInterval(t);
  }, [paused]);

  // Reveal-on-scroll
  useEffect(() => {
    const els = document.querySelectorAll('.landing .rv');
    if (!('IntersectionObserver' in window)) return els.forEach((el) => el.classList.add('in'));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Mobile menu: Esc closes it, and it closes by itself when the screen grows to desktop size
  useEffect(() => {
    if (!menu) return;
    const onKey = (e) => e.key === 'Escape' && setMenu(false);
    const mq = window.matchMedia('(max-width: 52rem)');
    const onChange = (e) => !e.matches && setMenu(false);
    window.addEventListener('keydown', onKey);
    mq.addEventListener('change', onChange);
    return () => { window.removeEventListener('keydown', onKey); mq.removeEventListener('change', onChange); };
  }, [menu]);

  const open = (m) => { setMenu(false); setAuth(m); };
  const drop = (to) => {
    setOver('');
    if (!drag || drag.from === to) return setDrag(null);
    setLists((L) => {
      const card = L[drag.from].find((c) => c.id === drag.id);
      return { ...L, [drag.from]: L[drag.from].filter((c) => c.id !== drag.id), [to]: [...L[to], card] };
    });
    setDrag(null);
  };
  const addCard = (col, e) => {
    e.preventDefault();
    const t = (draft[col] || '').trim();
    if (!t) return;
    setLists((L) => ({ ...L, [col]: [...L[col], { id: String(Date.now()), t, tag: 'lo', d: 'New' }] }));
    setDraft((d) => ({ ...d, [col]: '' }));
  };
  const cta = signedIn
    ? <Link href="/dashboard" className="btn btn-primary btn-lg">Open dashboard →</Link>
    : <button className="btn btn-primary btn-lg" onClick={() => open('register')}>Get started free →</button>;

  return (
    <div className="landing">
      <header className={`top${scrolled || menu ? ' scrolled' : ''}${menu ? ' menu-open' : ''}`}>
        <div className="wrap">
          <a href="#top" className="logo"><i>✓</i><span className="logo-text">TradeEthiopia<small>Task Manager</small></span></a>
          <div id="site-menu" className={`links${menu ? ' open' : ''}`} onClick={() => setMenu(false)}>
            <a href="#how">How to use</a>
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
            {/* Phones and small tablets: Login and Register live inside the dropdown */}
            <div className="menu-actions">
              {signedIn ? (
                <Link href="/dashboard" className="btn btn-primary">Open dashboard</Link>
              ) : (
                <>
                  <button className="btn btn-ghost" onClick={() => open('login')}>Login</button>
                  <button className="btn btn-primary" onClick={() => open('register')}>Register</button>
                </>
              )}
            </div>
          </div>
          {/* Desktop only: hidden on small screens (they use the dropdown above) */}
          <div className="actions">
            {signedIn ? (
              <Link href="/dashboard" className="btn btn-primary">Open dashboard</Link>
            ) : (
              <>
                <button className="btn btn-ghost" onClick={() => open('login')}>Login</button>
                <button className="btn btn-primary" onClick={() => open('register')}>Register</button>
              </>
            )}
            <button className="burger" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} aria-controls="site-menu" onClick={() => setMenu(!menu)}>
              <span className="burger-ico" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      {menu && <div className="menu-scrim" onClick={() => setMenu(false)} aria-hidden="true" />}

      {/* HERO */}
      <div className="hero" id="top">
        <div className="wrap">
          <div>
            <h1 className="rv">Capture, organise and finish your tasks.<br />Use it to <em>{WORDS[word.i].slice(0, word.n)}</em><span className="caret" /></h1>
            <p className="lead rv" style={{ '--d': '.1s' }}>Keep every task, deadline and reminder in one simple board. Everyone on your team sees what is planned, what is in progress and what is done.</p>
            {signedIn ? (
              <div className="cta rv" style={{ '--d': '.2s' }}><Link href="/dashboard" className="btn btn-primary btn-lg">Open dashboard →</Link></div>
            ) : (
              null
            )}
            <p className="fine rv" style={{ '--d': '.3s' }}>No credit card needed. Verify your email with a 6-digit code.</p>
          </div>

          <div className="art rv" style={{ '--d': '.2s' }} aria-hidden="true">
            <div className="art-board">
              {[['To do', ['Send export documents', 'Book shipping']], ['Doing', ['Supplier call', 'Prepare invoice']], ['Done', ['Weekly report']]].map(([h, cards], ci) => (
                <div className="art-col" key={h}>
                  <b>{h}</b>
                  {cards.map((c, i) => <div key={c} className={`art-card${ci === 0 && i === 0 ? ' hop' : ''}`}><i className={`bar ${['hi', 'mid', 'lo'][(ci + i) % 3]}`} />{c}</div>)}
                </div>
              ))}
            </div>
            <div className="art-float f1"><span>⏰</span><div><b>Due tomorrow</b><small>Send export documents</small></div></div>
            <div className="art-float f2"><span>✅</span><div><b>12 tasks done</b><small>This week</small></div></div>
          </div>
        </div>
      </div>

      {/* LIVE BOARD */}
      <section id="board">
        <div className="wrap">
          <div className="center">
            <span className="eyebrow rv">Try it now</span>
            <h2 className="title rv">Drag cards across your board</h2>
            <p className="sub rv">This is a live demo. Drag a card to another list, or type a title and press Enter to add one.</p>
          </div>
          <div className="kb rv">
            {COLS.map(([key, title]) => (
              <div key={key} className={`kb-col${over === key ? ' over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setOver(key); }} onDragLeave={() => setOver('')} onDrop={() => drop(key)}>
                <h3>{title} <span>{lists[key].length}</span></h3>
                {lists[key].map((c) => (
                  <div key={c.id} className={`kb-card${drag?.id === c.id ? ' dragging' : ''}`} draggable
                    onDragStart={() => setDrag({ from: key, id: c.id })} onDragEnd={() => { setDrag(null); setOver(''); }}>
                    <i className={`bar ${c.tag}`} />
                    <span>{c.t}</span>
                    <small>📅 {c.d}</small>
                  </div>
                ))}
                <form onSubmit={(e) => addCard(key, e)}>
                  <input placeholder="+ Add a card" value={draft[key] || ''} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} maxLength={60} />
                </form>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW TO USE */}
      <section id="how" className="alt-bg">
        <div className="wrap">
          <div className="center">
            <span className="eyebrow rv">How to use</span>
            <h2 className="title rv">From sign-up to done in 5 steps</h2>
            <p className="sub rv">Follow the steps below. The preview on the right shows what you will see in the app.</p>
          </div>
          <div className="guide rv" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <ol className="guide-list">
              {GUIDE.map((g, i) => (
                <li key={g.title}>
                  <button className={i === step ? 'on' : ''} onClick={() => { setStep(i); setPaused(true); }}>
                    <span className="num">{i + 1}</span>
                    <span><b>{g.icon} {g.title}</b><small>{g.text}</small></span>
                    {i === step && !paused && <em className="bar" />}
                  </button>
                </li>
              ))}
            </ol>
            <div className="guide-view" aria-hidden="true"><Preview step={step} /></div>
          </div>
          <div className="center rv" style={{ marginTop: '2.5rem' }}>{cta}</div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features">
        <div className="wrap">
          <div className="center">
            <span className="eyebrow rv">Features</span>
            <h2 className="title rv">Everything you need, nothing you don't</h2>
          </div>
          <div className="grid">
            {[
              ['✅', 'Tasks with priorities', 'High, Medium and Low tags, due dates and categories keep your list clear.'],
              ['🗂️', 'Kanban board', 'See what is planned, in progress and finished in one view.'],
              ['📅', 'Calendar planning', 'Every deadline on a calendar so busy days never surprise you.'],
              ['⏰', 'Email reminders', 'A nudge in your inbox before each deadline.'],
              ['🔔', 'Notifications', 'An in-app centre for everything due and everything that changed.'],
              ['🔐', 'Verified & secure', 'One-time email codes protect sign-up, login and password reset.'],
            ].map(([ico, t, d], i) => (
              <article key={t} className="card rv" style={{ '--d': `${(i % 3) * 0.1}s` }}>
                <div className="ico">{ico}</div><h3>{t}</h3><p>{d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="alt-bg">
        <div className="wrap">
          <div className="center">
            <span className="eyebrow rv">FAQ</span>
            <h2 className="title rv">Questions, answered</h2>
          </div>
          <div className="faq">
            {[
              ['How do I log in?', 'Click Login (top right), enter your email and password, then confirm with the 6-digit code from your email.'],
              ['I forgot my password.', 'Click Login, then "Forgot password?". We email you a code so you can set a new one.'],
              ['Will I get reminders?', 'Yes. We email your verified address before a task is due.'],
              ['Can I use it on my phone?', 'Yes. The app works on phones, tablets and computers.'],
            ].map(([q, a], i) => (
              <details key={q} className="rv" style={{ '--d': `${i * 0.06}s` }}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="final" style={{ paddingTop: '6rem' }}>
        <div className="wrap">
          <div className="box2 rv">
            <h2>Ready to take control of your tasks?</h2>
            <p>Create your free account in under a minute.</p>
            <div className="cta">
              {cta}
              {!signedIn && <button className="btn btn-ghost btn-lg" onClick={() => open('login')}>Login</button>}
            </div>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <span>© {new Date().getFullYear()} TradeEthiopia Task Manager</span>
          <span><a href="#how">How to use</a><a href="#features">Features</a><a href="#faq">FAQ</a></span>
        </div>
      </footer>

      {auth && <AuthModal key={auth} initialMode={auth} initialEmail={email} onClose={() => setAuth(null)} />}
    </div>
  );
}
