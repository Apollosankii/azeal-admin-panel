import { useQuery } from "@tanstack/react-query";
import { listMyActivePromotions } from "@ride-hailing/core";

export const promotionKeys = {
  all: ["promotions"] as const,
  mine: (userId: string, role: "rider" | "driver") =>
    [...promotionKeys.all, "mine", userId, role] as const,
};

export function useMyPromotions(
  userId: string | null | undefined,
  role: "rider" | "driver"
) {
  return useQuery({
    queryKey: promotionKeys.mine(userId ?? "", role),
    queryFn: () => listMyActivePromotions(userId!, role),
    enabled: !!userId,
    staleTime: 60_000,
  });
}
