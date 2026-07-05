import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { getSupabaseClient, getSupabaseConfig } from "@ride-hailing/core";
import { adminAuthKeys } from "@/hooks/useAdminAuth";
import { adminLiveKeys } from "@/hooks/useAdminLiveTracking";
import { ensureAdminJwtMetadata } from "@/lib/api/auth";

async function syncAdminSession(queryClient: ReturnType<typeof useQueryClient>) {
  await ensureAdminJwtMetadata();
  await queryClient.invalidateQueries({ queryKey: adminAuthKeys.all });
  await queryClient.invalidateQueries({ queryKey: adminLiveKeys.all });
}

/** Keeps React Query session in sync with Supabase auth lifecycle. */
export function AuthSessionSync() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!getSupabaseConfig()) return;

    void (async () => {
      const {
        data: { session },
      } = await getSupabaseClient().auth.getSession();
      if (session) {
        await syncAdminSession(queryClient);
      }
    })();

    const { data: { subscription } } = getSupabaseClient().auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (event === "TOKEN_REFRESHED" && !session)) {
        queryClient.setQueryData(adminAuthKeys.session(), null);
        queryClient.clear();
        void navigate({ to: "/login", replace: true });
        return;
      }

      if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        if (session) {
          void syncAdminSession(queryClient);
        }
        return;
      }

      if (event === "USER_UPDATED" && session) {
        void ensureAdminJwtMetadata().then(() => {
          void queryClient.invalidateQueries({ queryKey: adminLiveKeys.all });
        });
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, queryClient]);

  return null;
}
