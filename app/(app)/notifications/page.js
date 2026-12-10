'use client';
import { useState } from 'react';
import { useApi } from '../../../lib/useApi';
import { show } from '../../../lib/time';

export default function Notifications() {
  const [page, setPage] = useState(1), [unread, setUnread] = useState(false);
  const { data, error, act } = useApi(`/notifications?page=${page}${unread ? '&unreadOnly=true' : ''}`);
  const count = useApi('/notifications/unread-count');
  const run = async (...args) => { await act(...args); await count.act('/notifications/unread-count'); };
  return <>
    <h1>Notifications ({count.data?.count ?? 0} unread)</h1>
    <div className="row">
      <label><input type="checkbox" checked={unread} onChange={(e) => { setUnread(e.target.checked); setPage(1); }} /> Unread only</label>
      <button className="alt" onClick={() => run('/notifications/read-all', 'PATCH')}>Mark all read</button>
      <button className="danger" onClick={() => confirm('Delete all read notifications?') && run('/notifications/read', 'DELETE')}>Delete read</button>
    </div>
    {error && <p className="error">{error}</p>}
    {!data ? <p>Loading…</p> : !data.items.length ? <p>No notifications.</p> : data.items.map((n) => <div key={n.id} className="box">
      <strong>{n.title}</strong> {!n.isRead && '(new)'}
      <p>{n.body}</p><small>{show(n.createdAt)}</small>
      <div className="row">
        <button className="alt" onClick={() => run(`/notifications/${n.id}/${n.isRead ? 'unread' : 'read'}`, 'PATCH')}>Mark {n.isRead ? 'unread' : 'read'}</button>
        <button className="danger" onClick={() => confirm('Delete this notification?') && run(`/notifications/${n.id}`, 'DELETE')}>Delete</button>
      </div>
    </div>)}
    {data?.totalPages > 1 && <div className="row">
      <button className="alt" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <button className="alt" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
    </div>}
  </>;
}
