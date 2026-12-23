"use client";

import { useReducedMotion } from "motion/react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardTitle } from "@/components/ui/card";

export type Point = { label: string; value: number };
const COLORS = ["#c99a45", "#b76887", "#6e75b8", "#c96a5d", "var(--primary)", "#8c6ba8", "#8c958f"];
const axis = { stroke: "var(--muted-foreground)", fontSize: 12, tickLine: false, axisLine: false };
const tip = { contentStyle: { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }, itemStyle: { color: "var(--foreground)" } };
const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(n);

function Frame({ title, data, children }: { title: string; data: Point[]; children: React.ReactElement }) {
  return (
    <Card className="min-w-0">
      <CardTitle>{title}</CardTitle>
      <div className="h-64" aria-hidden><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
      <table className="sr-only"><caption>{title}</caption><tbody>{data.map((d) => <tr key={d.label}><th>{d.label}</th><td>{d.value}</td></tr>)}</tbody></table>
    </Card>
  );
}

export function TrendChart({ title, data, type = "area" }: { title: string; data: Point[]; type?: "area" | "bar" }) {
  const animate = !useReducedMotion();
  const grid = <CartesianGrid stroke="var(--border)" vertical={false} />;
  return (
    <Frame title={title} data={data}>
      {type === "area" ? (
        <AreaChart data={data}>{grid}<XAxis dataKey="label" {...axis} /><YAxis width={44} tickFormatter={compact} {...axis} /><Tooltip {...tip} />
          <Area dataKey="value" name={title} type="monotone" stroke="var(--primary)" strokeWidth={2.5} fill="var(--primary)" fillOpacity={0.14} isAnimationActive={animate} />
        </AreaChart>
      ) : (
        <BarChart data={data}>{grid}<XAxis dataKey="label" {...axis} /><YAxis width={44} allowDecimals={false} {...axis} /><Tooltip {...tip} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="value" name={title} fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={animate} />
        </BarChart>
      )}
    </Frame>
  );
}

export function StatusChart({ title, data }: { title: string; data: Point[] }) {
  const animate = !useReducedMotion();
  return (
    <Card className="min-w-0">
      <CardTitle>{title}</CardTitle>
      {data.length === 0 ? <p className="text-sm text-muted-foreground">No bookings yet.</p> : (
        <>
          <div className="h-48" aria-hidden>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart><Tooltip {...tip} />
                <Pie data={data} dataKey="value" nameKey="label" innerRadius="60%" outerRadius="90%" paddingAngle={3} stroke="none" isAnimationActive={animate}>
                  {data.map((d, i) => <Cell key={d.label} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {data.map((d, i) => <li key={d.label} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{d.label}<span className="ml-auto font-medium">{d.value}</span></li>)}
          </ul>
        </>
      )}
    </Card>
  );
}
