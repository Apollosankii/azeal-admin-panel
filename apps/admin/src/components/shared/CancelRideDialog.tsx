import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const CANCELLATION_REASONS = [
  { value: "admin_cancelled", label: "Admin cancelled" },
  { value: "rider_no_show", label: "Rider no-show" },
  { value: "driver_no_show", label: "Driver no-show" },
  { value: "no_driver_found", label: "No driver found" },
  { value: "payment_failed", label: "Payment failed" },
  { value: "other", label: "Other" },
] as const;

interface CancelRideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading?: boolean;
  onConfirm: (reason: string) => void;
}

export function CancelRideDialog({
  open,
  onOpenChange,
  loading = false,
  onConfirm,
}: CancelRideDialogProps) {
  const [reason, setReason] = useState<string>("admin_cancelled");

  useEffect(() => {
    if (open) setReason("admin_cancelled");
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="presentation"
      onClick={() => !loading && onOpenChange(false)}
    >
      <div className="absolute inset-0 bg-black/50" aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-ride-title"
        className={cn(
          "relative z-[91] w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl",
          "dark:bg-background"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="cancel-ride-title" className="text-lg font-semibold">
          Cancel ride?
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This will cancel the ride for the rider and driver. Select a reason for reporting.
        </p>
        <div className="mt-4 space-y-2">
          <Label htmlFor="cancel-reason">Cancellation reason</Label>
          <select
            id="cancel-reason"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={reason}
            disabled={loading}
            onChange={(e) => setReason(e.target.value)}
          >
            {CANCELLATION_REASONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={loading} onClick={() => onOpenChange(false)}>
            Keep ride
          </Button>
          <Button type="button" variant="destructive" disabled={loading} onClick={() => onConfirm(reason)}>
            {loading ? "Cancelling…" : "Cancel ride"}
          </Button>
        </div>
      </div>
    </div>
  );
}
