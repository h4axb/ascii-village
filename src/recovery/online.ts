// Is the browser connected? (`navigator.onLine` is only sure when it says no,
// which is what counts here.)
import { useSyncExternalStore } from 'react';
export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const sub = (f: () => void) => {
  window.addEventListener('online', f);
  window.addEventListener('offline', f);
  return () => {
    window.removeEventListener('online', f);
    window.removeEventListener('offline', f);
  };
};
export const useOffline = () => useSyncExternalStore(sub, isOffline);
