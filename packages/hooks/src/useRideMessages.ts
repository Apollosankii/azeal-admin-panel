import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  fetchRideMessages,
  getSupabaseConfig,
  sendRideMessage,
  type SendMessageInput,
  type RideMessage,
} from "@ride-hailing/core";
import { retainRealtimeChannel } from "./realtimeSubscribers";

export const rideMessageKeys = {
  all: ["rideMessages"] as const,
  list: (rideId: string) => [...rideMessageKeys.all, rideId] as const,
};

export function useRideMessages(rideId: string | null | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!rideId || !getSupabaseConfig()) return;

    const release = retainRealtimeChannel(`ride-messages:${rideId}`, (client) =>
      client
        .channel(`ride-messages:${rideId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "ride_messages",
            filter: `ride_id=eq.${rideId}`,
          },
          (payload) => {
            const message = payload.new as RideMessage;
            queryClient.setQueryData<RideMessage[]>(
              rideMessageKeys.list(rideId),
              (prev = []) => {
                if (prev.some((m) => m.id === message.id)) return prev;
                return [...prev, message];
              }
            );
          }
        )
    );

    return release;
  }, [rideId, queryClient]);

  return useQuery({
    queryKey: rideMessageKeys.list(rideId ?? ""),
    queryFn: () => fetchRideMessages(rideId!),
    enabled: !!rideId,
    staleTime: 0,
    refetchInterval: 15_000,
  });
}

export function useSendRideMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SendMessageInput) => sendRideMessage(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({
        queryKey: rideMessageKeys.list(input.rideId),
      });
      const optimistic: RideMessage = {
        id: `optimistic-${Date.now()}`,
        ride_id: input.rideId,
        sender_id: input.senderId,
        sender_role: input.senderRole,
        body: input.body,
        created_at: new Date().toISOString(),
      };
      queryClient.setQueryData<RideMessage[]>(
        rideMessageKeys.list(input.rideId),
        (prev = []) => [...prev, optimistic]
      );
      return { optimisticId: optimistic.id };
    },
    onSuccess: (message, _input, context) => {
      queryClient.setQueryData<RideMessage[]>(
        rideMessageKeys.list(message.ride_id),
        (prev = []) => {
          const withoutTemp = prev.filter((m) => m.id !== context?.optimisticId);
          if (withoutTemp.some((m) => m.id === message.id)) return withoutTemp;
          return [...withoutTemp, message];
        }
      );
    },
    onError: (_err, input, context) => {
      if (!context?.optimisticId) return;
      queryClient.setQueryData<RideMessage[]>(
        rideMessageKeys.list(input.rideId),
        (prev = []) => prev.filter((m) => m.id !== context.optimisticId)
      );
    },
  });
}
