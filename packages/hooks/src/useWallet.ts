import { useQuery, type QueryClient } from "@tanstack/react-query";
import {
  getWalletBalance,
  getWallet,
  getTransactions,
  callCalculateFare,
  getUserById,
  type Coordinates,
  type Wallet,
  type Transaction,
  type User,
} from "@ride-hailing/core";

export const walletKeys = {
  all: ["wallet"] as const,
  balance: (userId: string) => [...walletKeys.all, "balance", userId] as const,
  detail: (userId: string) => [...walletKeys.all, "detail", userId] as const,
  transactions: (userId: string) =>
    [...walletKeys.all, "transactions", userId] as const,
};

export const fareKeys = {
  all: ["fare"] as const,
  quote: (pickup: Coordinates, dropoff: Coordinates, serviceTier?: string) =>
    [
      ...fareKeys.all,
      pickup.lat,
      pickup.lng,
      dropoff.lat,
      dropoff.lng,
      serviceTier ?? "economy",
    ] as const,
};

export const FARE_QUOTE_STALE_MS = 60_000;

export const userKeys = {
  all: ["users"] as const,
  detail: (id: string) => [...userKeys.all, id] as const,
};

/** Imperative fare fetch with React Query dedup/cache (for route preview). */
export function fetchFareQuote(
  queryClient: QueryClient,
  pickup: Coordinates,
  dropoff: Coordinates,
  serviceTier?: string
) {
  return queryClient.fetchQuery({
    queryKey: fareKeys.quote(pickup, dropoff, serviceTier),
    queryFn: () => callCalculateFare(pickup, dropoff, serviceTier),
    staleTime: FARE_QUOTE_STALE_MS,
  });
}

export function useWallet(userId: string | null | undefined) {
  return useQuery({
    queryKey: walletKeys.detail(userId ?? ""),
    queryFn: () => getWallet(userId!),
    enabled: !!userId,
  });
}

export function useWalletBalance(userId: string | null | undefined) {
  return useQuery({
    queryKey: walletKeys.balance(userId ?? ""),
    queryFn: () => getWalletBalance(userId!),
    enabled: !!userId,
    refetchInterval: 60_000,
  });
}

export function useTransactions(userId: string | null | undefined) {
  return useQuery({
    queryKey: walletKeys.transactions(userId ?? ""),
    queryFn: () => getTransactions(userId!),
    enabled: !!userId,
  });
}

export function useCalculateFare(
  pickup: Coordinates | null,
  dropoff: Coordinates | null,
  serviceTier?: string
) {
  return useQuery({
    queryKey: fareKeys.quote(
      pickup ?? { lat: 0, lng: 0 },
      dropoff ?? { lat: 0, lng: 0 },
      serviceTier
    ),
    queryFn: () => callCalculateFare(pickup!, dropoff!, serviceTier),
    enabled: !!pickup && !!dropoff,
    staleTime: FARE_QUOTE_STALE_MS,
  });
}

export function useUser(userId: string | null | undefined) {
  return useQuery({
    queryKey: userKeys.detail(userId ?? ""),
    queryFn: () => getUserById(userId!),
    enabled: !!userId,
  });
}

export type { Wallet, Transaction, User };
