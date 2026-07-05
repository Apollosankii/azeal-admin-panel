import { useMutation, useQueryClient } from "@tanstack/react-query";
import { requestDriverPayout } from "@ride-hailing/core";
import { walletKeys } from "./useWallet";

export function useRequestDriverPayout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      amountKes,
      mpesaPhone,
    }: {
      userId: string;
      amountKes: number;
      mpesaPhone?: string;
    }) => requestDriverPayout(userId, amountKes, mpesaPhone),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: walletKeys.balance(userId) });
      queryClient.invalidateQueries({ queryKey: walletKeys.transactions(userId) });
    },
  });
}
