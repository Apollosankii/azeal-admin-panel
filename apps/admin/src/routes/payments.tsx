import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/shared/toast";
import {
  useAdminPaymentSummary,
  useAdminTransactions,
  useRefundTransaction,
  useProcessPayout,
  useAdminSession,
} from "@/hooks";
import { downloadCsv } from "@/lib/export-csv";
import type { AdminTransactionListItem } from "@/lib/api/mappers";
import { formatKes, shortId } from "@/lib/utils";
import { tableRowHover } from "@/lib/contrast-classes";
import { DollarSign, Wallet, TrendingUp, RotateCcw } from "lucide-react";
import { ChartContainer } from "@/components/shared/ChartContainer";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

export const Route = createFileRoute("/payments")({
  component: PaymentsPage,
});

const REFUNDABLE_TYPES = new Set(["topup", "ride_payment"]);

function canRefund(tx: AdminTransactionListItem): boolean {
  return (
    tx.status === "success" &&
    REFUNDABLE_TYPES.has(tx.type) &&
    !tx.refundedTransactionId
  );
}

function exportTransactionsToCsv(transactions: AdminTransactionListItem[]) {
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(
    `payments-export-${date}.csv`,
    [
      "Transaction ID",
      "User",
      "Type",
      "Amount (KES)",
      "Status",
      "M-Pesa ref",
      "Created",
    ],
    transactions.map((t) => [
      t.id,
      t.user,
      t.type,
      String(t.amountKes),
      t.status,
      t.mpesaRef ?? "",
      t.createdAt,
    ])
  );
}

function PayoutActions({ tx }: { tx: AdminTransactionListItem }) {
  const processPayout = useProcessPayout();
  const toast = useToast();

  if (tx.type !== "payout" || tx.status !== "pending") return null;

  const run = (action: "approve" | "reject") => {
    processPayout.mutate(
      { transactionId: tx.id, action },
      {
        onSuccess: () => toast.success(action === "approve" ? "Payout approved." : "Payout rejected."),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <div className="flex gap-1">
      <Button size="sm" variant="outline" disabled={processPayout.isPending} onClick={() => run("approve")}>
        Approve
      </Button>
      <Button size="sm" variant="outline" disabled={processPayout.isPending} onClick={() => run("reject")}>
        Reject
      </Button>
    </div>
  );
}

function RefundDialog({ tx }: { tx: AdminTransactionListItem }) {
  const { data: session } = useAdminSession();
  const refundMutation = useRefundTransaction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  const handleRefund = async () => {
    if (!session?.id) return;
    await refundMutation.mutateAsync({
      txId: tx.id,
      reason: reason.trim() || "Refund requested by admin",
      adminId: session.id,
    });
    setOpen(false);
    setReason("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" title="Refund transaction">
          <RotateCcw className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Refund Transaction</DialogTitle>
          <DialogDescription>
            This will credit{" "}
            <strong>{formatKes(tx.amountKes)}</strong> back to{" "}
            <strong>{tx.user}</strong>&apos;s wallet. This action cannot be
            undone.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="reason">Reason (optional)</Label>
          <Input
            id="reason"
            placeholder="e.g. Duplicate charge, customer request"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleRefund} disabled={refundMutation.isPending}>
            {refundMutation.isPending ? "Processing…" : "Confirm refund"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PaymentsPage() {
  const summaryQuery = useAdminPaymentSummary();
  const transactionsQuery = useAdminTransactions();

  const summary = summaryQuery.data;

  const transactions = transactionsQuery.data ?? [];

  const commission = summary?.commission ?? [];

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Payments"
        description="Revenue, transactions, payouts, and commission"
        actions={
          <Button
            variant="outline"
            disabled={transactions.length === 0}
            onClick={() => exportTransactionsToCsv(transactions)}
          >
            Export
          </Button>
        }
      />

      <QueryState
        isLoading={summaryQuery.isLoading}
        isError={summaryQuery.isError}
        error={summaryQuery.error}
        onRetry={() => summaryQuery.refetch()}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <StatCard
            label="Revenue (7d)"
            value={summary?.revenue7d ?? "—"}
            icon={DollarSign}
          />
          <StatCard
            label="Pending payouts"
            value={summary?.pendingPayouts ?? "—"}
            icon={Wallet}
            live
          />
          <StatCard
            label="Success rate"
            value={summary?.successRate ?? "—"}
            icon={TrendingUp}
          />
        </div>
      </QueryState>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 lg:col-span-1">
          <h3 className="mb-4 font-semibold text-[#111827] dark:text-foreground">
            Commission breakdown
          </h3>
          <ChartContainer height={200}>
            <PieChart>
              <Pie data={commission} dataKey="value" innerRadius={50} outerRadius={80}>
                {commission.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ChartContainer>
        </Card>

        <Card className="lg:col-span-2 overflow-hidden">
          <QueryState
            isLoading={transactionsQuery.isLoading}
            isError={transactionsQuery.isError}
            error={transactionsQuery.error}
            onRetry={() => transactionsQuery.refetch()}
            isEmpty={transactions.length === 0}
            emptyMessage="No transactions yet."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-[#F8FAFC] dark:bg-muted">
                    <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">ID</th>
                    <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">User</th>
                    <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Type</th>
                    <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Amount</th>
                    <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Status</th>
                    <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">M-Pesa ref</th>
                    <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr
                      key={t.id}
                      className={tableRowHover}
                    >
                      <td className="p-4 font-mono text-xs">{shortId(t.id)}</td>
                      <td className="p-4">{t.user}</td>
                      <td className="p-4 capitalize">{t.type.replace("_", " ")}</td>
                      <td className="p-4">{formatKes(t.amountKes)}</td>
                      <td className="p-4">
                        {t.refundedTransactionId ? (
                          <Badge variant="secondary">Refunded</Badge>
                        ) : (
                          <Badge variant={statusBadgeVariant(t.status)}>{t.status}</Badge>
                        )}
                      </td>
                      <td className="p-4 font-mono text-xs">{t.mpesaRef ?? "—"}</td>
                      <td className="p-4">
                        {canRefund(t) ? <RefundDialog tx={t} /> : null}
                        <PayoutActions tx={t} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </QueryState>
        </Card>
      </div>
    </>
  );
}
