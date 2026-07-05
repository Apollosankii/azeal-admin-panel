import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  summarizeDriverEarnings,
  fetchDriverEarningsSummary,
  type EarningsPeriod,
  type EarningsSummary,
} from "@ride-hailing/core";
import { useDriverRides } from "./useRide";
import { useTransactions } from "./useWallet";

export const earningsKeys = {
  all: ["earnings"] as const,
  summary: (userId: string, period: EarningsPeriod) =>
    [...earningsKeys.all, "summary", userId, period] as const,
};

const EMPTY_SUMMARY: EarningsSummary = {
  totalKes: 0,
  ridesCount: 0,
  transactions: [],
  fareKes: 0,
  tipKes: 0,
  bonusKes: 0,
  daily: [],
};

export function useEarningsSummary(
  userId: string | null | undefined,
  period: EarningsPeriod
) {
  const rpcQuery = useQuery({
    queryKey: earningsKeys.summary(userId ?? "", period),
    queryFn: () => fetchDriverEarningsSummary(userId!, period),
    enabled: !!userId,
    staleTime: 5 * 60_000,
  });

  const needsFallback =
    !!userId &&
    !rpcQuery.isLoading &&
    (rpcQuery.isError || rpcQuery.data == null);

  const { data: transactions = [], isLoading: txLoading } = useTransactions(
    needsFallback ? userId : null
  );
  const { data: rides = [], isLoading: ridesLoading } = useDriverRides(
    needsFallback ? userId : null
  );

  const fallbackSummary = useMemo(
    () =>
      needsFallback
        ? summarizeDriverEarnings(transactions, rides, period)
        : EMPTY_SUMMARY,
    [needsFallback, transactions, rides, period]
  );

  return {
    summary: rpcQuery.data ?? fallbackSummary,
    isLoading:
      rpcQuery.isLoading || (needsFallback && (txLoading || ridesLoading)),
  };
}
