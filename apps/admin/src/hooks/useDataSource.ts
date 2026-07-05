import { isApiConfigured } from "@/lib/api/config";

/** Always "api" — mock mode has been removed. Supabase env vars are required. */
export function useDataSource(): "api" | "mock" {
  return "api";
}

/** Backward-compatible stub: always returns false since mock mode is removed. */
export function useMockMode(): boolean {
  return false;
}
