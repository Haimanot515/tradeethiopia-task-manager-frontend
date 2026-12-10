'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useApi } from '../../../lib/useApi';
import { show } from '../../../lib/time';

export default function Board() {
  const { data, error, act } = useApi('/tasks/views/board');
  const [drag, setDrag] = useState(null); // { id, from }
  const [over, setOver] = useState('');

  const drop = (to) => {
    setOver('');
    if (drag && drag.from !== to) act(`/tasks/${drag.id}`, 'PATCH', { status: to });
    setDrag(null);
  };

  return <>
    <h1 className="pg-title">Board <small>Drag a card to move it</small></h1>
    {error && <p className="error">{error}</p>}
    {!data ? <div className="kbb">{[0, 1, 2].map((i) => <div key={i} className="sk sk-col" />)}</div> : (
      <div className="kbb">
        {Object.entries(data.columns).map(([status, col], ci) => (
          <section key={status} className={`kbb-col${over === status ? ' over' : ''}`} style={{ '--i': ci }}
            onDragOver={(e) => { e.preventDefault(); setOver(status); }} onDragLeave={() => setOver('')} onDrop={() => drop(status)}>
            <h2>{status.replace('_', ' ')} <span>{col.count}</span></h2>
            {!col.items.length && <p className="empty">Drop tasks here</p>}
            {col.items.map((t, i) => (
              <div key={t.id} draggable className={`kbb-card${drag?.id === t.id ? ' dragging' : ''}${t.isOverdue ? ' late' : ''}`} style={{ '--i': i }}
                onDragStart={() => setDrag({ id: t.id, from: status })} onDragEnd={() => { setDrag(null); setOver(''); }}>
                <i className={`pri ${String(t.priority).toLowerCase()}`} />
                <Link href={`/tasks/${t.id}`}>{t.title}</Link>
                <small>📅 {show(t.deadline)} {t.isOverdue && <b className="error">Overdue</b>}</small>
                <select aria-label="Move to" value={t.status} onChange={(e) => act(`/tasks/${t.id}`, 'PATCH', { status: e.target.value })}>
                  {Object.keys(data.columns).map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            ))}
          </section>
        ))}
      </div>
    )}
  </>;
}
