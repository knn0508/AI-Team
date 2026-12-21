import { useEffect, useState } from 'react';
import { eduquestApi } from '../services/api-client';

export function useApiHealth(): boolean | null {
  const [healthy, setHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    eduquestApi
      .getHealth(controller.signal)
      .then((res) => setHealthy(res.status === 'healthy'))
      .catch(() => setHealthy(false));

    return () => controller.abort();
  }, []);

  return healthy;
}
