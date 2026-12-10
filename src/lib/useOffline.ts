import { useEffect, useState } from 'react';
import { pendingWrites } from './offline';

/** İnternet durumu ve cihazda gönderilmeyi bekleyen kayıtlar. */
export function useOffline() {
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false);
  const [state, setState] = useState(() => pendingWrites.snapshot());
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    const stop = pendingWrites.subscribe(() => setState(pendingWrites.snapshot()));
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
      stop();
    };
  }, []);
  return { online, pending: state.pending, lastError: state.lastError, clearError: pendingWrites.clearError };
}
