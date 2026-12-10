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
    <ul>{t.subtasks.map((s) => <li key={s.id}>{s.title} {s.completed && '(done)'} {s.deadline && `· due ${show(s.deadline)}`} {s.isOverdue && <b className="error">Overdue</b>}</li>)}</ul>
    <small>Created {show(t.createdAt)}. Updated {show(t.updatedAt)}.</small>
    <p><Link href="/tasks">Back to tasks</Link></p>
  </div>;
}
