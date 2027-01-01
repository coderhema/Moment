import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export function useData<T>(path: string) {
  const [result, setResult] = useState<{ path: string; data: T }>();
  const data = result?.path === path ? result.data : undefined;
  const [error, setError] = useState('');
  const reload = useCallback(
    () => api<T>(path).then(d => { setResult({ path, data: d }); setError(''); }, (e: Error) => setError(e.message)),
    [path],
  );
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, reload };
}
