import {
  persistQueryClient,
  type PersistQueryClientOptions,
} from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { QueryClient } from "@tanstack/react-query";

/** Cache version — bump when query data shapes change incompatibly. */
const CACHE_VERSION = "v2";
const STORAGE_KEY = `REACT_QUERY_CACHE_${CACHE_VERSION}`;

/** Only persist slow-changing reference data. */
const PERSISTED_QUERY_PREFIXES = [
  "drivers",       // profile, available
  "riderAccounts", // profile
  "driverAccount", // account
  "auth",          // session
  "savedPlaces",
  "wallet",
  "rides",         // history only, not active rides
  "earnings",      // earnings summaries
];

/** Never persist ephemeral or high-frequency data. */
const EXCLUDED_QUERY_PREFIXES = [
  "driverLocations",  // streaming location data
  "activeRide",       // must be fresh from server
  "matchedRides",     // ride offer data
  "nearbySurge",      // stale surge data is misleading
  "activeQuest",      // changes during trips
];

const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: STORAGE_KEY,
  throttleTime: 2000,
});

/**
 * Wire persisted query cache to a QueryClient.
 * Call once at app init (usually inside a PersistQueryClientProvider or
 * in an effect inside the provider).
 */
export function setupQueryPersistence(queryClient: QueryClient): void {
  const options: PersistQueryClientOptions = {
    queryClient,
    persister: asyncStoragePersister,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    buster: CACHE_VERSION,
    dehydrateOptions: {
      shouldDehydrateQuery: (query) => {
        if (query.state.data === undefined) return false;
        const key = query.queryKey as unknown[];
        const keyJson = JSON.stringify(query.queryKey);

        // Never persist live ride state (detail, active trip, driver offers).
        if (
          key[0] === "rides" &&
          (key.includes("detail") ||
            key.includes("active") ||
            key.includes("matched"))
        ) {
          return false;
        }

        const shouldPersist = PERSISTED_QUERY_PREFIXES.some((p) =>
          keyJson.includes(p)
        );
        const shouldExclude = EXCLUDED_QUERY_PREFIXES.some((p) =>
          keyJson.includes(p)
        );
        return shouldPersist && !shouldExclude;
      },
    },
  };

  try {
    persistQueryClient(options);
  } catch (err) {
    // AsyncStorage can silently fail when quota is exceeded.
    // Log and continue — the app still works, just without cache persistence.
    if (__DEV__) {
      console.warn("Query cache persistence setup failed:", err);
    }
  }
}

export { asyncStoragePersister, STORAGE_KEY };
