'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export function useApi(path) {
  const [data, setData] = useState(null), [error, setError] = useState('');
  const load = useCallback(() => api(path).then(setData).catch((e) => setError(e.message)), [path]);
  useEffect(() => { setError(''); load(); }, [load]);
  const act = async (p, method, body) => {
    setError('');
    try { await api(p, method, body); await load(); return true; } catch (e) { setError(e.message); return false; }
  };
  return { data, error, act };
}
