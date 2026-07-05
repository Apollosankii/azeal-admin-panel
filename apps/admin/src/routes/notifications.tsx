import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminNotifications } from "@/hooks";
import { unreadItemHighlight } from "@/lib/contrast-classes";
import { cn } from "@/lib/utils";
import { Bell, Car, CreditCard, AlertTriangle, Send } from "lucide-react";

const icons = {
  alert: AlertTriangle,
  driver: Car,
  payment: CreditCard,
} as const;

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
});

function NotificationsPage() {
  const navigate = useNavigate();
  const notificationsQuery = useAdminNotifications();

  const notifications = notificationsQuery.data ?? [];

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Notifications"
        description="System alerts, trip updates, and payment events"
        actions={
          <Button onClick={() => navigate({ to: "/notifications/compose" })}>
            <Send className="h-4 w-4 mr-2" />
            Compose
          </Button>
        }
      />

      <Card>
        <QueryState
          isLoading={notificationsQuery.isLoading}
          isError={notificationsQuery.isError}
          error={notificationsQuery.error}
          onRetry={() => notificationsQuery.refetch()}
          isEmpty={notifications.length === 0}
          emptyMessage="No notifications."
        >
          <CardContent className="p-0 divide-y">
            {notifications.map((n) => {
              const Icon = icons[n.type as keyof typeof icons] ?? Bell;
              return (
                <div
                  key={n.id}
                  className={cn(
                    "flex gap-4 p-4 transition-colors",
                    !n.read && unreadItemHighlight
                  )}
                >
                  <div className="rounded-lg bg-[var(--color-surface-container-low)] p-2 h-fit dark:bg-[var(--color-surface-container-high)]">
                    <Icon className="h-4 w-4 text-[#475569] dark:text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{n.title}</p>
                    <p className="text-xs text-[#475569] dark:text-muted-foreground mt-1">
                      {n.time}
                    </p>
                  </div>
                  {!n.read ? <Badge variant="open">New</Badge> : null}
                </div>
              );
            })}
          </CardContent>
        </QueryState>
      </Card>
    </>
  );
}
