import { QueryClient } from "@tanstack/react-query";

const AUTH_ERROR_PATTERNS = [
  /jwt expired/i,
  /invalid jwt/i,
  /not authenticated/i,
  /session missing/i,
  /invalid claim/i,
];

export function isAdminAuthError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  return AUTH_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

export function createAdminQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: (failureCount, error) => {
          if (isAdminAuthError(error)) return false;
          return failureCount < 2;
        },
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}
