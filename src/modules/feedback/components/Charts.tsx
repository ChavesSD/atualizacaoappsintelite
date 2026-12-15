"use client";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SECTOR_LABEL } from "@/lib/users";
import { TYPE_LABEL } from "../lib/constants";
import { oneDecimal, type DashboardStats } from "../lib/client";

type Props = Pick<DashboardStats, "sectorStats" | "typeStats">;

const AXIS = { fill: "var(--muted)", fontSize: 13 } as const;

/** Dica ao passar o mouse / focar: nome, valor e, quando existe, a nota média. */
function Tip({ active, payload, unit }: { active?: boolean; payload?: { payload: { label: string; count: number; avg?: number } }[]; unit: string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0]!.payload;
  return (
    <div className="fb-tip">
      <strong>{p.label}</strong>
      <div>{p.count} {p.count === 1 ? unit : `${unit}s`}</div>
      {p.avg !== undefined && <div className="muted">Nota média {oneDecimal(p.avg)}</div>}
    </div>
  );
}

function ChartCard({ id, title, summary, children, table }: { id: string; title: string; summary: string; children: React.ReactNode; table: React.ReactNode }) {
  return (
    <figure className="card fb-chart" aria-labelledby={`${id}-t`}>
      <h3 id={`${id}-t`}>{title}</h3>
      <div role="img" aria-label={summary} className="fb-chart-area">{children}</div>
      <details className="fb-chart-table">
        <summary>Ver como tabela</summary>
        <div className="tablewrap">{table}</div>
      </details>
    </figure>
  );
}

/** Gráficos da visão geral (recharts). Uma matiz só (--viz-1): a categoria é dada pelo rótulo, não pela cor. */
export default function Charts({ sectorStats, typeStats }: Props) {
  const sectors = sectorStats.map((s) => ({ label: SECTOR_LABEL[s.sector], count: s.count, avg: s.averageRating }));
  const types = typeStats.map((t) => ({ label: TYPE_LABEL[t.type], count: t.count }));
  const sectorSummary = `Gráfico de barras: feedbacks por setor. ${sectors.map((s) => `${s.label}: ${s.count}`).join("; ")}.`;
  const typeSummary = `Gráfico de barras: feedbacks por tipo. ${types.map((t) => `${t.label}: ${t.count}`).join("; ")}.`;

  return (
    <div className="fb-charts">
      <ChartCard
        id="fb-ch-sector"
        title="Feedbacks por setor"
        summary={sectorSummary}
        table={
          <table>
            <caption className="visually-hidden">Feedbacks por setor</caption>
            <thead><tr><th scope="col">Setor</th><th scope="col">Feedbacks</th><th scope="col">Nota média</th></tr></thead>
            <tbody>{sectors.map((s) => <tr key={s.label}><th scope="row">{s.label}</th><td>{s.count}</td><td>{s.count ? oneDecimal(s.avg) : "–"}</td></tr>)}</tbody>
          </table>
        }
      >
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={sectors} margin={{ top: 22, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tick={AXIS} axisLine={{ stroke: "var(--border-strong)" }} tickLine={false} />
            <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: "var(--surface-3)" }} content={<Tip unit="feedback" />} />
            <Bar dataKey="count" fill="var(--viz-1)" radius={[6, 6, 0, 0]} maxBarSize={56} isAnimationActive={false}>
              <LabelList dataKey="count" position="top" fill="var(--text)" fontSize={13} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        id="fb-ch-type"
        title="Feedbacks por tipo"
        summary={typeSummary}
        table={
          <table>
            <caption className="visually-hidden">Feedbacks por tipo</caption>
            <thead><tr><th scope="col">Tipo</th><th scope="col">Feedbacks</th></tr></thead>
            <tbody>{types.map((t) => <tr key={t.label}><th scope="row">{t.label}</th><td>{t.count}</td></tr>)}</tbody>
          </table>
        }
      >
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={types} layout="vertical" margin={{ top: 4, right: 36, bottom: 0, left: 8 }}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="label" tick={AXIS} axisLine={{ stroke: "var(--border-strong)" }} tickLine={false} width={72} />
            <Tooltip cursor={{ fill: "var(--surface-3)" }} content={<Tip unit="feedback" />} />
            <Bar dataKey="count" fill="var(--viz-1)" radius={[0, 6, 6, 0]} maxBarSize={44} isAnimationActive={false}>
              <LabelList dataKey="count" position="right" fill="var(--text)" fontSize={13} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
