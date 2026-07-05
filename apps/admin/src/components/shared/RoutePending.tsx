import { Skeleton } from "@/components/ui/skeleton";

/** Shown while a lazy route chunk loads (TanStack auto code-splitting). */
export function RoutePending() {
  return (
    <div className="flex min-h-[50vh] flex-col gap-4 p-6 md:p-10">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
