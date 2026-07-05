import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitDriverRating } from "@ride-hailing/core";
import { rideKeys } from "./useRide";

export function useSubmitDriverRating() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ rideId, rating }: { rideId: string; rating: number }) =>
      submitDriverRating(rideId, rating),
    onSuccess: (ride) => {
      queryClient.setQueryData(rideKeys.detail(ride.id), ride);
      if (ride.driver_id) {
        queryClient.invalidateQueries({
          queryKey: rideKeys.byDriver(ride.driver_id),
        });
      }
    },
  });
}
