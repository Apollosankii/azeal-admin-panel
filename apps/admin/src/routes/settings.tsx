import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  useAdminFareConfig,
  useAdminSession,
  useAdminUpdateFareConfig,
  useApiConnectionStatus,
} from "@/hooks";
import type { AdminFareConfigView } from "@/lib/api";
import { useToast } from "@/components/shared/toast";
import { CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const fareQuery = useAdminFareConfig();
  const updateFare = useAdminUpdateFareConfig();
  const connectionQuery = useApiConnectionStatus();
  const { data: session } = useAdminSession();
  const toast = useToast();

  const [fare, setFare] = useState<AdminFareConfigView>({
    baseFareKes: 10000,
    perKmKes: 5000,
    minFareKes: 15000,
    driverSharePct: 80,
  });

  useEffect(() => {
    if (fareQuery.data) {
      setFare(fareQuery.data);
    }
  }, [fareQuery.data]);

  const supabaseOk = connectionQuery.data === true;

  const handleSave = () => {
    updateFare.mutate(fare, {
      onSuccess: () => toast.success("Fare configuration saved."),
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Settings"
        description="Platform configuration, security, and API status"
        actions={
          <Button
            onClick={handleSave}
            disabled={updateFare.isPending}
          >
            {updateFare.isPending ? "Saving…" : "Save changes"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Fare configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <QueryState
              isLoading={fareQuery.isLoading}
              isError={fareQuery.isError}
              error={fareQuery.error}
              onRetry={() => fareQuery.refetch()}
            >
              <div className="space-y-2">
                <label className="text-sm font-medium">Base fare (KES)</label>
                <Input
                  type="number"
                  value={fare.baseFareKes / 100}
                  onChange={(e) =>
                    setFare((f) => ({
                      ...f,
                      baseFareKes: Math.round(Number(e.target.value) * 100),
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Per km (KES)</label>
                <Input
                  type="number"
                  value={fare.perKmKes / 100}
                  onChange={(e) =>
                    setFare((f) => ({
                      ...f,
                      perKmKes: Math.round(Number(e.target.value) * 100),
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Minimum fare (KES)</label>
                <Input
                  type="number"
                  value={fare.minFareKes / 100}
                  onChange={(e) =>
                    setFare((f) => ({
                      ...f,
                      minFareKes: Math.round(Number(e.target.value) * 100),
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Driver share (%)</label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={fare.driverSharePct}
                  onChange={(e) =>
                    setFare((f) => ({
                      ...f,
                      driverSharePct: Number(e.target.value),
                    }))
                  }
                />
              </div>
            </QueryState>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification preferences</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-3 text-[#475569] dark:text-muted-foreground">
              <p>Email alerts for critical tickets — active</p>
              <p>Push for new driver applications — active</p>
              <p>Daily revenue summary — active</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>API status (read-only)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: "Supabase REST", ok: supabaseOk },
                { label: "Edge functions", ok: supabaseOk },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-[#111827] dark:text-foreground">
                    {item.label}
                  </span>
                  {item.ok ? (
                    <Badge variant="resolved" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Connected
                    </Badge>
                  ) : (
                    <Badge variant="medium">Not configured</Badge>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Separator className="my-8" />

      <Card>
        <CardHeader>
          <CardTitle>Admin profile</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4 max-w-lg">
          <div className="space-y-2">
            <label className="text-sm font-medium">Display name</label>
            <Input value={session?.name ?? "Operations Admin"} readOnly />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Phone</label>
            <Input value={session?.phone ?? "—"} readOnly />
          </div>
          <p className="sm:col-span-2 text-xs text-[#475569] dark:text-muted-foreground">
            Display name and phone are set via your account on first login.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
