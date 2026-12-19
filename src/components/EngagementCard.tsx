import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BadgeCheck, CheckCircle2, Clock, Handshake, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ConfirmButton";
import { usePostStats } from "@/lib/services-hooks";
import { StarInput, Stars } from "@/components/profile-bits";
import { Textarea } from "@/components/ui/textarea";
import { BLOCKED_TEXT_MESSAGE, isBlockedTextError } from "@/lib/chat";
import {
  STATUS_LABEL,
  availableActions,
  chooseLabel,
  isFilled,
  serviceErrorMessage,
  vacanciesLabel,
  type Engagement,
} from "@/lib/services";

export type EngagementPost = { id: string; kind: string; title: string; user_id: string | null };

/** Quem contrata nesta conversa: em vaga ("job") quem publicou; em oferta ("available") o interessado. */
export function clientOf(post: EngagementPost, participants: [string, string]): string | null {
  if (post.kind === "job") return post.user_id;
  return participants[0] === post.user_id ? participants[1] : participants[0];
}

/** Hook com as ações do serviço (escolher, aceitar, concluir, cancelar) e a atualização das telas. */
export function useEngagementActions(userId: string) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function run(fn: () => PromiseLike<{ error: { message?: string } | null }>, ok: string) {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) {
      toast.error(serviceErrorMessage(error));
      qc.invalidateQueries({ queryKey: ["engagement"] });
      return false;
    }
    toast.success(ok);
    qc.invalidateQueries({ queryKey: ["engagement"] });
    qc.invalidateQueries({ queryKey: ["engagements"] });
    qc.invalidateQueries({ queryKey: ["post-stats"] });
    qc.invalidateQueries({ queryKey: ["unread", userId] });
    return true;
  }

  return {
    busy,
    choose: (conversation: string, ok: string, post?: string) =>
      run(
        () =>
          supabase.rpc("choose_provider", {
            _conversation: conversation,
            ...(post ? { _post: post } : {}),
          }),
        ok,
      ),
    respond: (id: string, accept: boolean) =>
      run(
        () => supabase.rpc("respond_engagement", { _id: id, _accept: accept }),
        accept ? "Serviço aceito" : "Serviço recusado",
      ),
    complete: (id: string) =>
      run(() => supabase.rpc("complete_engagement", { _id: id }), "Serviço concluído"),
    cancel: (id: string) =>
      run(() => supabase.rpc("cancel_engagement", { _id: id }), "Serviço cancelado"),
    closeNegotiation: (conversation: string, post: string, release = false) =>
      run(
        () =>
          supabase.rpc("close_negotiation", {
            _conversation: conversation,
            _post: post,
            _release: release,
          }),
        release
          ? "Negociação encerrada. O lugar ficou livre para outra pessoa."
          : "Negociação encerrada",
      ),
    reopenNegotiation: (conversation: string, post: string) =>
      run(
        () => supabase.rpc("reopen_negotiation", { _conversation: conversation, _post: post }),
        "Negociação reaberta",
      ),
  };
}

export function useEngagement(conversationId: string) {
  return useQuery({
    queryKey: ["engagement", conversationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("engagements")
        .select("id, post_id, conversation_id, client_id, provider_id, status, cancelled_by")
        .eq("conversation_id", conversationId)
        // uma conversa pode ter vários serviços ao longo do tempo: vale o mais recente
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as Engagement | null;
    },
  });
}

/**
 * Avaliação dentro do chat, ao concluir: mesma regra do perfil (nota 1–5 e
 * comentário opcional, uma avaliação por pessoa), sem sair da conversa.
 * Sem lembrete automático: quem conclui avalia aqui na hora, se quiser.
 */
