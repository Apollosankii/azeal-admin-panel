import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AdminFormDialog,
  fieldClassName,
  FormField,
} from "@/components/shared/AdminFormDialog";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import {
  useAdminSession,
  useAdminSupportTickets,
  useCreateSupportTicket,
  useUpdateSupportTicket,
} from "@/hooks";
import type { AdminSupportTicket } from "@/lib/api";
import { cn } from "@/lib/utils";
import { tableHeaderRow, tableRowHover, tableRowSelected } from "@/lib/contrast-classes";

export const Route = createFileRoute("/support")({
  component: SupportPage,
});

const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
const STATUSES = ["open", "in_progress", "resolved", "closed"] as const;

function SupportPage() {
  const toast = useToast();
  const { data: session } = useAdminSession();
  const ticketsQuery = useAdminSupportTickets();
  const createTicket = useCreateSupportTicket();
  const updateTicket = useUpdateSupportTicket();

  const tickets = ticketsQuery.data ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [newReporter, setNewReporter] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newPriority, setNewPriority] =
    useState<(typeof PRIORITIES)[number]>("medium");

  const selected = tickets.find((t) => t.id === selectedId) ?? tickets[0] ?? null;
  const [editStatus, setEditStatus] = useState<(typeof STATUSES)[number]>("open");
  const [editPriority, setEditPriority] =
    useState<(typeof PRIORITIES)[number]>("medium");
  const [editBody, setEditBody] = useState("");

  useEffect(() => {
    if (!selected) return;
    setEditStatus(selected.status as (typeof STATUSES)[number]);
    setEditPriority(selected.priority as (typeof PRIORITIES)[number]);
    setEditBody(selected.body ?? "");
  }, [selected?.id, selected?.status, selected?.priority, selected?.body]);

  const handleCreate = () => {
    if (!newSubject.trim() || !newReporter.trim()) {
      toast.error("Subject and reporter name are required.");
      return;
    }
    createTicket.mutate(
      {
        subject: newSubject,
        reporter_name: newReporter,
        body: newBody,
        priority: newPriority,
      },
      {
        onSuccess: () => {
          setCreateOpen(false);
          setNewSubject("");
          setNewReporter("");
          setNewBody("");
          toast.success("Ticket created.");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleSave = () => {
    if (!selected) return;
    updateTicket.mutate(
      {
        ticketId: selected.id,
        patch: {
          status: editStatus,
          priority: editPriority,
          body: editBody,
        },
      },
      {
        onSuccess: () => toast.success("Ticket updated."),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleAssignToMe = () => {
    if (!selected || !session) return;
    updateTicket.mutate(
      {
        ticketId: selected.id,
        patch: { assignee_id: session.id, status: "in_progress" },
      },
      {
        onSuccess: () => toast.success("Ticket assigned to you."),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Support center"
        description="Tickets, priorities, and agent assignment"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            New ticket
          </Button>
        }
      />

      <AdminFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New support ticket"
        description="Create a ticket on behalf of a rider or guest."
        submitLabel="Create"
        loading={createTicket.isPending}
        onSubmit={handleCreate}
      >
        <FormField label="Subject">
          <input
            className={fieldClassName}
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
          />
        </FormField>
        <FormField label="Reporter name">
          <input
            className={fieldClassName}
            value={newReporter}
            onChange={(e) => setNewReporter(e.target.value)}
          />
        </FormField>
        <FormField label="Priority">
          <select
            className={fieldClassName}
            value={newPriority}
            onChange={(e) =>
              setNewPriority(e.target.value as (typeof PRIORITIES)[number])
            }
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Message">
          <Textarea
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            rows={4}
          />
        </FormField>
      </AdminFormDialog>

      <QueryState
        isLoading={ticketsQuery.isLoading}
        isError={ticketsQuery.isError}
        error={ticketsQuery.error}
        onRetry={() => ticketsQuery.refetch()}
        isEmpty={tickets.length === 0}
        emptyMessage="No support tickets yet."
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className={tableHeaderRow}>
                    <th className="text-left p-4 font-medium">ID</th>
                    <th className="text-left p-4 font-medium">Subject</th>
                    <th className="text-left p-4 font-medium">User</th>
                    <th className="text-left p-4 font-medium">Priority</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr
                      key={t.id}
                      className={cn(
                        tableRowHover,
                        "cursor-pointer",
                        selected?.id === t.id && tableRowSelected
                      )}
                      onClick={() => setSelectedId(t.id)}
                    >
                      <td className="p-4 font-mono">#{t.displayId}</td>
                      <td className="p-4 font-medium">{t.subject}</td>
                      <td className="p-4">{t.user}</td>
                      <td className="p-4">
                        <Badge variant={statusBadgeVariant(t.priority)}>
                          {t.priority}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <Badge variant={statusBadgeVariant(t.status)}>
                          {t.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="p-4 text-muted-foreground">{t.assignee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-4">
              <p className="text-sm font-medium">Ticket detail</p>
              {selected ? (
                <>
                  <p className="text-sm font-medium">{selected.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    {selected.user} · updated {selected.updated}
                  </p>
                  <>
                    <FormField label="Status">
                      <select
                        className={fieldClassName}
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(
                            e.target.value as (typeof STATUSES)[number]
                          )
                        }
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label="Priority">
                      <select
                        className={fieldClassName}
                        value={editPriority}
                        onChange={(e) =>
                          setEditPriority(
                            e.target.value as (typeof PRIORITIES)[number]
                          )
                        }
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label="Message">
                      <Textarea
                        value={editBody}
                        onChange={(e) => setEditBody(e.target.value)}
                        rows={5}
                      />
                    </FormField>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={updateTicket.isPending}
                        onClick={handleSave}
                      >
                        Save changes
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updateTicket.isPending || !session}
                        onClick={handleAssignToMe}
                      >
                        Assign to me
                      </Button>
                    </div>
                  </>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Select a ticket to view details.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </QueryState>
    </>
  );
}
