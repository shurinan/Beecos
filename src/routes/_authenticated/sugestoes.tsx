import { AdminFrame } from "@/components/AdminMenu";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Gift } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { timeAgo } from "@/lib/data";
import { confirmAction } from "@/lib/confirm";
import { useAuth } from "@/lib/auth";
import {
  SUGGESTION_MAX,
  SUGGESTION_TOPICS,
  sendSuggestion,
  suggestionErrorMessage,
  suggestionValid,
  type SuggestionTopic,
} from "@/lib/suggestions";

export const Route = createFileRoute("/_authenticated/sugestoes")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Sugestões — Beecos" }, { name: "robots", content: "noindex" }] }),
  component: SuggestionsPage,
});

type Row = {
  id: string;
  user_id: string;
  body: string;
  status: "new" | "read" | "done";
  created_at: string;
  rewarded_at: string | null;
  moderation_reply: string | null;
  moderation_replied_at: string | null;
  profiles: { full_name: string; slug: string | null } | null;
};

const STATUS = { new: "Nova", read: "Lida", done: "Feita" } as const;

function SuggestionsPage() {
  return (
    <AdminFrame>
      <Suggestions />
    </AdminFrame>
  );
}

function Suggestions() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const [text, setText] = useState("");
  const [topic, setTopic] = useState<SuggestionTopic>("Ideia nova");
  const [busy, setBusy] = useState(false);
  const [replies, setReplies] = useState<Record<string, string>>({});

  const { data: isMod, isLoading: checking } = useQuery({
    queryKey: ["is-moderator"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_moderator");
      if (error) throw error;
      return !!data;
    },
  });

  // A RLS garante o isolamento: usuário comum recebe só as próprias;
  // moderação recebe todas.
  const { data, isLoading } = useQuery({
    queryKey: ["suggestions", userId, isMod],
    enabled: !!userId && isMod !== undefined,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("suggestions")
        .select(
          "id, user_id, body, status, created_at, rewarded_at, moderation_reply, moderation_replied_at, profiles(full_name, slug)",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  async function submit() {
    if (!userId || !suggestionValid(text)) return;
    setBusy(true);
    try {
      await sendSuggestion(userId, text, topic);
      toast.success("Sugestão enviada. Obrigado por ajudar o Beecos!");
      setText("");
      setTopic("Ideia nova");
      await qc.invalidateQueries({ queryKey: ["suggestions"] });
    } catch (e) {
      toast.error(suggestionErrorMessage(e) ?? "Não foi possível enviar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function mark(id: string, status: Row["status"]) {
    const { error } = await supabase.from("suggestions").update({ status }).eq("id", id);
    if (error) toast.error("Não foi possível salvar.");
    else await qc.invalidateQueries({ queryKey: ["suggestions"] });
  }

  async function reply(s: Row) {
    const body = (replies[s.id] ?? s.moderation_reply ?? "").trim();
    if (!body) return;
    const { error } = await supabase
      .from("suggestions")
      .update({
        moderation_reply: body,
        moderation_replied_at: new Date().toISOString(),
        status: s.status === "new" ? "read" : s.status,
      })
      .eq("id", s.id);
    if (error) toast.error("Não foi possível responder.");
    else {
      toast.success("Resposta enviada para quem sugeriu.");
      await qc.invalidateQueries({ queryKey: ["suggestions"] });
    }
  }

  async function reward(s: Row) {
    const who = s.profiles?.full_name?.split(" ")[0] || "esta pessoa";
    const ok = await confirmAction({
      title: `Tem certeza que deseja dar 15 dias de Premium para ${who}?`,
      description:
        "É o agradecimento pela sugestão. Sem cobrança; se já for Premium, os dias são somados. A pessoa recebe um aviso de agradecimento.",
      confirmLabel: "Dar 15 dias",
      danger: false,
    });
    if (!ok) return;
    const { error } = await supabase.rpc("reward_suggestion", { _suggestion: s.id });
    if (error) {
      toast.error(
        error.message.includes("JA_PREMIADA")
          ? "Esta sugestão já ganhou o agradecimento."
          : "Não foi possível dar o Premium. Tente de novo.",
      );
      return;
    }
    toast.success(`Pronto: ${who} ganhou 15 dias de Premium.`);
    await qc.invalidateQueries({ queryKey: ["suggestions"] });
  }

  if (checking) return <p className="text-muted-foreground">Carregando…</p>;

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl">{isMod ? "Sugestões" : "Minhas sugestões"}</h1>
        <p className="text-sm text-muted-foreground">
          {isMod
            ? "Todas as sugestões enviadas. Você pode responder, marcar como lida/feita e agradecer."
            : "Envie uma ideia e acompanhe aqui só as suas sugestões e a resposta da equipe."}
        </p>
        {isMod && (
          <p>
            <Link to="/moderacao" className="text-sm font-bold underline">
              Ir para as denúncias
            </Link>
          </p>
        )}
      </div>

      <section className="block-card space-y-3 p-4" aria-label="Enviar sugestão">
        <h2 className="font-display text-lg">💡 O que deixaria o Beecos melhor?</h2>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Assunto">
          {SUGGESTION_TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={topic === t}
              onClick={() => setTopic(t)}
              className={`rounded-full border-2 border-foreground px-3 py-1 text-sm font-bold ${topic === t ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={SUGGESTION_MAX}
          rows={4}
          placeholder="Escreva aqui…"
          aria-label="Sua sugestão"
        />
        <Button
          type="button"
          className="w-full"
          disabled={busy || !suggestionValid(text)}
          onClick={() => void submit()}
        >
          Enviar sugestão
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Só a equipe vê todas. Você acompanha apenas as suas.
        </p>
      </section>

      {isLoading && <p className="text-muted-foreground">Carregando…</p>}
      {data?.length === 0 && (
        <p className="text-muted-foreground">
          {isMod ? "Nenhuma ideia por enquanto." : "Você ainda não enviou nenhuma sugestão."}
        </p>
      )}
      <ul className="space-y-3">
        {data?.map((s) => (
          <li key={s.id} className="block-card space-y-2 p-4">
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                {isMod
                  ? `${s.profiles?.slug ? `@${s.profiles.slug}` : (s.profiles?.full_name ?? "—")} · `
                  : ""}
                {timeAgo(s.created_at)}
              </span>
              <span className="font-bold">{STATUS[s.status]}</span>
            </div>
            <p className="selectable whitespace-pre-wrap">{s.body}</p>

            {s.moderation_reply && (
              <div className="rounded-lg bg-foreground/[0.06] p-3 text-sm">
                <p className="font-bold">Resposta da equipe</p>
                <p className="selectable whitespace-pre-wrap">{s.moderation_reply}</p>
                {s.moderation_replied_at && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {timeAgo(s.moderation_replied_at)}
                  </p>
                )}
              </div>
            )}

            {isMod && (
              <>
                <Textarea
                  value={replies[s.id] ?? s.moderation_reply ?? ""}
                  onChange={(e) => setReplies((r) => ({ ...r, [s.id]: e.target.value }))}
                  maxLength={1000}
                  rows={3}
                  placeholder="Responder para quem sugeriu…"
                  aria-label="Resposta da moderação"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={!(replies[s.id] ?? s.moderation_reply ?? "").trim()}
                    onClick={() => void reply(s)}
                  >
                    {s.moderation_reply ? "Atualizar resposta" : "Responder"}
                  </Button>
                  {s.rewarded_at ? (
                    <span className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-foreground bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
                      <Gift className="h-3.5 w-3.5" aria-hidden="true" /> Ganhou 15 dias de Premium
                    </span>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => void reward(s)}>
                      <Gift /> Dar 15 dias de Premium
                    </Button>
                  )}
                  {s.status !== "read" && (
                    <Button size="sm" variant="outline" onClick={() => void mark(s.id, "read")}>
                      Marcar como lida
                    </Button>
                  )}
                  {s.status !== "done" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const ok = await confirmAction({
                          title: "Tem certeza que deseja marcar esta ideia como feita?",
                          description:
                            "Quem sugeriu recebe um aviso: “Sua ideia entrou no Beecos!”",
                          confirmLabel: "Marcar como feita",
                          danger: false,
                        });
                        if (ok) void mark(s.id, "done");
                      }}
                    >
                      Feita
                    </Button>
                  )}
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
