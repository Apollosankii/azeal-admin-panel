import { Area, AreaChart, Bar, BarChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

type SparklineVariant = "area" | "bar";

export function KpiSparkline({
  data,
  color = "hsl(var(--primary))",
  variant = "area",
  className,
}: {
  data: number[];
  color?: string;
  variant?: SparklineVariant;
  className?: string;
}) {
  const series = data.map((value, index) => ({ index, value }));

  return (
    <div className={cn("clay-well h-14 w-full overflow-hidden rounded-2xl px-1 py-1", className)}>
      <ResponsiveContainer width="100%" height="100%">
        {variant === "bar" ? (
          <BarChart data={series} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <Bar dataKey="value" fill={color} radius={[3, 3, 0, 0]} isAnimationActive={false} />
          </BarChart>
        ) : (
          <AreaChart data={series} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`kpi-spark-${color.replace(/[^a-z0-9]/gi, "")}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#kpi-spark-${color.replace(/[^a-z0-9]/gi, "")})`}
              isAnimationActive={false}
              dot={false}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
