import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createTripShareLink, type TripShareLinkResult } from "@ride-hailing/core";

export const tripShareKeys = {
  link: (rideId: string) => ["trip-share-link", rideId] as const,
};

function assembleShareUrl(result: TripShareLinkResult, shareBaseUrl?: string | null) {
  if (result.share_url) return result.share_url;
  const base = shareBaseUrl?.trim().replace(/\/$/, "");
  if (base && result.token) {
    return `${base}/trip/?token=${result.token}`;
  }
  return null;
}

export function useCreateTripShareLink(rideId: string | null, shareBaseUrl?: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: tripShareKeys.link(rideId ?? ""),
    queryFn: async () => {
      const result = await createTripShareLink(rideId!, shareBaseUrl);
      return {
        ...result,
        share_url: assembleShareUrl(result, shareBaseUrl),
      };
    },
    enabled: Boolean(rideId),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
  });

  const create = useMutation({
    mutationFn: async () => {
      const result = await createTripShareLink(rideId!, shareBaseUrl);
      return {
        ...result,
        share_url: assembleShareUrl(result, shareBaseUrl),
      };
    },
    onSuccess: (data) => {
      if (rideId) {
        queryClient.setQueryData(tripShareKeys.link(rideId), data);
      }
    },
  });

  return {
    ...query,
    createLink: create.mutateAsync,
    isCreating: create.isPending,
    shareUrl: query.data?.share_url ?? null,
    expiresAt: query.data?.expires_at ?? null,
  };
}
