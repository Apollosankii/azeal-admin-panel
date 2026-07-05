import { QueryClient } from "@tanstack/react-query";

export interface CreateQueryClientOptions {
  /** Driver app enables reconnect refetch for offline recovery */
  refetchOnReconnect?: boolean;
}

export function createQueryClient(
  options: CreateQueryClientOptions = {}
): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,                           // 1 min (was 30s)
        gcTime: 24 * 60 * 60 * 1000,                // 24h (was 5 min)
        retry: 2,
        refetchOnWindowFocus: false,
        refetchOnReconnect: options.refetchOnReconnect ?? true,
        networkMode: "offlineFirst",
      },
      mutations: {
        retry: 1,
        networkMode: "offlineFirst",
      },
    },
  });
}
