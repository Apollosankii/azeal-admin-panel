import { Navigate } from "@tanstack/react-router";
import * as Sentry from "@sentry/react";
import { AppShell } from "./AppShell";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AdminRealtimeProvider, useAdminSession } from "@/hooks";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, isLoading } = useAdminSession();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col gap-4 p-10">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Sentry.ErrorBoundary
      fallback={({ error, resetError }) => (
          <div className="flex min-h-screen items-center justify-center p-10">
            <div className="max-w-md text-center space-y-4">
              <h2 className="text-xl font-semibold">Data Unavailable</h2>
              <p className="text-sm text-muted-foreground">
                {error instanceof Error ? error.message : "An unexpected error occurred while loading data."}
              </p>
              <Button onClick={resetError}>Retry</Button>
            </div>
          </div>
        )}
    >
      <AdminRealtimeProvider>
        <AppShell>{children}</AppShell>
      </AdminRealtimeProvider>
    </Sentry.ErrorBoundary>
  );
}
