import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, FileText, Paperclip, Send, StickyNote, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ConversationMenu } from "@/components/ConversationMenu";
import { reminderDue, useConvPrefs } from "@/lib/conversation-prefs";
import { MessageStatus } from "@/components/MessageStatus";
import { Avatar } from "@/components/profile-bits";
import { UserSeal } from "@/components/Seal";
import { EngagementCard, clientOf } from "@/components/EngagementCard";
import { isUuid } from "@/lib/data";
import { profileParam } from "@/lib/urls";
import { clearConversationNotifications, useChatChannel } from "@/lib/chat-hooks";
import {
  BLOCKED_TEXT_MESSAGE,
  HOLD_MESSAGE,
  LINK_MESSAGE,
  isHoldError,
  hasLink,
  isLinkError,
  MAX_MESSAGE_LENGTH,
  ATTACHMENT_HOURS,
  attachmentExpired,
  attachmentPath,
  cleanFileName,
  formatFileSize,
  formatLastSeen,
  incomingAnnouncement,
  isBlockedTextError,
  isImageType,
  isNetworkError,
  loadChatDraft,
  receiptState,
  saveChatDraft,
  replySpeedLabel,
  validateAttachment,
} from "@/lib/chat";
import { optimizeImage } from "@/lib/image-optimize";
import { PushInvite } from "@/components/PushToggle";

export const Route = createFileRoute("/_authenticated/conversas/$slug")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Chat — Beecos" },
      { name: "description", content: "Negocie direto com a outra pessoa." },
      { property: "og:title", content: "Chat — Beecos" },
      { property: "og:description", content: "Negocie direto com a outra pessoa." },
    ],
  }),
  component: ChatRoute,
});

type Msg = {
  id: string;
  sender_id: string;
  content: string;
  kind: string;
  created_at: string;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_type: string | null;
  attachment_size: number | null;
  attachment_expired_at?: string | null;
};
/** Quantas mensagens o chat busca de cada vez. */
const MSG_PAGE = 100;
const MSG_COLUMNS =
  "id, sender_id, content, kind, created_at, attachment_path, attachment_name, attachment_type, attachment_size, attachment_expired_at";

