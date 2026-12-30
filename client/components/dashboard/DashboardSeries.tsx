import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardPoint } from "@/api/services/dashboardKpiService";
import { formatKpiValue, formatPointLabel, type WidgetView } from "./dashboardWidgets";

const AXIS_TICK = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };
const AXIS_WIDTH = 64;
const STROKE_WIDTH = 2;
const PRIMARY = "hsl(var(--primary))";
const NEGATIVE = "hsl(var(--destructive))";
const COMPACT = new Intl.NumberFormat("es-PE", { notation: "compact", maximumFractionDigits: 1 });

export function DashboardSeries({
  points,
  currency,
  view,
  title,
}: {
  points: DashboardPoint[];
  currency: string | null;
  view: WidgetView;
  title: string;
}) {
  const data = points.map((point) => ({ label: formatPointLabel(point.label, view), value: point.value }));
  const list = (
    <dl className="divide-y divide-border text-sm">
      {data.map((point, index) => (
        <div key={`${point.label}-${index}`} className="flex items-center justify-between gap-3 py-1.5">
          <dt className="truncate text-muted-foreground">{point.label}</dt>
          <dd className="whitespace-nowrap text-right font-medium tabular-nums">{formatKpiValue(point.value, currency)}</dd>
        </div>
      ))}
    </dl>
  );
  if (view.series !== "line" && view.series !== "bar") return list;

  const axes = [
    <CartesianGrid key="grid" vertical={false} stroke="hsl(var(--border))" />,
    <XAxis key="x" dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />,
    <YAxis
      key="y"
      width={AXIS_WIDTH}
      tick={AXIS_TICK}
      tickLine={false}
      axisLine={false}
      tickFormatter={(value: number) => COMPACT.format(value)}
    />,
    <Tooltip
      key="tooltip"
      cursor={{ fill: "hsl(var(--muted))", stroke: "hsl(var(--border))" }}
      contentStyle={{
        background: "hsl(var(--popover))",
        color: "hsl(var(--popover-foreground))",
        border: "1px solid hsl(var(--border))",
        borderRadius: "var(--radius)",
      }}
      itemStyle={{ color: "hsl(var(--popover-foreground))" }}
      formatter={(value: number) => formatKpiValue(value, currency)}
    />,
  ];

  return (
    <div>
      <div className="h-56" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          {view.series === "line" ? (
            <LineChart data={data} accessibilityLayer={false}>
              {axes}
              <Line type="monotone" dataKey="value" name={title} stroke={PRIMARY} strokeWidth={STROKE_WIDTH} dot={false} isAnimationActive={false} />
            </LineChart>
          ) : (
            <BarChart data={data} accessibilityLayer={false}>
              {axes}
              <ReferenceLine y={0} stroke="hsl(var(--border))" />
              <Bar dataKey="value" name={title} fill={PRIMARY} isAnimationActive={false}>
                {data.map((point, index) => (
                  <Cell key={index} fill={(point.value ?? 0) < 0 ? NEGATIVE : PRIMARY} />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <div className="sr-only">{list}</div>
    </div>
  );
}
