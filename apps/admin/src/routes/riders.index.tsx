import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { Input } from "@/components/ui/input";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { useAdminRiders, useCreateRider } from "@/hooks";
import { formatKes, initials } from "@/lib/utils";
import { tableRowHover } from "@/lib/contrast-classes";
import { Search } from "lucide-react";

export const Route = createFileRoute("/riders/")({
  component: RidersPage,
});

function RidersPage() {
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const toast = useToast();
  const ridersQuery = useAdminRiders();
  const createRider = useCreateRider();

  const source = ridersQuery.data ?? [];

  const filtered = source.filter((r) => {
    const q = search.toLowerCase();
    return (
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.phone.includes(q) ||
      r.email.toLowerCase().includes(q)
    );
  });

  const handleCreate = () => {
    if (!newName.trim()) {
      toast.error("Name is required.");
      return;
    }
    createRider.mutate(
      {
        name: newName,
        phone: newPhone || undefined,
        email: newEmail || undefined,
      },
      {
        onSuccess: () => {
          setCreateOpen(false);
          setNewName("");
          setNewPhone("");
          setNewEmail("");
          toast.success("Rider created.");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Riders"
        description="Customer accounts, ride history, and wallet balances"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            Add rider
          </Button>
        }
      />

      <AdminFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add rider"
        description="Provision a rider account. They will need mobile app sign-up to log in."
        submitLabel="Create rider"
        loading={createRider.isPending}
        onSubmit={handleCreate}
      >
        <FormField label="Name">
          <input
            className={fieldClassName}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Jane Doe"
          />
        </FormField>
        <FormField label="Phone">
          <input
            className={fieldClassName}
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="+254…"
          />
        </FormField>
        <FormField label="Email">
          <input
            type="email"
            className={fieldClassName}
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="jane@example.com"
          />
        </FormField>
      </AdminFormDialog>

      <div className="relative max-w-sm mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-muted-foreground" />
        <Input
          placeholder="Search riders…"
          className="pl-9 bg-[#F8FAFC] dark:bg-background"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card className="overflow-hidden">
        <QueryState
          isLoading={ridersQuery.isLoading}
          isError={ridersQuery.isError}
          error={ridersQuery.error}
          onRetry={() => ridersQuery.refetch()}
          isEmpty={filtered.length === 0}
          emptyMessage="No riders match your search."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-[#F8FAFC] dark:bg-muted">
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Rider</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Contact</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Status</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Rides</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Rating</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Wallet</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Joined</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className={tableRowHover}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {initials(r.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{r.name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-[#475569] dark:text-muted-foreground">
                      <div>{r.phone}</div>
                      {r.email !== "—" ? <div className="text-xs">{r.email}</div> : null}
                    </td>
                    <td className="p-4">
                      <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge>
                    </td>
                    <td className="p-4">{r.totalRides}</td>
                    <td className="p-4">{r.rating.toFixed(1)}</td>
                    <td className="p-4">{formatKes(r.walletKes)}</td>
                    <td className="p-4 text-[#475569] dark:text-muted-foreground">{r.joined}</td>
                    <td className="p-4">
                      <Link to="/riders/$id" params={{ id: r.id }}>
                        <Button variant="outline" size="sm">View</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
      </Card>
    </>
  );
}
