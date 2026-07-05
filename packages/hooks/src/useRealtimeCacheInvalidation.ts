import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { retainRealtimeChannel } from "./realtimeSubscribers";
import { rideKeys } from "./useRide";

/**
 * Subscribes to critical Supabase tables via Realtime and invalidates
 * the persisted query cache when data changes. This keeps offline
 * cache fresher between full rehydration cycles.
 *
 * Place in the app root (AppProviders) after the auth provider.
 * Renders nothing — side-effect only.
 */
export function useRealtimeCacheInvalidation() {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Invalidate ride queries when any ride row changes
    const unsub1 = retainRealtimeChannel("rides", (client) =>
      client
        .channel("rides-cache-invalidation")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "rides" },
          (payload: { new?: { id?: string }; old?: { id?: string } }) => {
            const rideId = payload.new?.id ?? payload.old?.id;
            if (!rideId) {
              queryClient.invalidateQueries({ queryKey: rideKeys.all });
              return;
            }
            // Target only the changed ride's detail + active queries
            queryClient.invalidateQueries({ queryKey: rideKeys.detail(rideId) });
            queryClient.invalidateQueries({ queryKey: rideKeys.active() });
          }
        )
    );

    return () => {
      unsub1();
    };
  }, [queryClient]);
}
