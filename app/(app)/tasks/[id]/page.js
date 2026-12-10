'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useApi } from '../../../../lib/useApi';
import { show } from '../../../../lib/time';

export default function TaskDetail() {
  const { id } = useParams();
  const { data: t, error } = useApi(`/tasks/${id}`);
  if (error) return <p className="error">{error}</p>;
  if (!t) return <p>Loading…</p>;
  return <div className="box">
    <h1 className="keep-title">{t.title}</h1>
    <p>{t.description || 'No description.'}</p>
    <p>Due {show(t.deadline)} {t.isOverdue && <b className="error">Overdue</b>}</p>
    <p>Priority: {t.priority}. Status: {t.status.replace('_', ' ')}.</p>
    <section className="sub" aria-label="Subtasks">
      <header className="sub-head"><h4>Subtasks</h4><span className="sub-count">{t.subtasks.filter((s) => s.completed).length}/{t.subtasks.length} done</span></header>
      {!t.subtasks.length ? <p className="sub-empty">This task has no subtasks.</p> : <ul className="sub-list">
        {t.subtasks.map((s) => <li key={s.id} className={`sub-item${s.completed ? ' done' : ''}${s.isOverdue ? ' late' : ''}`}>
          <div className="sub-main">
            <span className="sub-check"><span>{s.title}</span></span>
            <div className="sub-meta">
              {s.deadline && <span className="tag">Due {show(s.deadline)}</span>}
              {s.completed && <span className="tag">Done</span>}
              {s.isOverdue && <span className="tag late-tag">Overdue</span>}
            </div>
          </div>
        </li>)}
      </ul>}
    </section>
    <small>Created {show(t.createdAt)}. Updated {show(t.updatedAt)}.</small>
    <p><Link href="/tasks">Back to tasks</Link></p>
  </div>;
}
