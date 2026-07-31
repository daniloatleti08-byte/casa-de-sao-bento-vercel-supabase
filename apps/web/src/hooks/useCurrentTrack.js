import { useCallback, useEffect, useRef, useState } from 'react';
import { useAdminApi } from '@/hooks/useAdminApi';

export function useCurrentTrack(enabled = true) {
  const { get } = useAdminApi();
  const getRef = useRef(get);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);

  useEffect(() => {
    getRef.current = get;
  }, [get]);

  const reload = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return null;
    }

    try {
      setLoading(true);
      setError(null);
      const result = await getRef.current('/api/user/tracks/current');
      setData(result);
      return result;
    } catch (requestError) {
      setError(requestError);
      return null;
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    data,
    loading,
    error,
    reload,
  };
}
