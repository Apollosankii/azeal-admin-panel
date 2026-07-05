import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { textDescriptionSm, textHeading } from "@/lib/contrast-classes";

export function QueryState({
  isLoading,
  isError,
  error,
  isEmpty,
  emptyMessage = "No records found.",
  onRetry,
  children,
}: {
  isLoading?: boolean;
  isError?: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  children: ReactNode;
}) {
  if (isLoading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-live="polite">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 clay-card-flat px-6 py-12 text-center">
        <AlertCircle className="h-8 w-8 text-[var(--color-error)]" aria-hidden />
        <p className={textHeading}>Could not load data</p>
        <p className={textDescriptionSm}>{error?.message ?? "Something went wrong."}</p>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="clay-card-flat px-6 py-12 text-center">
        <p className={textDescriptionSm}>{emptyMessage}</p>
      </div>
    );
  }

  return <>{children}</>;
}
