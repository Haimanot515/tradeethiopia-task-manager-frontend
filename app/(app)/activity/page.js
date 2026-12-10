'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApi } from '../../../lib/useApi';
import { api } from '../../../lib/api';

const PAGE_SIZE = 20;
const EMPTY = { action: '', entity: '', outcome: '', severity: '', from: '', to: '', search: '', hideBackground: false, order: 'desc' };

const toQuery = (filters, extra = {}) => {
  const p = new URLSearchParams();
  Object.entries({ ...filters, ...extra }).forEach(([k, v]) => {
    if (v === '' || v === null || v === undefined || v === false) return;
    p.set(k, String(v));
  });
  return p.toString();
};

const fmt = (v) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v));
const EXPORT_LIMIT = 5000;
// A spreadsheet treats a cell starting with = + - or @ as a formula, so it is defused (same rule as the server).
const csvCell = (value) => {
  let text = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function browser(ua) {
  if (!ua) return '—';
  const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : ua.slice(0, 24);
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${b} on ${os}` : b;
}

export default function Activity() {
  const [filters, setFilters] = useState(EMPTY);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [note, setNote] = useState('');
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  // The three-dot menu closes on an outside click or Esc
  useEffect(() => {
    if (!menu) return;
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !menuRef.current?.contains(e.target)) setMenu(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [menu]);

  // Typing in the search box waits a moment before asking the server
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.search === search.trim() ? f : { ...f, search: search.trim() }));
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const list = useApi(`/audit-logs/me?${toQuery(filters, { page, limit: PAGE_SIZE })}`);
  const summary = useApi(`/audit-logs/me/summary?${toQuery(filters)}`);
  const options = useApi('/audit-logs/me/filters');

  const groups = useMemo(() => {
    const map = {};
    (options.data?.actions || []).forEach((a) => { (map[a.group] ||= []).push(a); });
    return Object.entries(map);
  }, [options.data]);

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFilters({ ...filters, [key]: value });
    setPage(1);
    setOpen(null);
  };

  const active = Object.entries(filters).filter(([k, v]) => k !== 'order' && v !== '' && v !== false).length;
  const reset = () => { setFilters(EMPTY); setSearch(''); setPage(1); setOpen(null); };

  // Downloads every event that matches the current filters (up to 5000), same columns as the server export.
  async function exportCsv() {
    setNote('');
    setExporting(true);
    try {
      const rows = [];
      for (let p = 1; rows.length < EXPORT_LIMIT; p++) {
        const r = await api(`/audit-logs/me?${toQuery(filters, { page: p, limit: 100 })}`);
        rows.push(...r.items);
        if (p >= r.totalPages) break;
      }
      const head = ['Date', 'Time', 'Time zone', 'Event', 'Outcome', 'Severity', 'Entity', 'Name', 'IP address', 'Browser', 'Source', 'Details'];
      const lines = rows.slice(0, EXPORT_LIMIT).map((a) => [a.date, a.time, a.timeZone, a.action, a.outcome, a.severity, a.entity, a.entityLabel, a.ipAddress, a.userAgent, a.source, a.metadata].map(csvCell).join(','));
      const csv = '\uFEFF' + [head.map(csvCell).join(','), ...lines].join('\r\n');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      link.download = 'activity-log.csv';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      setNote(e.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  }

  const data = list.data;
  const items = data?.items || [];
  const s = summary.data;
  const canExport = true;

  return <>
    <h1>Activity</h1>
    <p className="muted">Everything that happened on your account, with the date, time and device.{data?.timeZone ? ` Times are in ${data.timeZone}.` : ''}</p>

    {s && <div className="act-cards">
      <div className="act-card"><small>Events</small><b>{s.total}</b></div>
      <div className={`act-card${s.failures ? ' bad' : ''}`}><small>Failures</small><b>{s.failures}</b></div>
      <div className={`act-card${s.warnings ? ' warn' : ''}`}><small>Warnings</small><b>{s.warnings}</b></div>
      <div className="act-card wide"><small>Period</small><b>{s.firstAt ? `${s.firstAt} → ${s.lastAt}` : '—'}</b></div>
    </div>}

    <div className="act-top" ref={menuRef}>
      <button type="button" className="act-kebab" aria-label={`Filters and export${active ? ` (${active} active)` : ''}`} aria-haspopup="true" aria-expanded={menu} onClick={() => setMenu(!menu)}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
        {active > 0 && <i className="act-dot">{active}</i>}
      </button>
      {menu && <section className="act-menu" aria-label="Filters">
      <div className="act-grid">
        <label>Search
          <input type="search" placeholder="Task, category or item name" value={search} maxLength={100} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <label>Event
          <select value={filters.action} onChange={set('action')}>
            <option value="">All events</option>
            {groups.map(([group, acts]) => (
              <optgroup key={group} label={cap(group)}>
                {acts.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label>Type
          <select value={filters.entity} onChange={set('entity')}>
            <option value="">All types</option>
            {(options.data?.entities || []).map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </label>
        <label>Result
          <select value={filters.outcome} onChange={set('outcome')}>
            <option value="">Any result</option>
            {(options.data?.outcomes || ['SUCCESS', 'FAILURE']).map((o) => <option key={o} value={o}>{cap(o.toLowerCase())}</option>)}
          </select>
        </label>
        <label>Severity
          <select value={filters.severity} onChange={set('severity')}>
            <option value="">Any severity</option>
            {(options.data?.severities || ['INFO', 'WARNING', 'CRITICAL']).map((o) => <option key={o} value={o}>{cap(o.toLowerCase())}</option>)}
          </select>
        </label>
        <label>From
          <input type="date" value={filters.from} max={filters.to || undefined} onChange={set('from')} />
        </label>
        <label>To
          <input type="date" value={filters.to} min={filters.from || undefined} onChange={set('to')} />
        </label>
        <label>Order
          <select value={filters.order} onChange={set('order')}>
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </label>
      </div>
      <div className="act-bar">
        <label className="act-check"><input type="checkbox" checked={filters.hideBackground} onChange={set('hideBackground')} /> Hide background events (session renewals)</label>
        <div className="act-bar-actions">
          <button type="button" className="alt" onClick={reset} disabled={!active && !search}>Clear filters{active ? ` (${active})` : ''}</button>
          <button type="button" onClick={exportCsv} disabled={exporting || !canExport || !data?.total} title={canExport ? 'Download the filtered events as CSV' : 'Export is not available'}>{exporting ? 'Preparing…' : 'Export CSV'}</button>
        </div>
      </div>
      {note && <p className="error" role="alert">{note}</p>}
      </section>}
    </div>

    {list.error && <p className="error">{list.error}</p>}
    {!data && !list.error && <p className="muted">Loading…</p>}
    {data && !items.length && <p className="act-empty">No activity matches these filters.</p>}

    {items.length > 0 && <ul className="act-list">
      {items.map((a) => {
        const isOpen = open === a._id;
        const changes = a.metadata?.changes && typeof a.metadata.changes === 'object' ? Object.entries(a.metadata.changes) : [];
        const extra = a.metadata ? Object.entries(a.metadata).filter(([k]) => k !== 'changes') : [];
        return <li key={a._id} className={`act-item sev-${String(a.severity || 'INFO').toLowerCase()}${a.outcome === 'FAILURE' ? ' fail' : ''}`}>
          <button type="button" className="act-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : a._id)}>
            <span className="act-when"><b>{a.date}</b><small>{a.time}</small></span>
            <span className="act-what"><b>{a.label}</b><small>{[a.entity, a.entityLabel].filter(Boolean).join(' · ')}</small></span>
            <span className="act-badges">
              {a.outcome === 'FAILURE' && <span className="tag late-tag">Failed</span>}
              {a.severity && a.severity !== 'INFO' && <span className="tag">{cap(a.severity.toLowerCase())}</span>}
              {a.source === 'SYSTEM' && <span className="tag">System</span>}
            </span>
          </button>
          {isOpen && <div className="act-detail">
            {changes.length > 0 && <div className="act-changes">
              <h5>What changed</h5>
              <ul>{changes.map(([field, v]) => <li key={field}><b>{cap(field)}</b>: <span className="from">{fmt(v?.from)}</span> → <span className="to">{fmt(v?.to)}</span></li>)}</ul>
            </div>}
            {extra.length > 0 && <div className="act-extra">
              <h5>Details</h5>
              <ul>{extra.map(([k, v]) => <li key={k}><b>{cap(k)}</b>: {fmt(v)}</li>)}</ul>
            </div>}
            <dl className="act-meta">
              <div><dt>Date and time</dt><dd>{a.dateTime} {a.timeZone}</dd></div>
              <div><dt>IP address</dt><dd>{fmt(a.ipAddress)}</dd></div>
              <div><dt>Device</dt><dd title={a.userAgent || ''}>{browser(a.userAgent)}</dd></div>
              <div><dt>Request</dt><dd>{fmt(a.route)}</dd></div>
              <div><dt>Request ID</dt><dd>{fmt(a.requestId)}</dd></div>
              <div><dt>Source</dt><dd>{fmt(a.source)}</dd></div>
            </dl>
          </div>}
        </li>;
      })}
    </ul>}

    {data && data.totalPages > 1 && <nav className="act-pager" aria-label="Pages">
      <button type="button" className="alt" disabled={page <= 1} onClick={() => { setPage(page - 1); setOpen(null); }}>← Previous</button>
      <span>Page {data.page} of {data.totalPages} · {data.total} events</span>
      <button type="button" className="alt" disabled={page >= data.totalPages} onClick={() => { setPage(page + 1); setOpen(null); }}>Next →</button>
    </nav>}
  </>;
}
