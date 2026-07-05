import type { ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { useAdminSession } from "@/hooks/useAdminAuth";
import type { AdminRole } from "@/hooks/useAdminAuth";
import { Loader2 } from "lucide-react";

interface RouteGuardProps {
  /** One or more roles that are allowed to view this route. */
  roles: AdminRole | AdminRole[];
  /** Fallback element shown while the session is loading. */
  loadingFallback?: ReactNode;
  /** Fallback element shown when the user lacks permission. */
  forbiddenFallback?: ReactNode;
  children: ReactNode;
}

/**
 * Wraps a route to enforce role-based access.
 * Redirects to /dashboard when the user lacks permission.
 */
export function RouteGuard({
  roles,
  loadingFallback,
  forbiddenFallback,
  children,
}: RouteGuardProps) {
  const { data: session, isLoading, hasPermission } = useAdminSession();

  if (isLoading) {
    return (
      loadingFallback ?? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )
    );
  }

  if (!session) {
    return <Navigate to="/login" />;
  }

  if (!hasPermission(roles)) {
    return (
      forbiddenFallback ?? (
        <Navigate to="/dashboard" />
      )
    );
  }

  return <>{children}</>;
}
