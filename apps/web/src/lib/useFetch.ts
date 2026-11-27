import { useCallback, useEffect, useRef, useState } from 'react';
import { apiErrorMessage } from './api';

export function useFetch<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const result = await loader();
      if (mounted.current) setData(result);
      return result;
    } catch (err) {
      if (mounted.current) setError(apiErrorMessage(err));
      return null;
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, deps);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    void load();
  }, [load]);

  return { data, setData, loading, error, refresh: load };
}
