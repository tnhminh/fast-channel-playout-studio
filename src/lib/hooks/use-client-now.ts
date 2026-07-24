'use client';

import { useEffect, useState } from 'react';

/**
 * Returns current Date only after client mount to avoid SSR/CSR hydration
 * mismatches when rendering wall-clock times.
 */
export function useClientNow(intervalMs = 1000): Date | null {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);

  return now;
}

/** True only after the component has mounted on the client. */
export function useHasMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
