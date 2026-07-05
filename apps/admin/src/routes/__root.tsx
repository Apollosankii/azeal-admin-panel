import { createRootRoute, Outlet, useRouterState, Navigate } from "@tanstack/react-router";
import { AppProviders } from "@/providers/AppProviders";
import { AppErrorBoundary } from "@/components/shared/AppErrorBoundary";
import { PendingAccessScreen } from "@/components/shared/PendingAccessScreen";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useAdminSession } from "@/hooks";
import type { AdminRole } from "@/hooks/useAdminAuth";
import { Loader2 } from "lucide-react";

/**
 * Route-to-permission map.
 * Routes not listed here are accessible by all authenticated admins with a role.
 */
const ROUTE_PERMISSIONS: Record<string, AdminRole[]> = {
  "/command-center": ["admin", "super_admin"],
  "/applications": ["admin", "super_admin"],
  "/fleet-compliance": ["admin", "super_admin"],
  "/trust-safety": ["admin", "super_admin"],
  "/drivers": ["admin", "super_admin"],
  "/drivers/pending": ["admin", "super_admin"],
  "/riders": ["admin", "super_admin"],
  "/rides": ["admin", "super_admin"],
  "/rides/active": ["admin", "super_admin"],
  "/vehicles": ["admin", "super_admin"],
  "/payments": ["admin", "super_admin"],
  "/ride-services": ["admin", "super_admin"],
  "/support": ["support", "admin", "super_admin"],
  "/promotions": ["admin", "super_admin"],
  "/reports": ["analyst", "admin", "super_admin"],
  "/notifications": ["admin", "super_admin"],
  "/notifications/compose": ["admin", "super_admin"],
  "/admin-roles": ["super_admin"],
  "/audit": ["super_admin"],
  "/settings": ["super_admin"],
};

const ROUTE_PREFIX_PERMISSIONS: Array<{ prefix: string; roles: AdminRole[] }> = [
  { prefix: "/drivers/", roles: ["admin", "super_admin"] },
  { prefix: "/riders/", roles: ["admin", "super_admin"] },
  { prefix: "/rides/", roles: ["admin", "super_admin"] },
];

function resolveRequiredRoles(pathname: string): AdminRole[] | undefined {
  if (ROUTE_PERMISSIONS[pathname]) return ROUTE_PERMISSIONS[pathname];
  for (const { prefix, roles } of ROUTE_PREFIX_PERMISSIONS) {
    if (pathname.startsWith(prefix)) return roles;
  }
  return undefined;
}

function RoutePermissionGuard({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { isLoading, hasPermission } = useAdminSession();
  const requiredRoles = resolveRequiredRoles(pathname);

  if (!requiredRoles) return <>{children}</>;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!hasPermission(requiredRoles)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function RootLayoutContent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { isLoading, needsPendingAccess } = useAdminSession();
  const isLogin = pathname === "/login";

  if (!isLogin && isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isLogin && needsPendingAccess) {
    return <PendingAccessScreen />;
  }

  if (isLogin) {
    return <Outlet />;
  }

  return (
    <AdminLayout>
      <RoutePermissionGuard>
        <Outlet />
      </RoutePermissionGuard>
    </AdminLayout>
  );
}

function RootLayout() {
  return (
    <AppErrorBoundary>
      <AppProviders>
        <RootLayoutContent />
      </AppProviders>
    </AppErrorBoundary>
  );
}

export const Route = createRootRoute({
  component: RootLayout,
});
