import { useMutation } from "@tanstack/react-query";
import { upsertDeviceToken, type DevicePlatform } from "@ride-hailing/core";

export function useUpsertDeviceToken() {
  return useMutation({
    mutationFn: ({
      userId,
      token,
      platform,
    }: {
      userId: string;
      token: string;
      platform: DevicePlatform;
    }) => upsertDeviceToken(userId, token, platform),
  });
}
