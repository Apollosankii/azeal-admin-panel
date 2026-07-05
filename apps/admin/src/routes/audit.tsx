import { createFileRoute } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { useAdminAuditLog } from "@/hooks";
import { shortId } from "@/lib/utils";
import { tableRowHover } from "@/lib/contrast-classes";
import { Clock, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/audit")({
  component: AuditLogPage,
});

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

function AuditLogPage() {
  const auditQuery = useAdminAuditLog(100, 0);
  const entries = auditQuery.data ?? [];

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Admin audit log"
        description="Track administrative actions for compliance and accountability"
        actions={
          <Badge variant="outline" className="text-xs font-mono">
            {entries.length} entries
          </Badge>
        }
      />

      <QueryState
        isLoading={auditQuery.isLoading}
        isError={auditQuery.isError}
        error={auditQuery.error}
        onRetry={() => auditQuery.refetch()}
        isEmpty={entries.length === 0}
        emptyMessage="No audit log entries yet."
      >
        {entries.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Shield className="mx-auto h-8 w-8 mb-3 opacity-40" />
              <p>Actions will appear here after admins perform operations.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left py-3 px-4 font-medium">Time</th>
                  <th className="text-left py-3 px-4 font-medium">Admin</th>
                  <th className="text-left py-3 px-4 font-medium">Action</th>
                  <th className="text-left py-3 px-4 font-medium">Target</th>
                  <th className="text-left py-3 px-4 font-medium">Target ID</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const admin = entry.admin as { name: string | null; email: string | null } | null;
                  return (
                    <tr key={entry.id} className={tableRowHover}>
                      <td className="py-3 px-4 whitespace-nowrap text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3 w-3" />
                          {timeAgo(new Date(entry.created_at))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {admin?.name ?? admin?.email ?? (entry.admin_id ? shortId(entry.admin_id) : "—")}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={entry.action.includes("delete") || entry.action.includes("suspend") ? "destructive" : "default"}>
                          {entry.action}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">{entry.target_type}</td>
                      <td className="py-3 px-4 font-mono text-xs text-muted-foreground">
                        {entry.target_id ? shortId(entry.target_id) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </>
  );
}