function ChatReview({ userId, otherId, name }: { userId: string; otherId: string; name: string }) {
  const qc = useQueryClient();
  const { data: mine, isLoading } = useQuery({
    queryKey: ["my-review", userId, otherId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("id, rating, comment")
        .eq("reviewer_id", userId)
        .eq("reviewee_id", otherId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) return null;
  if (mine && !editing) {
    return (
      <div className="space-y-1 border-t border-dashed border-foreground/30 pt-2">
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">Sua avaliação de {name}:</span>
          <Stars value={mine.rating} size={14} />
        </p>
        {mine.comment && <p className="whitespace-pre-wrap text-sm">{mine.comment}</p>}
        <button
          type="button"
          className="text-sm font-bold underline"
          onClick={() => {
            setRating(mine.rating);
            setComment(mine.comment ?? "");
            setEditing(true);
          }}
        >
          Editar avaliação
        </button>
      </div>
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      setError("Escolha uma nota de 1 a 5.");
      return;
    }
    setError(null);
    setBusy(true);
    const text = comment.trim();
    const { error: err } = mine
      ? await supabase.from("reviews").update({ rating, comment: text }).eq("id", mine.id)
      : await supabase
          .from("reviews")
          .insert({ reviewer_id: userId, reviewee_id: otherId, rating, comment: text });
    setBusy(false);
    if (err) {
      toast.error(
        isBlockedTextError(err) ? BLOCKED_TEXT_MESSAGE : "Não foi possível salvar a avaliação.",
      );
      return;
    }
    toast.success("Avaliação salva");
    setEditing(false);
    qc.invalidateQueries({ queryKey: ["my-review", userId, otherId] });
    qc.invalidateQueries({ queryKey: ["profile", otherId] });
  }

  return (
    <form onSubmit={save} className="space-y-2 border-t border-dashed border-foreground/30 pt-2">
      <p className="text-sm font-semibold">Como foi o serviço com {name}?</p>
      <StarInput value={rating} onChange={setRating} />
      <Textarea
        aria-label="Comentário da avaliação (opcional)"
        placeholder="Como foi o serviço? (opcional)"
        maxLength={500}
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      {error && (
        <p role="alert" className="text-xs font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={busy}>
          Salvar avaliação
        </Button>
        {mine && (
          <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}

/** Cartão do serviço no topo da conversa. */
export function EngagementCard({
  conversationId,
  userId,
  otherId,
  otherSlug: _otherSlug,
  otherName,
  post,
  participants,
  providerReplied,
}: {
  conversationId: string;
  userId: string;
  otherId: string;
  otherSlug?: string | null | undefined;
  otherName: string;
  post: EngagementPost;
  participants: [string, string];
  providerReplied: boolean;
}) {
  const { data: engagement } = useEngagement(conversationId);
  const slots = usePostStats([post.id])[post.id];
  const act = useEngagementActions(userId);

  const clientId = clientOf(post, participants);
  const iAmClient = userId === clientId;
  const name = otherName || "a pessoa";
  // numa vaga já cheia não dá para escolher outro (a escolha já feita do próprio serviço não conta)
  const vacanciesLeft =
    post.kind !== "job" || !isFilled(slots) || engagement?.status === "cancelled";
  const a = availableActions(engagement ?? null, userId, {
    iAmClient,
    providerReplied,
    hasPost: true,
    vacanciesLeft,
  });
  const status = engagement && engagement.status !== "cancelled" ? engagement.status : null;

  // sem serviço e sem nada a fazer: não ocupa espaço
  if (!engagement && !iAmClient) return null;

  return (
    <section className="block-card mb-3 space-y-2 p-3" aria-label="Serviço">
      <div className="flex items-center gap-2 text-sm font-bold">
        {status === "completed" ? (
          <BadgeCheck className="h-4 w-4" />
        ) : status === "accepted" ? (
          <Handshake className="h-4 w-4" />
        ) : status === "proposed" ? (
          <Clock className="h-4 w-4" />
        ) : engagement ? (
          <XCircle className="h-4 w-4" />
        ) : (
          <Handshake className="h-4 w-4" />
        )}
        <span className="min-w-0 flex-1 truncate">{post.title}</span>
        {engagement && (
          <span className="shrink-0 rounded bg-secondary px-2 py-0.5 text-xs uppercase text-secondary-foreground">
            {STATUS_LABEL[engagement.status]}
          </span>
        )}
      </div>

      {!engagement || engagement.status === "cancelled" ? (
        iAmClient ? (
          a.choose ? (
            <div className="flex flex-wrap items-center gap-2">
              <ConfirmButton
                variant="default"
                loading={act.busy}
                title={`Tem certeza que deseja ${post.kind === "available" ? "contratar" : "escolher"} ${name}?`}
                danger={false}
                description={`${name} vai receber o aviso e precisa aceitar. Você poderá cancelar a escolha enquanto o serviço não for concluído.`}
                confirmLabel={post.kind === "available" ? "Contratar" : "Escolher"}
                onConfirm={() => act.choose(conversationId, `${name} foi a pessoa escolhida`)}
              >
                <CheckCircle2 /> {chooseLabel(post.kind)}
              </ConfirmButton>
              {post.kind === "job" && (
                <span className="text-xs text-muted-foreground">{vacanciesLabel(slots)}</span>
              )}
            </div>
          ) : !providerReplied ? (
            <p className="text-sm text-muted-foreground">
              Quando {name} responder, você poderá{" "}
              {post.kind === "available" ? "contratar" : "escolher"} aqui.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {vacanciesLabel(slots) ?? "Não é possível escolher agora."}
            </p>
          )
        ) : null
      ) : (
        <>
          {engagement.status === "proposed" && (
            <p className="text-sm">
              {a.accept
                ? "Você foi a pessoa escolhida para este serviço. Aceita?"
                : `Aguardando ${name} aceitar o serviço.`}
            </p>
          )}
          {engagement.status === "accepted" && (
            <p className="text-sm">
              Combinado! Quando o serviço terminar, qualquer um dos dois marca como concluído.
            </p>
          )}
          {engagement.status === "completed" && (
            <p className="text-sm">Serviço concluído. Agora vocês podem se avaliar.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {a.accept && (
              <Button size="sm" loading={act.busy} onClick={() => act.respond(engagement.id, true)}>
                <CheckCircle2 /> Aceitar
              </Button>
            )}
            {a.decline && (
              <ConfirmButton
                loading={act.busy}
                title="Tem certeza que deseja recusar este serviço?"
                description="A vaga volta a ficar disponível para outra pessoa."
                confirmLabel="Recusar"
                onConfirm={() => act.respond(engagement.id, false)}
              >
                Recusar
              </ConfirmButton>
            )}
            {a.complete && (
              <ConfirmButton
                variant="default"
                loading={act.busy}
                title="Tem certeza que deseja marcar o serviço como concluído?"
                danger={false}
                description="Isso libera a avaliação entre vocês dois e não pode ser desfeito."
                confirmLabel="Concluir"
                onConfirm={() => act.complete(engagement.id)}
              >
                <BadgeCheck /> Marcar como concluído
              </ConfirmButton>
            )}
            {a.cancel && (
              <ConfirmButton
                loading={act.busy}
                title="Tem certeza que deseja cancelar este serviço?"
                description={
                  engagement.status === "proposed" && iAmClient
                    ? "A escolha é desfeita e a vaga volta a ficar disponível."
                    : "O serviço é cancelado para os dois."
                }
                confirmLabel="Cancelar serviço"
                onConfirm={() => act.cancel(engagement.id)}
              >
                {engagement.status === "proposed" && iAmClient ? "Desfazer escolha" : "Cancelar"}
              </ConfirmButton>
            )}
          </div>
          {a.review && <ChatReview userId={userId} otherId={otherId} name={name} />}
        </>
      )}
    </section>
  );
}
