import { useQuery } from "@tanstack/react-query";
import { getRiderAccount, getSupabaseConfig } from "@ride-hailing/core";
import { riderAccountKeys } from "./riderAccountKeys";

export { riderAccountKeys };

export function useRiderAccount(firebaseUid: string | null | undefined) {
  const supabaseReady = !!getSupabaseConfig();

  return useQuery({
    queryKey: riderAccountKeys.detail(firebaseUid ?? ""),
    queryFn: () => getRiderAccount(firebaseUid!),
    enabled: !!firebaseUid && supabaseReady,
  });
}
