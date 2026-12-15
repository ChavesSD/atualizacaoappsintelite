"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client-api";
import { Alert, Skeleton } from "@/components/ui";
import { Tabs, type TabDef } from "./Tabs";
import { OverviewPanel } from "./OverviewPanel";
import { SendPanel } from "./SendPanel";
import { MyFeedbackPanel } from "./MyFeedbackPanel";
import { TeamPanel } from "./TeamPanel";
import type { MemberDto, Me } from "../lib/client";

type TabId = "geral" | "enviar" | "meus" | "equipe";
const TABS: TabDef<TabId>[] = [
  { id: "geral", label: "Visão geral", icon: "chart" },
  { id: "enviar", label: "Enviar feedback", icon: "send" },
  { id: "meus", label: "Meus feedbacks", icon: "message" },
  { id: "equipe", label: "Equipe", icon: "users" },
];
const isTab = (v: string): v is TabId => TABS.some((t) => t.id === v);

/** Módulo Feedback: abas (visão geral, envio, meus feedbacks, equipe). A lista de pessoas é carregada uma vez e compartilhada. */
export function FeedbackApp({ me }: { me: Me }) {
  const [tab, setTab] = useState<TabId>("geral");
  const [members, setMembers] = useState<MemberDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    try {
      setMembers(await api<MemberDto[]>("/api/feedback/members"));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
    const h = window.location.hash.slice(1);
    if (isTab(h)) setTab(h);
  }, [loadMembers]);

  const change = (id: TabId) => {
    setTab(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  return (
    <div className="fb">
      <header className="fb-head">
        <h1>Feedback</h1>
        <p className="lead">Avaliações entre colegas, com envio anônimo opcional, e os indicadores de desempenho por setor.</p>
      </header>

      <Tabs tabs={TABS} active={tab} onChange={change} label="Seções do Feedback">
        {tab === "geral" && <OverviewPanel />}
        {tab !== "geral" && error && !members && (
          <Alert tone="bad" role="alert">
            {error} <button type="button" className="btn sm" onClick={() => void loadMembers()}>Tentar de novo</button>
          </Alert>
        )}
        {tab !== "geral" && !error && !members && (
          <div className="stack" aria-busy="true" aria-label="Carregando">
            <Skeleton h={48} /> <Skeleton h={120} />
          </div>
        )}
        {members && tab === "enviar" && <SendPanel me={me} members={members} />}
        {members && tab === "meus" && <MyFeedbackPanel me={me} members={members} />}
        {members && tab === "equipe" && <TeamPanel me={me} members={members} reload={loadMembers} />}
      </Tabs>
    </div>
  );
}
