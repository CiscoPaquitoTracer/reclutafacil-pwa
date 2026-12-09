import { useSyncExternalStore } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";

export type Datum = { label: string; value: number };

const BAR = "var(--chart-1)";
const GRID = "var(--border)";
const INK = "var(--muted-foreground)";

function ChartTooltip({ active, payload, unit }: Partial<TooltipContentProps<number, string>> & { unit: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as Datum;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <div className="font-medium text-foreground">{d.label}</div>
      <div className="text-muted-foreground">
        <span className="font-semibold text-foreground tabular-nums">{d.value}</span> {d.value === 1 ? unit : `${unit}s`}
      </div>
    </div>
  );
}

const NARROW = "(max-width: 639px)";

/** true en pantallas de teléfono; en el servidor asume escritorio. */
function useNarrow() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(NARROW);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Barras horizontales: comparar magnitudes entre categorías con nombres largos. */
export function HBarChart({ data, unit = "candidato" }: { data: Datum[]; unit?: string }) {
  const height = Math.max(160, data.length * 34 + 24);
  const narrow = useNarrow();
  return (
    <div style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${d.value}`).join(", ")}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 28, bottom: 4, left: 4 }} barCategoryGap={8}>
          <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="3 3" />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: INK, fontSize: 12 }} />
          <YAxis
            type="category"
            dataKey="label"
            width={narrow ? 96 : 150}
            tickFormatter={(v: string) => (narrow ? clip(v, 14) : v)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--foreground)", fontSize: 12 }}
          />
          <Tooltip cursor={{ fill: "var(--muted)" }} content={<ChartTooltip unit={unit} />} />
          <Bar
            dataKey="value"
            fill={BAR}
            radius={[0, 4, 4, 0]}
            maxBarSize={18}
            label={{ position: "right", fill: "var(--foreground)", fontSize: 12 }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Columnas: evolución en el tiempo (pocas barras). */
export function ColumnChart({ data, unit = "candidato" }: { data: Datum[]; unit?: string }) {
  return (
    <div className="h-56" role="img" aria-label={data.map((d) => `${d.label}: ${d.value}`).join(", ")}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: GRID }} tick={{ fill: INK, fontSize: 12 }} minTickGap={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: INK, fontSize: 12 }} />
          <Tooltip cursor={{ fill: "var(--muted)" }} content={<ChartTooltip unit={unit} />} />
          <Bar dataKey="value" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
