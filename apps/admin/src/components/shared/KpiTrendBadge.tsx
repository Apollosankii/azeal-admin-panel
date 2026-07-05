import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function KpiTrendBadge({
  trend,
  invertColors = false,
}: {
  trend?: { value: number; invertColors?: boolean };
  invertColors?: boolean;
}) {
  if (trend == null) return null;

  const invert = invertColors || trend.invertColors;
  const { value } = trend;
  const isUp = value > 0;
  const isDown = value < 0;
  const isFlat = value === 0;

  const positive = invert ? isDown : isUp;
  const negative = invert ? isUp : isDown;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold clay-recessed",
        positive && "text-emerald-700 dark:text-emerald-400",
        negative && "text-rose-700 dark:text-rose-400",
        isFlat && "text-muted-foreground"
      )}
    >
      {isFlat ? (
        <Minus className="h-3 w-3" />
      ) : isUp ? (
        <TrendingUp className="h-3 w-3" />
      ) : (
        <TrendingDown className="h-3 w-3" />
      )}
      {isFlat ? "0%" : `${value > 0 ? "+" : ""}${value}%`}
    </span>
  );
}
