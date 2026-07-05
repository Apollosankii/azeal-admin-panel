import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listAdminRoles,
  setAdminRoleByEmail,
  deleteAdminRole,
  deleteAdminRoleByEmail,
  inviteAdminStaff,
  searchAdminStaff,
  type AdminRole,
} from "@ride-hailing/core";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/shared/toast";
import { Shield, Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/admin-roles")({
  component: AdminRolesPage,
});

const ROLE_OPTIONS: AdminRole[] = ["super_admin", "admin", "support", "analyst"];

const ROLE_BADGE_VARIANTS: Record<AdminRole, "critical" | "open" | "inProgress" | "neutral"> = {
  super_admin: "critical",
  admin: "open",
  support: "inProgress",
  analyst: "neutral",
};

function InviteStaffDialog({
  onInvited,
}: {
  onInvited: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<AdminRole>("analyst");
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleSubmit = async () => {
    if (!email.trim()) return;
    setLoading(true);
    try {
      await inviteAdminStaff({
        email: email.trim(),
        name: name.trim() || email.trim().split("@")[0],
        role,
      });
      toast.success(`Invite sent to ${email.trim()}`);
      setOpen(false);
      setEmail("");
      setName("");
      setRole("analyst");
      onInvited();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to invite staff");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Invite staff
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite staff member</DialogTitle>
          <DialogDescription>
            Sends an email invite and assigns the selected role immediately.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <Input
              type="email"
              placeholder="support@azeal.app"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              placeholder="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Role</label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading || !email.trim()}>
            {loading ? "Sending…" : "Send invite"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AssignRoleDialog({
  onAssign,
}: {
  onAssign: (email: string, role: AdminRole) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("analyst");
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleSubmit = async () => {
    if (!email.trim()) return;
    setLoading(true);
    try {
      await onAssign(email.trim(), role);
      toast.success("Role assigned successfully");
      setOpen(false);
      setEmail("");
      setRole("analyst");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to assign role");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Assign role
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign staff role</DialogTitle>
          <DialogDescription>
            Enter an existing admin&apos;s email and choose their access level.
            To add someone new, use Invite staff instead.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label htmlFor="assign-email" className="text-sm font-medium">
              Email
            </label>
            <Input
              id="assign-email"
              type="email"
              placeholder="staff@azeal.app"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Role</label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading || !email.trim()}>
            {loading ? "Assigning…" : "Assign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AdminRolesPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState("");

  const rolesQuery = useQuery({
    queryKey: ["admin-roles-list"],
    queryFn: listAdminRoles,
    staleTime: 30_000,
  });

  const searchQuery = useQuery({
    queryKey: ["admin-staff-search", search],
    queryFn: () => searchAdminStaff(search),
    enabled: search.trim().length >= 2,
    staleTime: 10_000,
  });

  const assignMutation = useMutation({
    mutationFn: ({
      email,
      role,
    }: {
      email: string;
      role: AdminRole;
    }) => setAdminRoleByEmail(email, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-roles-list"] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: ({ email, userId }: { email: string | null; userId: string }) =>
      email ? deleteAdminRoleByEmail(email) : deleteAdminRole(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-roles-list"] });
    },
  });

  const handleAssign = async (email: string, role: AdminRole) => {
    await assignMutation.mutateAsync({ email, role });
  };

  const handleRemove = async (
    email: string | null,
    name: string | null,
    userId: string
  ) => {
    const label = email ?? name ?? "this staff member";
    if (!confirm(`Remove access for ${label}? They will lose access to this panel.`)) {
      return;
    }
    try {
      await removeMutation.mutateAsync({ email, userId });
      toast.success("Role removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove role");
    }
  };

  const roles = rolesQuery.data ?? [];
  const searchResults = searchQuery.data ?? [];

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Staff & roles"
        description="Invite staff, search by email, and manage role-based access"
        actions={
          <div className="flex gap-2">
            <InviteStaffDialog onInvited={() => rolesQuery.refetch()} />
            <AssignRoleDialog onAssign={handleAssign} />
          </div>
        }
      />

      {search.trim().length >= 2 ? (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Search results</CardTitle>
          </CardHeader>
          <CardContent>
            {searchResults.length === 0 ? (
              <p className="text-sm text-muted-foreground">No admin users match that search.</p>
            ) : (
              <ul className="space-y-2">
                {searchResults.map((user) => (
                  <li key={user.id} className="flex items-center justify-between text-sm">
                    <span>
                      {user.name ?? "—"}
                      {user.email ? ` · ${user.email}` : ""}
                    </span>
                    <Badge variant="neutral">{user.role}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      <div className="mb-4 max-w-md">
        <Input
          placeholder="Search staff by email or name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Permission assignments</CardTitle>
        </CardHeader>
        <CardContent>
          <QueryState
            isLoading={rolesQuery.isLoading}
            isError={rolesQuery.isError}
            error={rolesQuery.error}
            onRetry={() => rolesQuery.refetch()}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="w-[80px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No roles assigned yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  roles.map((r) => (
                    <TableRow key={r.user_id}>
                      <TableCell>{r.name ?? "—"}</TableCell>
                      <TableCell>{r.email ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={ROLE_BADGE_VARIANTS[r.role]}>
                          {r.role.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemove(r.email, r.name, r.user_id)}
                          disabled={removeMutation.isPending}
                          title="Remove role"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </QueryState>
        </CardContent>
      </Card>
    </>
  );
}
