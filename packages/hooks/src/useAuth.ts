import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  exchangeFirebaseToken,
  getCurrentAuthUser,
  getSupabaseClient,
  getSupabaseConfig,
  setSupabaseSession,
  type AuthSession,
  type User,
} from "@ride-hailing/core";
import { driverAccountKeys } from "./useDriverAccount";
import { driverKeys } from "./useDriverLocation";
import { authKeys } from "./authKeys";
import { riderAccountKeys } from "./riderAccountKeys";

export { authKeys };

export interface UseAuthOptions {
  supabaseUrl: string;
  firebaseUid?: string | null;
  role?: "rider" | "driver" | "admin";
}

export function useHasSupabaseSession() {
  const supabaseReady = !!getSupabaseConfig();
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    if (!supabaseReady) {
      setSessionReady(false);
      return;
    }

    let mounted = true;
    const client = getSupabaseClient();

    void client.auth.getSession().then(({ data }) => {
      if (mounted) setSessionReady(!!data.session);
    });

    const { data: subscription } = client.auth.onAuthStateChange((_event, session) => {
      if (mounted) setSessionReady(!!session);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [supabaseReady]);

  return sessionReady;
}

export function useAuthUser(firebaseUid: string | null | undefined) {
  const sessionReady = useHasSupabaseSession();
  const supabaseReady = !!getSupabaseConfig();

  return useQuery({
    queryKey: authKeys.user(firebaseUid ?? ""),
    queryFn: () => getCurrentAuthUser(),
    enabled: !!firebaseUid && supabaseReady && sessionReady,
  });
}

export function useExchangeToken(options: UseAuthOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (firebaseToken: string) => {
      const session = await exchangeFirebaseToken(firebaseToken, {
        supabaseUrl: options.supabaseUrl,
        role: options.role,
      });
      await setSupabaseSession(session);
      return session;
    },
    onSuccess: (session: AuthSession) => {
      queryClient.setQueryData(authKeys.session(), session);
      queryClient.invalidateQueries({ queryKey: authKeys.all });
      if (options.role === "driver") {
        queryClient.invalidateQueries({ queryKey: driverAccountKeys.all });
        queryClient.invalidateQueries({ queryKey: driverKeys.all });
      } else {
        queryClient.invalidateQueries({ queryKey: riderAccountKeys.all });
      }
    },
  });
}

export function useAuthSession() {
  return useQuery<AuthSession | null>({
    queryKey: authKeys.session(),
    queryFn: () => null,
    staleTime: Infinity,
  });
}

export type { User, AuthSession };
