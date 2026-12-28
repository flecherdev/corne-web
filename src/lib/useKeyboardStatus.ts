import { useEffect, useState } from 'preact/hooks';
import type { CorneApi } from './api';
import type { KeyboardStatus } from './types';

const POLL_INTERVAL = 4000;

/** Null until the first answer. Only asks while the tab is visible. */
export function useKeyboardStatus(api: CorneApi): KeyboardStatus | null {
  const [status, setStatus] = useState<KeyboardStatus | null>(null);

  useEffect(() => {
    let active = true;
    const check = async (): Promise<void> => {
      if (document.hidden) return;
      const next = await api.keyboard().catch((): KeyboardStatus => ({ connected: false, via: false }));
      if (active) setStatus(next);
    };
    void check();
    const timer = setInterval(check, POLL_INTERVAL);
    document.addEventListener('visibilitychange', check);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [api]);

  return status;
}
