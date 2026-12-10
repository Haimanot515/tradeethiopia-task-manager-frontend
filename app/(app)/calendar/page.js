'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useApi } from '../../../lib/useApi';
import { today } from '../../../lib/time';

export default function Calendar() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [y, m] = month.split('-').map(Number);
  const { data, error } = useApi(`/tasks/views/month?year=${y}&month=${m}`);
  return <>
    <h1>Calendar</h1>
    <input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
    {error && <p className="error">{error}</p>}
    {!data ? <p>Loading…</p> : <div className="stats">
      {data.days.map((d) => <div key={d.date} className={`box ${d.overdue ? 'overdue' : ''}`}>
        <strong>{d.date.slice(8)}</strong>
        {d.tasks.map((t) => <div key={t.id}><Link href={`/tasks/${t.id}`}>{t.title}</Link>{t.isOverdue && ' (overdue)'}</div>)}
      </div>)}
    </div>}
  </>;
}
