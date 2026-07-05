import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteSavedPlace,
  listSavedPlaces,
  upsertSavedPlace,
  type SavedPlaceInput,
  type SavedPlaceType,
} from "@ride-hailing/core";

export const savedPlacesKeys = {
  all: ["savedPlaces"] as const,
  list: (userId: string) => [...savedPlacesKeys.all, userId] as const,
};

export function useSavedPlaces(userId: string | null | undefined) {
  return useQuery({
    queryKey: savedPlacesKeys.list(userId ?? ""),
    queryFn: () => listSavedPlaces(userId!),
    enabled: !!userId,
  });
}

export function useUpsertSavedPlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      placeType,
      input,
    }: {
      userId: string;
      placeType: SavedPlaceType;
      input: SavedPlaceInput;
    }) => upsertSavedPlace(userId, placeType, input),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: savedPlacesKeys.list(userId) });
    },
  });
}

export function useDeleteSavedPlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      placeType,
    }: {
      userId: string;
      placeType: SavedPlaceType;
    }) => deleteSavedPlace(userId, placeType),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: savedPlacesKeys.list(userId) });
    },
  });
}
