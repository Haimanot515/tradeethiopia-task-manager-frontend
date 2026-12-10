'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '../../../lib/api';
import { fromInput, show, today, toInput } from '../../../lib/time';
import Subtasks, { EMPTY_SUBTASK, SubtaskFields, SubtaskHeading, toSubtask } from './Subtasks';

const PRIORITY = ['low', 'medium', 'high'], STATUS = ['pending', 'in_progress', 'completed'];
const ERRORS = {
  subtask_deadline_after_task_deadline: 'A subtask cannot be due after its task.',
  task_deadline_before_subtask_deadline: 'The task cannot be due before one of its subtasks.',
  subtask_reminder_requires_deadline: 'Set a due date before adding a reminder.',
};
const opts = (list) => list.map((v) => <option key={v} value={v}>{v.replace('_', ' ')}</option>);

// Opens the new-task form when the page is opened with ?new=...
function OpenNew({ onOpen }) {
  const v = useSearchParams().get('new');
  useEffect(() => { if (v) onOpen(); }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function Tasks() {
  const [q, setQ] = useState({ view: 'all', date: today(), year: today().slice(0, 4), search: '', status: '', priority: '', categoryId: '', sortBy: 'deadline', order: 'asc', page: 1 });
  const [data, setData] = useState(null), [cats, setCats] = useState([]);
  const [edit, setEdit] = useState(null), [error, setError] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);

  const [drafts, setDrafts] = useState([]), [due, setDue] = useState('');
  useEffect(() => { setDrafts([]); setDue(edit?.deadline ? toInput(edit.deadline) : ''); }, [edit]);

  const load = useCallback(async () => {
    const { view, date, year, ...rest } = q;
    const params = new URLSearchParams(Object.entries(rest).filter(([, v]) => v));
    if (view === 'week' || view === 'day') params.set('date', date);
    if (view === 'year') params.set('year', year);
    try { setData(await api(`/tasks${view === 'all' ? '' : `/views/${view}`}?${params}`)); setError(''); }
    catch (e) { setError(e.message); }
  }, [q]);

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  useEffect(() => { api('/categories').then(setCats).catch((e) => setError(e.message)); }, []);

  const set = (k) => (e) => setQ({ ...q, [k]: e.target.value, page: 1 });

  async function act(path, method, body, done) {
    setBusy(true); setError(''); setMsg('');
    try { await api(path, method, body); setMsg(done); await load(); return true; }
    catch (e) { setError(ERRORS[e.data?.message] || e.message); return false; }
    finally { setBusy(false); }
  }

  async function save(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const body = { ...f, deadline: fromInput(f.deadline), categoryId: f.categoryId || null, reminderHoursBefore: f.reminderHoursBefore ? Number(f.reminderHoursBefore) : null };
    if (!edit.id && drafts.length) body.subtasks = drafts.map(toSubtask);
    if (await act(edit.id ? `/tasks/${edit.id}` : '/tasks', edit.id ? 'PATCH' : 'POST', body, 'Task saved.')) setEdit(null);
  }

  const categorySelect = (props, empty) => <select {...props}><option value="">{empty}</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>;

  return <>
    <h1>Tasks</h1>
    <Suspense fallback={null}><OpenNew onOpen={() => setEdit({})} /></Suspense>
    <button onClick={() => setEdit({})}>New task</button>
    {edit && <form key={edit.id || 'new'} onSubmit={save} className="stack box">
      <input name="title" aria-label="Title" placeholder="Title" required maxLength={200} defaultValue={edit.title} />
      <textarea name="description" aria-label="Description" placeholder="Description" maxLength={2000} defaultValue={edit.description} />
      <label>Deadline (Addis Ababa) <input name="deadline" type="datetime-local" required defaultValue={edit.deadline && toInput(edit.deadline)} onChange={(e) => setDue(e.target.value)} /></label>
      <select name="priority" aria-label="Priority" defaultValue={edit.priority || 'medium'}>{opts(PRIORITY)}</select>
      <select name="status" aria-label="Status" defaultValue={edit.status || 'pending'}>{opts(STATUS)}</select>
      <label>Repeat <select name="recurrence" defaultValue={edit.recurrence || 'none'}>{opts(['none', 'daily', 'weekly'])}</select></label>
      <label>Remind me (hours before, default 24) <input name="reminderHoursBefore" type="number" min="1" max="168" defaultValue={edit.reminderHoursBefore ?? ''} /></label>
      {categorySelect({ name: 'categoryId', 'aria-label': 'Category', defaultValue: edit.categoryId || '' }, 'No category')}
      {!edit.id && <section className="sub" aria-label="Subtasks">
        <SubtaskHeading total={drafts.length} hint={`${drafts.length} added`} />
        {!drafts.length && <p className="sub-empty">Optional. Break this task into small steps.</p>}
        {drafts.map((d, i) => <div key={i} className="sub-draft">
          <div className="sub-fields"><SubtaskFields value={d} maxDeadline={due} onChange={(v) => setDrafts(drafts.map((x, j) => j === i ? v : x))} /></div>
          <button type="button" className="danger" onClick={() => setDrafts(drafts.filter((_, j) => j !== i))}>Remove</button>
        </div>)}
        <button type="button" className="alt" disabled={drafts.length >= 50} onClick={() => setDrafts([...drafts, EMPTY_SUBTASK])}>+ Add subtask</button>
      </section>}
      <div className="row"><button disabled={busy}>Save task</button><button type="button" className="alt" onClick={() => setEdit(null)}>Cancel</button></div>
    </form>}

    <div className="row">
      <select aria-label="View" value={q.view} onChange={set('view')}><option value="all">All tasks</option><option value="week">Week</option><option value="day">Specific date</option><option value="year">Year</option></select>
      {(q.view === 'week' || q.view === 'day') && <input type="date" aria-label="Date" value={q.date} onChange={(e) => e.target.value && set('date')(e)} />}
      {q.view === 'year' && <input type="number" aria-label="Year" value={q.year} onChange={set('year')} />}
      <input aria-label="Search" placeholder="Search title" value={q.search} onChange={set('search')} />
      <select aria-label="Filter status" value={q.status} onChange={set('status')}><option value="">Any status</option>{opts(STATUS)}</select>
      <select aria-label="Filter priority" value={q.priority} onChange={set('priority')}><option value="">Any priority</option>{opts(PRIORITY)}</select>
      {categorySelect({ 'aria-label': 'Filter category', value: q.categoryId, onChange: set('categoryId') }, 'Any category')}
      <select aria-label="Sort by" value={q.sortBy} onChange={set('sortBy')}><option value="deadline">Sort by deadline</option><option value="priority">Sort by priority</option></select>
      <select aria-label="Order" value={q.order} onChange={set('order')}><option value="asc">Ascending</option><option value="desc">Descending</option></select>
    </div>
    {msg && <p role="status">{msg}</p>}
    {error && <p role="alert" className="error">{error}</p>}
    {!data ? <p>Loading…</p> : !data.items.length ? <p>No tasks here. Create one or change the filters.</p> :
      data.items.map((t) => <article key={t.id} className={`box ${t.isOverdue ? 'overdue' : ''}`}>
        <h3><a href={`/tasks/${t.id}`}>{t.title}</a> {t.isOverdue && <span className="error">Overdue</span>}</h3>
        <p>{t.description}</p>
        <div className="tags">
          <span className="tag">Due {show(t.deadline)}</span>
          <span className={`tag ${t.priority}`}>{t.priority} priority</span>
          <span className="tag">{t.status.replace('_', ' ')}</span>
          <span className="tag">{cats.find((c) => c.id === t.categoryId)?.name || 'No category'}</span>
        </div>
        <Subtasks task={t} busy={busy} act={act} />
        <div className="row">
          {t.status !== 'completed' && <button disabled={busy} onClick={() => act(`/tasks/${t.id}/complete`, 'PATCH', undefined, 'Task completed.')}>Complete</button>}
          <button className="alt" onClick={() => { setEdit(t); scrollTo(0, 0); }}>Edit</button>
          <button className="danger" disabled={busy} onClick={() => confirm(`Delete "${t.title}"?`) && act(`/tasks/${t.id}`, 'DELETE', undefined, 'Task deleted.')}>Delete</button>
        </div>
      </article>)}
    {data?.totalPages > 1 && <div className="row">
      <button className="alt" disabled={q.page <= 1} onClick={() => setQ({ ...q, page: q.page - 1 })}>Previous</button>
      Page {q.page} of {data.totalPages}
      <button className="alt" disabled={q.page >= data.totalPages} onClick={() => setQ({ ...q, page: q.page + 1 })}>Next</button>
    </div>}
  </>;
}
