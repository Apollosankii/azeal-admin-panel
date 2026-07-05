import { type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { KpiProgressRing } from "@/components/shared/KpiProgressRing";
import { KpiSparkline } from "@/components/shared/KpiSparkline";
import { KpiTrendBadge } from "@/components/shared/KpiTrendBadge";
import { cn } from "@/lib/utils";
import { textDescription, textDescriptionXs, textHeading, iconMuted } from "@/lib/contrast-classes";
import type { KpiTrend } from "@/lib/dashboard-kpis";

export function StatCard({
  label,
  value,
  delta,
  icon: Icon,
  live,
  className,
  sparkline,
  sparklineColor = "hsl(var(--primary))",
  sparklineVariant = "area",
  trend,
  progress,
  progressLabel,
  progressColor,
  metricHint,
}: {
  label: string;
  value: string;
  delta?: string;
  icon?: LucideIcon;
  live?: boolean;
  className?: string;
  sparkline?: number[];
  sparklineColor?: string;
  sparklineVariant?: "area" | "bar";
  trend?: KpiTrend;
  progress?: number;
  progressLabel?: string;
  progressColor?: string;
  metricHint?: string;
}) {
  return (
    <div
      className={cn(
        "clay-card-inflated clay-card-interactive group relative overflow-hidden rounded-[var(--radius-card,32px)] p-5 transition-all duration-300",
        className
      )}
    >
      <div
        className="pointer-events-none absolute -right-6 -top-6 z-0 h-24 w-24 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-50 dark:opacity-25 dark:group-hover:opacity-35"
        style={{ background: `radial-gradient(circle, ${sparklineColor}55 0%, transparent 70%)` }}
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className={cn("text-sm font-medium", textDescription)}>{label}</p>
            {live ? (
              <Badge variant="live" className="shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse-live" />
                Live
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-2">
            <p className={cn("text-[1.65rem] font-bold leading-none tracking-tight", textHeading)}>
              {value}
            </p>
            <KpiTrendBadge trend={trend} />
          </div>

          {delta ? <p className={textDescriptionXs}>{delta}</p> : null}
          {metricHint ? (
            <p className="text-[11px] font-medium text-[var(--color-primary)]">{metricHint}</p>
          ) : null}
        </div>

        {Icon ? (
          <div className={cn("shrink-0 clay-recessed rounded-2xl p-3")}>
            <Icon className={cn("h-5 w-5", iconMuted)} style={{ color: sparklineColor }} />
          </div>
        ) : null}
      </div>

      {sparkline && sparkline.length > 0 ? (
        <div className="relative z-10 mt-4">
          <KpiSparkline data={sparkline} color={sparklineColor} variant={sparklineVariant} />
          <p className="mt-1.5 text-center text-[10px] uppercase tracking-wider text-muted-foreground">
            7-day trend
          </p>
        </div>
      ) : null}

      {progress != null ? (
        <div className="relative z-10 mt-3 border-t border-white/40 pt-3 dark:border-white/5">
          <KpiProgressRing
            value={progress}
            label={progressLabel}
            color={progressColor ?? sparklineColor}
          />
        </div>
      ) : null}
    </div>
  );
}
