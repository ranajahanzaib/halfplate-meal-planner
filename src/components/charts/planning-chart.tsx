"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
export function PlanningChart({
  categories,
}: {
  categories: { category: string; count: number }[];
}) {
  return (
    <div
      className="planning-chart"
      role="img"
      aria-label={categories
        .map((c) => c.category + " " + c.count + " meals")
        .join(", ")}
    >
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={categories} accessibilityLayer>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="category" stroke="var(--muted)" tickLine={false} />
          <YAxis allowDecimals={false} stroke="var(--muted)" tickLine={false} />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 8,
            }}
          />
          <Bar
            dataKey="count"
            name="Meals"
            fill="var(--primary)"
            radius={[6, 6, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
