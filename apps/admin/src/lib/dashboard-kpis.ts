import type { AdminChartPoint } from "@/lib/api/mappers";

export type KpiTrend = {
  value: number;
  /** When true, a negative % change is shown as good (e.g. cancellation rate). */
  invertColors?: boolean;
};

export function chartSparkline(
  chartData: AdminChartPoint[],
  key: "trips" | "revenueDisplay"
): number[] {
  if (chartData.length === 0) return [0, 0, 0, 0, 0, 0, 0];
  return chartData.map((row) => row[key]);
}

export function trendFromSeries(values: number[]): KpiTrend | undefined {
  if (values.length < 2) return undefined;
  const last = values[values.length - 1] ?? 0;
  const prev = values[values.length - 2] ?? 0;
  if (prev === 0) {
    return last > 0 ? { value: 100 } : { value: 0 };
  }
  return { value: Math.round(((last - prev) / prev) * 100) };
}

export function parseStatNumber(value: string): number {
  const n = Number(String(value).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function utilizationPercent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}
