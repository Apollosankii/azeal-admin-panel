import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

export interface BackgroundQuery {
  queryKey: readonly unknown[];
  fn: () => Promise<unknown>;
}

/**
 * After a configurable delay, sequentially prefetch background queries
 * and seed them into the query cache. Yields to the main thread between
 * each fetch so the UI stays responsive.
 *
 * Usage:
 * ```
 * useBackgroundPrefetch([
 *   { queryKey: driverKeys.available(), fn: listAvailableDrivers },
 * ], 1000);
 * ```
 */
export function useBackgroundPrefetch(
  queries: BackgroundQuery[],
  delayMs = 500
) {
  const queryClient = useQueryClient();
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const timer = setTimeout(async () => {
      for (const { queryKey, fn } of queries) {
        try {
          const data = await fn();
          queryClient.setQueryData(queryKey, data);
        } catch {
          // Background data is nice-to-have. Silent failure is acceptable.
        }
        // Yield to the main thread so paint frames aren't blocked.
        await new Promise<void>((r) => setTimeout(r, 0));
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, []);
}
