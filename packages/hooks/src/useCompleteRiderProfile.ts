import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  completeRiderProfile,
  uploadRiderAvatar,
  type CompleteRiderProfileInput,
  type UploadRiderAvatarOptions,
} from "@ride-hailing/core";
import { authKeys } from "./authKeys";
import { riderAccountKeys } from "./riderAccountKeys";

export function useCompleteRiderProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: CompleteRiderProfileInput & {
        localAvatarUri?: string | null;
        avatarUpload?: UploadRiderAvatarOptions;
      }
    ) => {
      let avatarUrl = input.avatarUrl ?? null;
      if (input.localAvatarUri || input.avatarUpload?.base64) {
        avatarUrl = await uploadRiderAvatar(
          input.userId,
          input.localAvatarUri ?? "",
          input.avatarUpload
        );
      }

      return completeRiderProfile({
        userId: input.userId,
        name: input.name,
        email: input.email,
        avatarUrl,
      });
    },
    onSuccess: (account) => {
      queryClient.setQueryData(riderAccountKeys.detail(account.firebase_uid), account);
      queryClient.setQueryData(authKeys.user(account.firebase_uid), account);
      queryClient.invalidateQueries({ queryKey: authKeys.all });
      queryClient.invalidateQueries({ queryKey: riderAccountKeys.all });
    },
  });
}