function Attachment({ msg }: { msg: Msg }) {
  const path = msg.attachment_path;
  const expired = attachmentExpired(msg);
  const { data: url, isError } = useQuery({
    queryKey: ["signed", path],
    enabled: !!path && !expired,
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from("chat-files")
        .createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (!path) return null;
  const name = msg.attachment_name ?? "arquivo";
  if (expired) {
    return (
      <p className="mb-1 flex items-center gap-2 rounded-lg border-2 border-dashed border-current/40 p-2 text-xs opacity-80">
        <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
        {isImageType(msg.attachment_type) ? "Foto" : "Arquivo"} expirado. Os arquivos do chat ficam{" "}
        {ATTACHMENT_HOURS} horas.
      </p>
    );
  }
  if (isImageType(msg.attachment_type)) {
    return url ? (
      <a href={url} target="_blank" rel="noopener noreferrer" className="mb-1 block">
        <img
          src={url}
          alt={`Imagem enviada no chat: ${name}`}
          loading="lazy"
          className="max-h-60 w-full rounded-lg border-2 border-foreground object-cover"
        />
      </a>
    ) : (
      <div
        className="mb-1 h-32 w-48 animate-pulse rounded-lg border-2 border-foreground/40 bg-muted"
        aria-label="Carregando imagem"
      />
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-disabled={!url}
      className="mb-1 flex items-center gap-2 rounded-lg border-2 border-foreground bg-background p-2"
    >
      <FileText className="h-6 w-6 shrink-0" />
      <span className="min-w-0">
        <span className="block truncate font-semibold">{name}</span>
        <span className="block text-xs opacity-70">
          PDF · {formatFileSize(msg.attachment_size ?? 0)}
          {isError ? " · não foi possível abrir" : ""}
        </span>
      </span>
    </a>
  );
}

/**
 * O endereço é o nome da outra pessoa (/conversas/bruno-espindola): cada par tem uma só conversa.
 * Aqui o nome vira o id da conversa; com o id da pessoa (sem nome ainda) também abre.
 */
function ChatRoute() {
  const { slug } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["conv-ref", slug, userId],
    queryFn: async () => {
      const q = supabase.from("profiles").select("id, slug");
      const person = await (isUuid(slug) ? q.eq("id", slug) : q.eq("slug", slug)).maybeSingle();
      if (person.error) throw person.error;
      if (!person.data) return null;
      const other = person.data.id;
      const conv = await supabase
        .from("conversations")
        .select("id")
        .or(
          `and(user_a.eq.${userId},user_b.eq.${other}),and(user_a.eq.${other},user_b.eq.${userId})`,
        )
        .maybeSingle();
      if (conv.error) throw conv.error;
      return conv.data ? { id: conv.data.id, slug: person.data.slug } : null;
    },
  });
  const pretty = data?.slug && isUuid(slug) ? data.slug : null;
  useEffect(() => {
    if (pretty) navigate({ to: "/conversas/$slug", params: { slug: pretty }, replace: true });
  }, [pretty, navigate]);

  if (isError) {
    return (
      <div className="block-card space-y-3 p-5 text-center">
        <p className="font-semibold">Não foi possível abrir a conversa.</p>
        <Button onClick={() => refetch()}>Tentar de novo</Button>
      </div>
    );
  }
  if (isLoading) return <p className="text-center text-muted-foreground">Carregando…</p>;
  if (!data) {
    return (
      <div className="block-card space-y-3 p-5 text-center">
        <p className="font-semibold">Conversa não encontrada.</p>
        <Link to="/conversas" className="text-sm font-semibold underline">
          Voltar para as conversas
        </Link>
      </div>
    );
  }
  return <Chat key={data.id} id={data.id} />;
}

function Chat({ id }: { id: string }) {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  // convite de avisos depois da 1ª mensagem enviada nesta conversa
  const [showPushInvite, setShowPushInvite] = useState(false);
  const composer = useRef<HTMLTextAreaElement>(null);
  const draftLoaded = useRef(false);
  // rascunho por conversa: volta ao reabrir, some ao enviar
  useEffect(() => {
    if (draftLoaded.current) return;
    draftLoaded.current = true;
    const saved = loadChatDraft(userId, id);
    if (saved) setText((t) => t || saved);
  }, [userId, id]);
  useEffect(() => {
    if (draftLoaded.current) saveChatDraft(userId, id, text);
  }, [userId, id, text]);
  // caixa que cresce com a mensagem (até ~5 linhas, depois rola)
  useLayoutEffect(() => {
    const el = composer.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [text]);
  const [sending, setSending] = useState(false);
  // mensagens de texto ainda não salvas (sem conexão): mostram um relógio e são reenviadas sozinhas
  const [pending, setPendingState] = useState<
    { id: string; content: string; created_at: string }[]
  >([]);
  const pendingRef = useRef(pending);
  const flushing = useRef(false);
  function setPending(next: typeof pending) {
    pendingRef.current = next;
    setPendingState(next);
  }
  const [showJump, setShowJump] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const atChatBottom = () => {
    const el = scroller.current;
    return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 220;
  };
  const [firstNewId, setFirstNewId] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const seen = useRef<Set<string> | null>(null); // mensagens que já estavam na tela: não animam
  const lastCount = useRef(0);
  // Mensagens antigas chegam aos poucos (MSG_PAGE por vez), ao rolar até o topo.
  const [older, setOlder] = useState<{ id: string; more: boolean }>({ id: "", more: false });
  const hasOlder = older.id === id && older.more;
  const setHasOlder = (more: boolean) => setOlder({ id, more });
  const [loadingOlder, setLoadingOlder] = useState(false);
  const keepScroll = useRef<{ height: number; top: number } | null>(null);
  const prepended = useRef(false);
  const openedAt = useRef(Date.now());

  const {
    data: conv,
    isLoading: convLoading,
    isError: convError,
    refetch: refetchConv,
  } = useQuery({
    queryKey: ["conv", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select(
          "user_a, user_b, posts!conversations_post_id_fkey(id, kind, title, price, user_id), a:profiles!conversations_user_a_fkey(full_name, slug, avatar_path), b:profiles!conversations_user_b_fkey(full_name, slug, avatar_path)",
        )
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const {
    data: allMsgs = [],
    isError: msgsError,
    isSuccess: msgsLoaded,
    refetch: refetchMsgs,
  } = useQuery({
    queryKey: ["msgs", id],
    queryFn: async () => {
      // só as últimas MSG_PAGE; as antigas já carregadas continuam na tela
      const { data, error } = await supabase
        .from("messages")
        .select(MSG_COLUMNS)
        .eq("conversation_id", id)
        .order("created_at", { ascending: false })
        .limit(MSG_PAGE);
      if (error) throw error;
      const fresh = ((data ?? []) as Msg[]).reverse();
      const prev = qc.getQueryData<Msg[]>(["msgs", id]) ?? [];
      if (prev.length <= fresh.length) setHasOlder(fresh.length === MSG_PAGE);
      const oldest = fresh[0]?.created_at;
      const older =
        oldest && fresh.length === MSG_PAGE ? prev.filter((m) => m.created_at < oldest) : [];
      return [...older, ...fresh];
    },
  });

  async function loadOlder() {
    const oldest = allMsgs[0]?.created_at;
    if (!hasOlder || loadingOlder || !oldest) return;
    setLoadingOlder(true);
    try {
      const { data, error } = await supabase
        .from("messages")
        .select(MSG_COLUMNS)
        .eq("conversation_id", id)
        .lt("created_at", oldest)
        .order("created_at", { ascending: false })
        .limit(MSG_PAGE);
      if (error) throw error;
      const rows = ((data ?? []) as Msg[]).reverse();
      setHasOlder(rows.length === MSG_PAGE);
      if (rows.length === 0) return;
      const el = scroller.current;
      if (el) keepScroll.current = { height: el.scrollHeight, top: el.scrollTop };
      prepended.current = true;
      for (const m of rows) seen.current?.add(m.id);
      qc.setQueryData<Msg[]>(["msgs", id], (old = []) => {
        const have = new Set(old.map((m) => m.id));
        return [...rows.filter((m) => !have.has(m.id)), ...old];
      });
    } catch {
      toast.error("Não foi possível carregar as mensagens anteriores.");
    } finally {
      setLoadingOlder(false);
    }
  }

  // ao colocar mensagens antigas em cima, a tela fica onde a pessoa estava
  useLayoutEffect(() => {
    const el = scroller.current;
    const k = keepScroll.current;
    if (!el || !k) return;
    keepScroll.current = null;
    el.scrollTop = el.scrollHeight - k.height + k.top;
  }, [allMsgs]);

  // "excluir conversa" esconde o que veio antes da exclusão (só para mim)
  const prefs = useConvPrefs(userId);
  const myPref = prefs.get(id);
  const clearedAt = myPref?.cleared_at ?? null;
  const msgs = useMemo(
    () => (clearedAt ? allMsgs.filter((m) => m.created_at > clearedAt) : allMsgs),
    [allMsgs, clearedAt],
  );

  const other = conv ? (conv.user_a === userId ? conv.b : conv.a) : null;
  const otherId = conv ? (conv.user_a === userId ? conv.user_b : conv.user_a) : null;

  // as minhas escolhas de privacidade, o "visto por último" e a velocidade de resposta do outro
  const { data: mine } = useQuery({
    queryKey: ["presence-self", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("user_presence")
        .select("show_last_seen")
        .eq("user_id", userId)
        .maybeSingle();
      return { share: data?.show_last_seen ?? true };
    },
  });
  const { data: otherSeen } = useQuery({
    queryKey: ["presence", otherId],
    enabled: !!otherId,
    refetchInterval: 5 * 60_000, // acompanha o heartbeat de presença
    queryFn: async () => {
      const { data } = await supabase
        .from("user_presence")
        .select("last_seen_at")
        .eq("user_id", otherId!)
        .maybeSingle();
      return data?.last_seen_at ?? null;
    },
  });
  const { data: otherReadAt } = useQuery({
    queryKey: ["other-read", id],
    refetchInterval: 2 * 60_000, // o React Query já pausa com a aba escondida e atualiza ao voltar
    queryFn: async () => {
      const { data } = await supabase.rpc("conversation_other_read", { _conversation: id });
      return (data as string | null) ?? null;
    },
  });
  const { data: stats } = useQuery({
    queryKey: ["reply-stats", otherId],
    enabled: !!otherId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.rpc("reply_stats", { _user: otherId! });
      const r = data?.[0];
      return r ? { replies: Number(r.replies), median_seconds: Number(r.median_seconds) } : null;
    },
  });
  const { otherOnline, otherTyping, notifyTyping } = useChatChannel(
    id,
    userId,
    otherId,
    mine?.share ?? false,
  );
  const speed = replySpeedLabel(stats);
  const providerId =
    conv?.posts && otherId
      ? clientOf(conv.posts, [conv.user_a, conv.user_b]) === userId
        ? otherId
        : userId
      : null;
  const providerReplied =
    !!providerId && msgs.some((m) => m.sender_id === providerId && m.kind === "user");

  // Marca como lida ao abrir e sempre que chega mensagem com a conversa à vista.
  // Antes de marcar, guarda onde estava a leitura para mostrar "Novas mensagens".
  const readAtLoaded = useRef(false);
  useEffect(() => {
    if (!msgsLoaded) return;
    let cancelled = false;
    (async () => {
      if (!readAtLoaded.current) {
        readAtLoaded.current = true;
        const { data } = await supabase
          .from("conversation_reads")
          .select("last_read_at")
          .eq("conversation_id", id)
          .eq("user_id", userId)
          .maybeSingle();
        const since = data?.last_read_at ?? "";
        const first = msgs.find((m) => m.sender_id !== userId && m.created_at > since);
        if (!cancelled) setFirstNewId(first?.id ?? null);
      }
      if (document.hidden || cancelled) return;
      const last = msgs[msgs.length - 1];
      if (last && last.sender_id !== userId) {
        await supabase.rpc("mark_conversation_read", { _conversation: id });
        void clearConversationNotifications(id);
        qc.invalidateQueries({ queryKey: ["unread", userId] });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [msgsLoaded, msgs, id, userId, qc]);

  useEffect(() => {
    const onVisible = () => {
      if (document.hidden) return;
      void supabase.rpc("mark_conversation_read", { _conversation: id }).then(() => {
        void clearConversationNotifications(id);
        qc.invalidateQueries({ queryKey: ["unread", userId] });
      });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [id, userId, qc]);

  useEffect(() => {
    const ch = supabase
      .channel(`msgs-${id}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${id}`,
        },
        (payload) => {
          const m = payload.new as Msg;
          qc.setQueryData<Msg[]>(["msgs", id], (old = []) =>
            old.some((x) => x.id === m.id) ? old : [...old, m],
          );
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id, qc]);

  // O que já estava na tela quando abriu não anima; só o que chega depois.
  if (msgsLoaded && seen.current === null) seen.current = new Set(msgs.map((m) => m.id));

  // Desce até a última mensagem se eu enviei ou se já estava no fim; senão avisa que tem novidade.
  useEffect(() => {
    const total = msgs.length + pending.length;
    if (prepended.current) {
      // vieram mensagens antigas no topo: não desce para o fim
      prepended.current = false;
      lastCount.current = total;
      return undefined;
    }
    const grew = total > lastCount.current;
    const first = lastCount.current === 0;
    lastCount.current = total;
    if (!grew) return undefined;
    const last = msgs[msgs.length - 1];
    const nearBottom = atChatBottom();
    if (first || pending.length > 0 || last?.sender_id === userId || nearBottom) {
      bottom.current?.scrollIntoView({ behavior: first ? "auto" : "smooth", block: "end" });
      setShowJump(false);
      if (first) {
        // Fotos, anexos e o cartão do serviço terminam de carregar depois e empurram o fim para
        // baixo: confirma a posição mais algumas vezes, parando se a pessoa rolar sozinha.
        const startY = scroller.current?.scrollTop ?? 0;
        const timers = [60, 250, 600, 1200].map((ms) =>
          setTimeout(() => {
            const y = scroller.current?.scrollTop ?? 0;
            if (Math.abs(y - startY) > 400 && y < startY) return;
            bottom.current?.scrollIntoView({ behavior: "auto", block: "end" });
          }, ms),
        );
        return () => timers.forEach(clearTimeout);
      }
    } else {
      setShowJump(true);
    }
    return undefined;
  }, [msgs, pending.length, userId]);

  function onChatScroll() {
    if (atChatBottom()) setShowJump(false);
    // só depois que a conversa já abriu no fim (o próprio posicionamento inicial também rola a tela)
    if (Date.now() - openedAt.current > 1500 && (scroller.current?.scrollTop ?? 1) < 80)
      void loadOlder();
  }

  function pickFile(f: File | undefined) {
    if (!f) return;
    const problem = validateAttachment(f);
    if (problem) return void toast.error(problem);
    setFile(f);
  }

  /** Tenta salvar uma mensagem de texto; "wait" = sem conexão, tenta de novo depois. */
  async function deliver(p: { id: string; content: string }): Promise<"ok" | "wait" | "fail"> {
    const { data, error } = await supabase
      .from("messages")
      .insert({ id: p.id, conversation_id: id, sender_id: userId, content: p.content })
      .select(MSG_COLUMNS)
      .single();
    if (!error) {
      qc.setQueryData<Msg[]>(["msgs", id], (old = []) =>
        old.some((x) => x.id === data.id) ? old : [...old, data as Msg],
      );
      return "ok";
    }
    if (error.code === "23505") {
      // a primeira tentativa chegou, só a resposta se perdeu
      void refetchMsgs();
      return "ok";
    }
    if (isNetworkError(error)) return "wait";
    toast.error(
      isHoldError(error)
        ? HOLD_MESSAGE
        : isLinkError(error)
          ? LINK_MESSAGE
          : isBlockedTextError(error)
            ? BLOCKED_TEXT_MESSAGE
            : "Mensagem não enviada.",
    );
    return "fail";
  }

  async function flush() {
    if (flushing.current) return;
    flushing.current = true;
    try {
      for (const p of [...pendingRef.current]) {
        const r = await deliver(p);
        if (r === "wait") break;
        setPending(pendingRef.current.filter((x) => x.id !== p.id));
        if (r === "fail") setText((t) => t || p.content); // o texto volta ao campo para corrigir
      }
    } finally {
      flushing.current = false;
    }
  }

  useEffect(() => {
    if (pending.length === 0) return undefined;
    const retry = () => void flush();
    const timer = window.setInterval(retry, 5_000);
    window.addEventListener("online", retry);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", retry);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if ((!content && !file) || sending) return;
    if (hasLink(content)) return void toast.error(LINK_MESSAGE);
    notifyTyping(false);
    const firstMine = msgs.every((m) => m.sender_id !== userId) && pendingRef.current.length === 0;
    if (!file) {
      // só texto: aparece na hora com um relógio e vai para o servidor em seguida
      setPending([
        ...pendingRef.current,
        { id: crypto.randomUUID(), content, created_at: new Date().toISOString() },
      ]);
      setText("");
      if (firstMine) setShowPushInvite(true);
      void flush();
      return;
    }
    setSending(true);
    let attachment: Pick<
      Msg,
      "attachment_path" | "attachment_name" | "attachment_type" | "attachment_size"
    > = {
      attachment_path: null,
      attachment_name: null,
      attachment_type: null,
      attachment_size: null,
    };
    if (file) {
      // Foto do chat sobe leve e sem metadados; PDF vai como está.
      let upload: Blob = file;
      let uploadType = file.type;
      let uploadName = cleanFileName(file.name);
      if (isImageType(file.type)) {
        try {
          const image = await optimizeImage(file, "chat");
          upload = image.blob;
          uploadType = image.type;
          uploadName = uploadName.replace(/\.[^.]+$/, `.${image.extension}`);
        } catch {
          setSending(false);
          return void toast.error("Não foi possível preparar a foto.");
        }
      }
      const path = attachmentPath(id, uploadType);
      const up = await supabase.storage
        .from("chat-files")
        .upload(path, upload, { contentType: uploadType });
      if (up.error) {
        setSending(false);
        return void toast.error("Não foi possível enviar o arquivo.");
      }
      attachment = {
        attachment_path: path,
        attachment_name: uploadName,
        attachment_type: uploadType,
        attachment_size: upload.size,
      };
    }
    const { data, error } = await supabase
      .from("messages")
      .insert({ conversation_id: id, sender_id: userId, content, ...attachment })
      .select(MSG_COLUMNS)
      .single();
    setSending(false);
    if (error) {
      toast.error(
        isHoldError(error)
          ? HOLD_MESSAGE
          : isLinkError(error)
            ? LINK_MESSAGE
            : isBlockedTextError(error)
              ? BLOCKED_TEXT_MESSAGE
              : "Mensagem não enviada.",
      );
      return; // o texto e o anexo continuam no campo para a pessoa corrigir
    }
    setText("");
    setFile(null);
    if (firstMine) setShowPushInvite(true);
    qc.setQueryData<Msg[]>(["msgs", id], (old = []) =>
      old.some((x) => x.id === data.id) ? old : [...old, data as Msg],
    );
  }

  if (convError) {
    return (
      <div className="block-card space-y-3 p-5 text-center">
        <p className="font-semibold">Não foi possível carregar a conversa.</p>
        <Button onClick={() => refetchConv()}>Tentar de novo</Button>
      </div>
    );
  }

  if (!convLoading && !conv) {
    return (
      <div className="block-card space-y-3 p-5 text-center">
        <p className="font-semibold">Conversa não encontrada.</p>
        <Link to="/conversas" className="text-sm font-semibold underline">
          Voltar para as conversas
        </Link>
      </div>
    );
  }

  const status = otherTyping ? "digitando…" : otherOnline ? "online" : formatLastSeen(otherSeen);
  // leitor de tela: anuncia só a última mensagem recebida depois de abrir,
  // numa região própria (sem reler o histórico nem misturar com o "digitando")
  const announcement = incomingAnnouncement(msgs, userId, seen.current, other?.full_name);

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col">
      {/* cabeçalho fixo da conversa: foto, nome e situação, como no WhatsApp */}
      <div className="z-10 shrink-0 border-b border-foreground/20 bg-background px-3 py-2">
        <div className="flex items-center gap-3">
          <Link to="/conversas" aria-label="Voltar" className="lg:hidden">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          {otherId ? (
            <Link
              to="/perfil/$slug"
              params={{ slug: profileParam({ id: otherId, slug: other?.slug }) }}
              search={{ post: undefined }}
              className="flex min-w-0 flex-1 items-center gap-3"
              aria-label={`Ver perfil de ${other?.full_name || "Usuário"}`}
            >
              <Avatar
                name={other?.full_name ?? ""}
                path={other?.avatar_path}
                size={44}
                userId={otherId}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-bold">
                  <span className="truncate">{other?.full_name || "Usuário"}</span>
                  <UserSeal userId={otherId} size={16} />
                </span>
                <span
                  className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"
                  aria-live="polite"
                >
                  {status && (
                    <span className={otherTyping || otherOnline ? "font-bold text-foreground" : ""}>
                      {otherOnline && !otherTyping && <span aria-hidden="true">● </span>}
                      {status}
                    </span>
                  )}
                  {speed && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-secondary px-1.5 py-0.5 font-bold text-secondary-foreground">
                      <Zap className="h-3 w-3" /> {speed}
                    </span>
                  )}
                </span>
              </span>
            </Link>
          ) : (
            <span className="font-bold">…</span>
          )}
          <ConversationMenu
            conversationId={id}
            userId={userId}
            onDeleted={() => navigate({ to: "/conversas", replace: true })}
          />
        </div>
        {myPref?.note && (
          <p className="mt-1 flex items-start gap-1.5 rounded-lg border-2 border-dashed border-foreground/40 bg-primary/10 px-2 py-1 text-xs">
            <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 whitespace-pre-wrap break-words">
              <b>Seu recado:</b> {myPref.note}
              {reminderDue(myPref.remind_at) && (
                <b className="ml-1 text-destructive">· lembrete de hoje</b>
              )}
            </span>
          </p>
        )}
        {conv?.posts && (
          <p className="mt-1 truncate px-1 text-xs text-muted-foreground">
            Sobre: {conv.posts.title}
            {conv.posts.price ? ` · ${conv.posts.price}` : ""}
          </p>
        )}
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      <div
        ref={scroller}
        onScroll={onChatScroll}
        className="chat-bg min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3"
      >
        {conv?.posts && otherId && (
          <EngagementCard
            conversationId={id}
            userId={userId}
            otherId={otherId}
            otherSlug={other?.slug}
            otherName={other?.full_name ?? ""}
            post={conv.posts}
            participants={[conv.user_a, conv.user_b]}
            providerReplied={providerReplied}
          />
        )}

        <div className="space-y-2">
          {hasOlder && !msgsError && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                disabled={loadingOlder}
                onClick={() => loadOlder()}
              >
                {loadingOlder ? "Carregando…" : "Ver mensagens anteriores"}
              </Button>
            </div>
          )}
          {msgsError && (
            <div className="space-y-2 py-8 text-center text-sm">
              <p>Não foi possível carregar as mensagens.</p>
              <Button variant="outline" onClick={() => refetchMsgs()}>
                Tentar de novo
              </Button>
            </div>
          )}
          {!msgsError && msgs.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Diga olá e combine o serviço e o valor.
            </p>
          )}
          {msgs.map((m) => {
            if (m.kind === "system") {
              return (
                <div key={m.id} className="flex justify-center py-1">
                  <p
                    className={
                      "max-w-[90%] rounded-full border-2 border-dashed border-foreground/50 bg-muted px-3 py-1 text-center text-xs font-semibold " +
                      (seen.current !== null && !seen.current.has(m.id) ? "msg-in" : "")
                    }
                  >
                    {m.content}
                  </p>
                </div>
              );
            }
            const mine = m.sender_id === userId;
            const isNew = seen.current !== null && !seen.current.has(m.id);
            return (
              <div key={m.id}>
                {m.id === firstNewId && (
                  <div className="my-3 flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground">
                    <span className="h-px flex-1 bg-foreground/30" /> Novas mensagens{" "}
                    <span className="h-px flex-1 bg-foreground/30" />
                  </div>
                )}
                <div className={"flex " + (mine ? "justify-end" : "justify-start")}>
                  <div
                    className={
                      "selectable max-w-[80%] whitespace-pre-wrap break-words rounded-2xl border border-foreground/10 px-3 py-2 text-sm shadow-sm " +
                      (mine
                        ? "rounded-br-sm bg-primary text-primary-foreground "
                        : "rounded-bl-sm bg-card ") +
                      (isNew ? "msg-in " + (mine ? "msg-in-mine" : "msg-in-theirs") : "")
                    }
                  >
                    <Attachment msg={m} />
                    {m.content}
                    <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px]">
                      <span className="opacity-60">
                        {new Date(m.created_at).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {mine && (
                        <MessageStatus
                          state={receiptState(m.created_at, otherReadAt, otherSeen, otherOnline)}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {pending.map((p) => (
            <div key={p.id} className="flex justify-end">
              <div className="selectable max-w-[80%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm border border-foreground/10 bg-primary px-3 py-2 text-sm text-primary-foreground shadow-sm">
                {p.content}
                <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px]">
                  <span className="opacity-60">
                    {new Date(p.created_at).toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <MessageStatus state="waiting" />
                </div>
              </div>
            </div>
          ))}
          {otherTyping && (
            <div className="flex justify-start" aria-hidden="true">
              <div className="msg-in msg-in-theirs flex gap-1 rounded-2xl rounded-bl-sm border border-foreground/10 bg-card px-3 py-3 shadow-sm">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="typing-dot h-2 w-2 rounded-full bg-foreground"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={bottom} />
        </div>
      </div>

      {showJump && (
        <button
          type="button"
          onClick={() => {
            bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
            setShowJump(false);
          }}
          className="badge-pop absolute bottom-24 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-foreground/30 bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground shadow-md"
        >
          <ArrowDown className="h-4 w-4" /> Nova mensagem
        </button>
      )}

      {showPushInvite && (
        <div className="shrink-0 px-3 pt-3">
          <PushInvite text="Ative os avisos para saber na hora quando responderem." />
        </div>
      )}
      <form onSubmit={send} className="shrink-0 border-t border-foreground/20 bg-background p-3">
        {file && (
          <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg border-2 border-foreground p-2 text-sm">
            <FileText className="h-5 w-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate font-semibold">
              {cleanFileName(file.name)}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatFileSize(file.size)}
            </span>
            <button
              type="button"
              aria-label="Remover anexo"
              onClick={() => setFile(null)}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-foreground/[0.07]"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="basis-full text-xs text-muted-foreground">
              O arquivo fica disponível por {ATTACHMENT_HOURS} horas. Depois, só o texto da conversa
              fica.
            </span>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="sr-only"
            aria-label="Escolher arquivo"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-11 w-11 shrink-0 rounded-full border-0 shadow-none"
            aria-label="Anexar foto ou PDF"
            onClick={() => fileInput.current?.click()}
          >
            <Paperclip />
          </Button>
          <textarea
            ref={composer}
            value={text}
            rows={1}
            aria-label="Escreva uma mensagem"
            onChange={(e) => {
              setText(e.target.value);
              notifyTyping(e.target.value.length > 0);
            }}
            onKeyDown={(e) => {
              // Enter envia; Shift+Enter quebra a linha
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            onBlur={() => notifyTyping(false)}
            placeholder="Escreva uma mensagem…"
            maxLength={MAX_MESSAGE_LENGTH}
            className="max-h-[132px] min-h-11 flex-1 resize-none overflow-y-auto rounded-3xl border border-foreground/25 bg-muted px-4 py-2.5 text-base leading-snug outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button
            type="submit"
            size="icon"
            className="h-11 w-11 shrink-0 rounded-full border-0 shadow-none"
            aria-label="Enviar"
            disabled={sending}
          >
            <Send />
          </Button>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Foto JPG, PNG ou WebP até 15 MB (a gente reduz antes de enviar) ou PDF até 2 MB.
        </p>
      </form>
    </div>
  );
}
