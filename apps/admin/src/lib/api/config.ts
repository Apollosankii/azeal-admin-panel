/** Whether Supabase env vars are present for live API mode. */
export function isApiConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return Boolean(url?.trim() && key?.trim());
}

/** Polling fallback when Realtime is unavailable or in mock mode. */
export const LIVE_REFETCH_MS = 30_000;

/** Longer fallback interval when Realtime is connected (safety net only). */
export const LIVE_REFETCH_FALLBACK_MS = 300_000;
