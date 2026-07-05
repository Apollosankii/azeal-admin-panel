import { useQuery } from "@tanstack/react-query";
import { fetchPaymentSummary, fetchTransactions } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminPaymentsKeys = {
  all: ["admin-payments"] as const,
  summary: () => [...adminPaymentsKeys.all, "summary"] as const,
  transactions: () => [...adminPaymentsKeys.all, "transactions"] as const,
};

export function useAdminPaymentSummary() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminPaymentsKeys.summary(),
    queryFn: fetchPaymentSummary,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}

export function useAdminTransactions() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminPaymentsKeys.transactions(),
    queryFn: fetchTransactions,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
