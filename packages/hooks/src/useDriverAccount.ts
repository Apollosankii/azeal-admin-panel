import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getDriverAccount,
  getSupabaseConfig,
  updateDriverProfile,
  uploadDriverDocument,
  listDriverProfiles,
  type UpdateDriverProfileInput,
  type DriverDocumentKind,
  type DriverApprovalStatus,
  type DriverProfileRow,
} from "@ride-hailing/core";
import { driverKeys } from "./useDriverLocation";

export const driverAccountKeys = {
  all: ["driverAccount"] as const,
  detail: (firebaseUid: string) =>
    [...driverAccountKeys.all, firebaseUid] as const,
};

export const driverApplicationKeys = {
  all: ["driverApplications"] as const,
  list: (status?: DriverApprovalStatus) =>
    [...driverApplicationKeys.all, status ?? "all"] as const,
};

export function useDriverAccount(firebaseUid: string | null | undefined) {
  const supabaseReady = !!getSupabaseConfig();

  return useQuery({
    queryKey: driverAccountKeys.detail(firebaseUid ?? ""),
    queryFn: () => getDriverAccount(firebaseUid!),
    enabled: !!firebaseUid && supabaseReady,
  });
}

export function useUpdateDriverProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      input,
    }: {
      userId: string;
      input: UpdateDriverProfileInput;
    }) => updateDriverProfile(userId, input),
    onSuccess: (profile) => {
      queryClient.setQueryData(driverKeys.profile(profile.user_id), profile);
      queryClient.invalidateQueries({ queryKey: driverAccountKeys.all });
    },
  });
}

export function useUploadDriverDocument() {
  return useMutation({
    mutationFn: ({
      userId,
      localUri,
      kind,
    }: {
      userId: string;
      localUri: string;
      kind: DriverDocumentKind;
    }) => uploadDriverDocument(userId, localUri, kind),
  });
}

export function useDriverApplications(status?: DriverApprovalStatus) {
  const supabaseReady = !!getSupabaseConfig();

  return useQuery({
    queryKey: driverApplicationKeys.list(status),
    queryFn: () => listDriverProfiles(status),
    enabled: supabaseReady,
    refetchInterval: 30_000,
  });
}

export type { DriverProfileRow };
