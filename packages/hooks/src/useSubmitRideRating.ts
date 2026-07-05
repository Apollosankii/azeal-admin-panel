import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitRideRating } from "@ride-hailing/core";
import { rideKeys } from "./useRide";

export function useSubmitRideRating() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ rideId, rating }: { rideId: string; rating: number }) =>
      submitRideRating(rideId, rating),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: rideKeys.detail(variables.rideId) });
      queryClient.invalidateQueries({ queryKey: rideKeys.all });
    },
  });
}
