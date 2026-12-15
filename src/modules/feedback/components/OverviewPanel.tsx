"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client-api";
import { Alert, Icon, Skeleton } from "@/components/ui";
import { SECTOR_LABEL, SECTORS } from "@/lib/users";
import { Avatar } from "./Avatar";
import { oneDecimal, type DashboardStats, type TopPerson } from "../lib/client";

// recharts só no navegador e só quando a aba é aberta (é um pacote grande).
const Charts = dynamic(() => import("./Charts"), {
  ssr: false,
  loading: () => (
    <div className="fb-charts" aria-busy="true" aria-label="Carregando gráficos">
      <Skeleton h={300} r={20} />
      <Skeleton h={300} r={20} />
    </div>
  ),
});

function TopList({ id, title, people, empty }: { id: string; title: string; people: TopPerson[]; empty: string }) {
  return (
    <section className="card fb-top" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {people.length === 0 ? (
        <p className="muted small">{empty}</p>
      ) : (
        <ol className="plain">
          {people.map((p, i) => (
            <li key={p.id} className="fb-top-row">
              <span className="fb-rank" aria-label={`${i + 1}º lugar`}>{i + 1}º</span>
              <Avatar name={p.name} url={p.avatarUrl} size={40} />
              <span className="grow">
                <span className="fb-top-name user-text">{p.name}</span>
                <span className="muted small">{SECTOR_LABEL[p.sector]} · {p.count} {p.count === 1 ? "avaliação" : "avaliações"} · resolução {p.resolutionRate}%</span>
              </span>
              <span className="fb-score" title="Nota média">
                <Icon name="star" size={16} filled /> {oneDecimal(p.averageRating)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Visão geral: indicadores, melhores avaliados e gráficos por setor e por tipo. */
export function OverviewPanel() {
  const [sector, setSector] = useState<string>("TODOS");
  const [data, setData] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (s: string) => {
    setError(null);
    try {
      setData(await api<DashboardStats>(`/api/feedback/stats?sector=${encodeURIComponent(s)}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load(sector);
  }, [sector, load]);

  const t = (type: string) => data?.typeStats.find((x) => x.type === type)?.count ?? 0;

  return (
    <div className="stack">
      <div className="row between">
        <h2 className="fb-h2">Indicadores</h2>
        <label className="field fb-inline-field">
          <span>Setor</span>
          <select value={sector} onChange={(e) => { setData(null); setSector(e.target.value); }}>
            <option value="TODOS">Todos</option>
            {SECTORS.map((s) => <option key={s} value={s}>{SECTOR_LABEL[s]}</option>)}
          </select>
        </label>
      </div>

      {error && (
        <Alert tone="bad" role="alert">
          {error} <button type="button" className="btn sm" onClick={() => void load(sector)}>Tentar de novo</button>
        </Alert>
      )}

      {!data && !error && (
        <div className="stack" aria-busy="true" aria-label="Carregando indicadores">
          <Skeleton h={96} r={14} />
          <Skeleton h={220} r={20} />
        </div>
      )}

      {data && (
        <>
          <ul className="kpis">
            <li className="kpi"><span className="l">Feedbacks</span><span className="n">{data.summary.total}</span><span className="s">{sector === "TODOS" ? "em todos os setores" : `no setor ${SECTOR_LABEL[sector as keyof typeof SECTOR_LABEL]}`}</span></li>
            <li className="kpi"><span className="l">Nota média</span><span className="n">{data.summary.total ? oneDecimal(data.summary.average) : "–"}</span><span className="s">de 1 a 5</span></li>
            <li className="kpi"><span className="l">Positivos</span><span className="n">{t("POSITIVE")}</span><span className="s">{data.summary.positivePct}% do total</span></li>
            <li className="kpi"><span className="l">Negativos</span><span className="n">{t("NEGATIVE")}</span><span className="s">{t("NEUTRAL")} neutros</span></li>
          </ul>

          <div className="grid2">
            <TopList id="fb-top-emp" title="Melhores colaboradores" people={data.topEmployees} empty="Ainda não há avaliações de colaboradores neste filtro." />
            <TopList id="fb-top-sup" title="Melhores supervisores" people={data.topSupervisors} empty="Ainda não há avaliações de supervisores neste filtro." />
          </div>

          {data.summary.total === 0 && sector !== "TODOS" ? (
            <Alert tone="info" role="status">Nenhum feedback neste setor ainda.</Alert>
          ) : (
            <Charts sectorStats={data.sectorStats} typeStats={data.typeStats} />
          )}
        </>
      )}
    </div>
  );
}
