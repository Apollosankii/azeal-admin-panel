import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  updateUserProfile,
  uploadRiderAvatar,
  type UploadRiderAvatarOptions,
} from "@ride-hailing/core";
import { authKeys } from "./authKeys";
import { driverAccountKeys } from "./useDriverAccount";
import { riderAccountKeys } from "./riderAccountKeys";

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      name,
      avatarUrl,
      localAvatarUri,
      avatarUpload,
    }: {
      userId: string;
      name?: string;
      avatarUrl?: string | null;
      localAvatarUri?: string | null;
      avatarUpload?: UploadRiderAvatarOptions;
    }) => {
      const updates: Parameters<typeof updateUserProfile>[1] = {};

      if (name !== undefined) {
        updates.name = name;
      }

      if (localAvatarUri || avatarUpload?.base64) {
        updates.avatar_url = await uploadRiderAvatar(
          userId,
          localAvatarUri ?? "",
          avatarUpload
        );
      } else if (avatarUrl !== undefined) {
        updates.avatar_url = avatarUrl;
      }

      return updateUserProfile(userId, updates);
    },
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.user(user.firebase_uid), user);
      queryClient.invalidateQueries({ queryKey: authKeys.all });
      queryClient.invalidateQueries({
        queryKey: riderAccountKeys.detail(user.firebase_uid),
      });
      queryClient.invalidateQueries({ queryKey: driverAccountKeys.all });
    },
  });
}

export function useUploadRiderAvatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      localUri,
      avatarUpload,
    }: {
      userId: string;
      localUri: string;
      avatarUpload?: UploadRiderAvatarOptions;
    }) => {
      const avatarUrl = await uploadRiderAvatar(userId, localUri, avatarUpload);
      return updateUserProfile(userId, { avatar_url: avatarUrl });
    },
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.user(user.firebase_uid), user);
      queryClient.invalidateQueries({ queryKey: authKeys.all });
      queryClient.invalidateQueries({
        queryKey: riderAccountKeys.detail(user.firebase_uid),
      });
    },
  });
}
