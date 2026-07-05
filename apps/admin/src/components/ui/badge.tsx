import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium capitalize",
  {
    variants: {
      variant: {
        critical:
          "bg-[#DC2626] text-white dark:border-red-800 dark:bg-red-950/50 dark:text-red-300",
        high:
          "bg-[#EA580C] text-white dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
        medium:
          "bg-[#D97706] text-white dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
        open:
          "bg-[#2563EB] text-white dark:border-transparent dark:bg-primary/10 dark:text-primary",
        inProgress:
          "bg-[#7C3AED] text-white dark:border-transparent dark:bg-primary/10 dark:text-primary",
        resolved:
          "bg-[#16A34A] text-white dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
        live:
          "bg-[#7C3AED] text-white gap-1.5 dark:border-transparent dark:bg-slate-800 dark:text-slate-50",
        neutral:
          "bg-[#475569] text-white dark:border-transparent dark:bg-secondary dark:text-secondary-foreground",
        outline:
          "border-[#E2E8F0] bg-transparent text-[#475569] dark:border-border dark:text-muted-foreground",
        secondary:
          "bg-[#F1F5F9] text-[#475569] dark:bg-secondary dark:text-secondary-foreground",
        default:
          "bg-[#2563EB] text-white dark:bg-primary dark:text-primary-foreground",
        destructive:
          "bg-[#DC2626] text-white dark:border-red-800 dark:bg-red-950/50 dark:text-red-300",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export function statusBadgeVariant(
  status: string
): VariantProps<typeof badgeVariants>["variant"] {
  switch (status) {
    case "critical":
    case "failed":
    case "suspended":
    case "cancelled":
    case "offline":
      return "critical";
    case "high":
      return "high";
    case "medium":
      return "medium";
    case "open":
    case "pending":
    case "requested":
    case "matched":
      return "open";
    case "in_progress":
    case "busy":
    case "accepted":
    case "arriving":
    case "ongoing":
    case "scheduled":
      return "inProgress";
    case "resolved":
    case "success":
    case "completed":
    case "approved":
    case "active":
    case "online":
      return "resolved";
    default:
      return "neutral";
  }
}

export { Badge, badgeVariants };
