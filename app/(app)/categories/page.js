'use client';
import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';

export default function Categories() {
  const [items, setItems] = useState(null), [error, setError] = useState(''), [msg, setMsg] = useState('');
  const load = () => api('/categories').then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  const act = async (path, method, body, done) => {
    setError(''); setMsg('');
    try { await api(path, method, body); setMsg(done); await load(); } catch (e) { setError(e.message); }
  };
  const submit = (path, method, done) => (e) => { e.preventDefault(); act(path, method, { name: e.currentTarget.elements.category.value }, done); if (method === 'POST') e.currentTarget.reset(); };
  return <>
    <h1>Categories</h1>
    <form className="row" onSubmit={submit('/categories', 'POST', 'Category created.')}>
      <input name="category" aria-label="New category" placeholder="New category" required maxLength={50} /><button>Add category</button>
    </form>
    {msg && <p role="status">{msg}</p>}
    {error && <p role="alert" className="error">{error}</p>}
    {!items ? <p>Loading…</p> : !items.length ? <p>No categories yet. Add Work, Study or Personal.</p> :
      items.map((c) => <form key={c.id} className="row box" onSubmit={submit(`/categories/${c.id}`, 'PATCH', 'Category renamed.')}>
        <input name="category" aria-label="Category name" defaultValue={c.name} required maxLength={50} />
        <button className="alt">Rename</button>
        <button type="button" className="danger" onClick={() => confirm('Delete this category? Its tasks become uncategorised.') && act(`/categories/${c.id}`, 'DELETE', undefined, 'Category deleted.')}>Delete</button>
      </form>)}
  </>;
}
