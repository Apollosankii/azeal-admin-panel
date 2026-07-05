import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  getAdminSessionUser,
  signInAdmin,
  signOutAdmin,
  type AdminAuthError,
} from "@/lib/api/auth";
import { isApiConfigured } from "@/lib/api/config";
import { getMyAdminRole, type AdminRole } from "@ride-hailing/core";

export const adminAuthKeys = {
  all: ["admin-auth"] as const,
  session: () => [...adminAuthKeys.all, "session"] as const,
  role: (userId?: string) => [...adminAuthKeys.all, "role", userId ?? "none"] as const,
};

export type { AdminRole };

/** Role hierarchy for permission checks. Higher index = more access. */
const ROLE_HIERARCHY: AdminRole[] = ["analyst", "support", "admin", "super_admin"];

export function useAdminSession() {
  const apiMode = isApiConfigured();

  const sessionQuery = useQuery({
    queryKey: adminAuthKeys.session(),
    queryFn: getAdminSessionUser,
    enabled: apiMode,
    staleTime: 60_000,
    retry: false,
  });

  const userId = sessionQuery.data?.id;

  const roleQuery = useQuery({
    queryKey: adminAuthKeys.role(userId),
    queryFn: () => (userId ? getMyAdminRole() : Promise.resolve(null)),
    enabled: apiMode && !!userId,
    staleTime: 60_000,
    retry: false,
  });

  /** Check if the current admin has at least one of the required roles. */
  const hasPermission = (requiredRoles: AdminRole | AdminRole[]): boolean => {
    const currentRole = roleQuery.data;
    if (!currentRole) return false;

    const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
    const currentLevel = ROLE_HIERARCHY.indexOf(currentRole);

    return roles.some((r) => {
      const requiredLevel = ROLE_HIERARCHY.indexOf(r);
      return requiredLevel >= 0 && currentLevel >= requiredLevel;
    });
  };

  const needsPendingAccess =
    !!sessionQuery.data && !roleQuery.isLoading && roleQuery.data === null;

  return {
    data: sessionQuery.data,
    isLoading: sessionQuery.isLoading || roleQuery.isLoading,
    isError: sessionQuery.isError,
    error: sessionQuery.error,
    refetch: () => {
      sessionQuery.refetch();
      roleQuery.refetch();
    },
    adminRole: roleQuery.data ?? null,
    hasPermission,
    needsPendingAccess,
  };
}

export function useAdminSignIn() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      signInAdmin(email, password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminAuthKeys.all });
      void navigate({ to: "/dashboard" });
    },
  });
}

export function useAdminSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: signOutAdmin,
    onSuccess: () => {
      queryClient.clear();
      void navigate({ to: "/login" });
    },
  });
}

export type { AdminAuthError };
