import { LIVE_REFETCH_FALLBACK_MS, LIVE_REFETCH_MS } from "@/lib/api/config";
import { useAdminRealtimeStatus } from "./useAdminRealtime";

/** Realtime when connected; 30s poll otherwise. */
export function useLiveRefetchInterval(): number | false {
  const { isConnected } = useAdminRealtimeStatus();

  return isConnected ? LIVE_REFETCH_FALLBACK_MS : LIVE_REFETCH_MS;
}
