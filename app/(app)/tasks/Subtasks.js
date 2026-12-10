'use client';
import { useState } from 'react';
import { fromInput, show, toInput } from '../../../lib/time';

export function SubtaskFields({ value, onChange, maxDeadline }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  return <>
    <input aria-label="Subtask title" placeholder="Subtask title" required maxLength={200} value={value.title} onChange={set('title')} />
    <label>Due (optional) <input type="datetime-local" max={maxDeadline || undefined} value={value.deadline} onChange={set('deadline')} /></label>
    <label>Remind (hours before) <input type="number" min="1" max="168" placeholder="24" disabled={!value.deadline} value={value.reminderHoursBefore} onChange={set('reminderHoursBefore')} /></label>
  </>;
}

export const EMPTY_SUBTASK = { title: '', deadline: '', reminderHoursBefore: '' };

export const toSubtask = (v) => ({
  title: v.title.trim(),
  ...(v.deadline && {
    deadline: fromInput(v.deadline),
    reminderHoursBefore: v.reminderHoursBefore ? Number(v.reminderHoursBefore) : null,
  }),
});

const toForm = (s) => ({
  title: s.title,
  deadline: s.deadline ? toInput(s.deadline) : '',
  reminderHoursBefore: s.reminderHoursBefore ?? '',
});

// Only changed fields are sent, because resending a deadline makes the server email that reminder again.
function changes(before, after) {
  const body = {};
  if (after.title.trim() !== before.title) body.title = after.title.trim();
  if (after.deadline !== before.deadline) body.deadline = after.deadline ? fromInput(after.deadline) : null;
  if (after.deadline && String(after.reminderHoursBefore) !== String(before.reminderHoursBefore)) {
    body.reminderHoursBefore = after.reminderHoursBefore ? Number(after.reminderHoursBefore) : null;
  }
  return body;
}

// A clear heading, a progress bar, one card per subtask, and a labelled form to add more
export function SubtaskHeading({ done, total, hint }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return <>
    <header className="sub-head">
      <h4>Subtasks</h4>
      <span className="sub-count">{hint || `${done}/${total} done`}</span>
    </header>
    {total > 0 && !hint && <div className="sub-bar" role="progressbar" aria-label="Subtask progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div>}
  </>;
}

export default function Subtasks({ task, busy, act }) {
  const [draft, setDraft] = useState(EMPTY_SUBTASK);
  const [editing, setEditing] = useState(null);
  const base = `/tasks/${task.id}/subtasks`;
  const maxDeadline = toInput(task.deadline);
  const total = task.subtasks.length;
  const done = task.subtasks.filter((s) => s.completed).length;

  async function add(e) {
    e.preventDefault();
    if (await act(base, 'POST', toSubtask(draft), 'Subtask added.')) setDraft(EMPTY_SUBTASK);
  }

  async function save(e, subtask) {
    e.preventDefault();
    const body = changes(toForm(subtask), editing.values);
    if (!Object.keys(body).length || await act(`${base}/${subtask.id}`, 'PATCH', body, 'Subtask updated.')) setEditing(null);
  }

  return <section className="sub" aria-label="Subtasks">
    <SubtaskHeading done={done} total={total} />
    {total === 0 && <p className="sub-empty">No subtasks yet. Break this task into small steps using the form below.</p>}

    {total > 0 && <ul className="sub-list">
      {task.subtasks.map((s) => <li key={s.id} className={`sub-item${s.completed ? ' done' : ''}${s.isOverdue ? ' late' : ''}`}>
        {editing?.id === s.id ? (
          <form className="sub-edit" onSubmit={(e) => save(e, s)}>
            <div className="sub-fields"><SubtaskFields value={editing.values} onChange={(values) => setEditing({ id: s.id, values })} maxDeadline={maxDeadline} /></div>
            <div className="sub-actions">
              <button disabled={busy}>Save</button>
              <button type="button" className="alt" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        ) : <>
          <div className="sub-main">
            <label className="sub-check">
              <input type="checkbox" checked={s.completed} disabled={busy} onChange={() => act(`${base}/${s.id}`, 'PATCH', { completed: !s.completed }, 'Subtask updated.')} />
              <span>{s.title}</span>
            </label>
            <div className="sub-meta">
              {s.deadline && <span className="tag">Due {show(s.deadline)}</span>}
              {s.deadline && <span className="tag">Reminder {s.reminderHoursBefore ?? 24}h before</span>}
              {s.isOverdue && <span className="tag late-tag">Overdue</span>}
            </div>
          </div>
          <div className="sub-actions">
            <button type="button" className="alt" onClick={() => setEditing({ id: s.id, values: toForm(s) })}>Edit</button>
            <button type="button" className="danger" disabled={busy} onClick={() => confirm('Remove this subtask?') && act(`${base}/${s.id}`, 'DELETE', undefined, 'Subtask removed.')}>Remove</button>
          </div>
        </>}
      </li>)}
    </ul>}

    <form className="sub-add" onSubmit={add}>
      <h5>Add a subtask</h5>
      <div className="sub-fields"><SubtaskFields value={draft} onChange={setDraft} maxDeadline={maxDeadline} /></div>
      <button className="alt" disabled={busy}>+ Add subtask</button>
    </form>
  </section>;
}
