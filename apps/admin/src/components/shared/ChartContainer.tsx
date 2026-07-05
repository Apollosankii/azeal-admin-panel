import type { ReactElement } from "react";
import { ResponsiveContainer } from "recharts";

/** Recharts needs a parent with explicit pixel height — percentage height often resolves to -1. */
export function ChartContainer({
  height = 260,
  children,
}: {
  height?: number;
  children: ReactElement;
}) {
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}
