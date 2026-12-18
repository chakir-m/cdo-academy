import { useEffect, useState } from 'react';

// How a person likes to see a page (cards, table, board…). A display preference only, kept on this device:
// nothing personal is stored and nothing is sent anywhere.
const KEY = 'cdo-view-';
export function useViewPref<T extends string>(page: string, options: readonly T[], fallback: T): [T, (v: T) => void] {
  const read = (): T => { try { const v = localStorage.getItem(KEY + page) as T | null; return v && options.includes(v) ? v : fallback; } catch { return fallback; } };
  const [v, setV] = useState<T>(read);
  useEffect(() => { try { localStorage.setItem(KEY + page, v); } catch { /* private mode */ } }, [page, v]);
  return [v, setV];
}
