import { cn } from "@/lib/utils";

export function KpiProgressRing({
  value,
  label,
  color = "hsl(var(--primary))",
  size = 44,
}: {
  value: number;
  label?: string;
  color?: string;
  size?: number;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-2">
      <div className="relative clay-recessed rounded-full p-0.5" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-black/5 dark:text-white/10"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[var(--color-on-surface)]"
          )}
        >
          {clamped}%
        </span>
      </div>
      {label ? <span className="text-[11px] text-muted-foreground">{label}</span> : null}
    </div>
  );
}
