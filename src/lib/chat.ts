// Regras do chat que não dependem da tela: anexos, "visto por último",
// velocidade de resposta e mensagens de erro da moderação.

export const MAX_MESSAGE_LENGTH = 2000;
export const ATTACHMENT_MAX_BYTES = 2 * 1024 * 1024;
export const ATTACHMENT_IMAGE_MAX_BYTES = 15 * 1024 * 1024;
export const ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;
export type AttachmentType = (typeof ATTACHMENT_TYPES)[number];

const EXT: Record<AttachmentType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export function validateAttachment(file: { type: string; size: number }): string | null {
  if (!(ATTACHMENT_TYPES as readonly string[]).includes(file.type)) {
    return "Envie uma imagem (JPG, PNG ou WebP) ou um PDF.";
  }
  if (file.size <= 0) return "Esse arquivo está vazio.";
  const max = file.type === "application/pdf" ? ATTACHMENT_MAX_BYTES : ATTACHMENT_IMAGE_MAX_BYTES;
  if (file.size > max)
    return file.type === "application/pdf"
      ? "O PDF precisa ter até 2 MB."
      : "A foto precisa ter até 15 MB.";
  return null;
}

/** Caminho dentro da pasta da conversa; nome aleatório evita sobrescrever e adivinhar. */
export function attachmentPath(
  conversationId: string,
  type: string,
  id: string = crypto.randomUUID(),
): string {
  return `${conversationId}/${id}.${EXT[type as AttachmentType] ?? "bin"}`;
}

/** Nome mostrado ao outro lado: sem pasta, curto e sem caracteres de controle. */
export function cleanFileName(name: string): string {
  const noControl = [...name]
    .filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127)
    .join("");
  const base = noControl.split(/[\\/]/).pop()?.trim() ?? "";
  const clean = base || "arquivo";
  if (clean.length <= 120) return clean;
  const dot = clean.lastIndexOf(".");
  const ext = dot > 0 && clean.length - dot <= 8 ? clean.slice(dot) : "";
  return clean.slice(0, 120 - ext.length) + ext;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export const isImageType = (type: string | null | undefined) => !!type && type.startsWith("image/");

/** "visto agora", "visto há 5 min", "visto hoje às 14:30", "visto ontem às 09:10", "visto em 12/10". */
export function formatLastSeen(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return "";
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  const diff = (now.getTime() - t.getTime()) / 1000;
  if (diff < 90) return "visto agora";
  if (diff < 3600) return `visto há ${Math.floor(diff / 60)} min`;
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) =>
    d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", ...o });
  const day = (d: Date) => fmt(d, { year: "numeric", month: "2-digit", day: "2-digit" });
  const hour = fmt(t, { hour: "2-digit", minute: "2-digit" });
  if (day(t) === day(now)) return `visto hoje às ${hour}`;
  if (day(t) === day(new Date(now.getTime() - 86400000))) return `visto ontem às ${hour}`;
  return `visto em ${fmt(t, { day: "2-digit", month: "2-digit" })}`;
}

export const MIN_REPLIES_FOR_BADGE = 3;

/** Selo de velocidade de resposta. Só aparece com respostas suficientes para não enganar. */
export function replySpeedLabel(
  stats: { replies: number; median_seconds: number } | null | undefined,
): string | null {
  if (!stats || stats.replies < MIN_REPLIES_FOR_BADGE) return null;
  const s = stats.median_seconds;
  if (s <= 3600) return "Responde rápido";
  if (s <= 6 * 3600) return "Responde em poucas horas";
  if (s <= 24 * 3600) return "Responde em até 1 dia";
  return null;
}

/** O banco recusa textos com termos proibidos com este erro. */
export function isBlockedTextError(error: { message?: string } | null | undefined): boolean {
  return !!error?.message?.includes("TEXTO_BLOQUEADO");
}

export const BLOCKED_TEXT_MESSAGE =
  "Esse texto tem palavras que não são permitidas no Beecos (ofensas ou assuntos ilegais). Reescreva e tente de novo.";

/** Título e contagem para a aba do navegador: "(3) Beecos". */
export function tabTitle(base: string, unread: number): string {
  return unread > 0 ? `(${unread > 99 ? "99+" : unread}) ${base}` : base;
}

/** Situação de uma mensagem minha: aguardando envio, enviada, entregue ou lida. */
export type MessageState = "waiting" | "sent" | "delivered" | "read";

/**
 * Enviada: já está salva. Entregue: a outra pessoa estava no app (agora ou depois do envio).
 * Lida: ela abriu a conversa depois do envio. Se ela esconde o "visto por último", só chega "enviada".
 */
export function receiptState(
  createdAt: string,
  otherReadAt: string | null | undefined,
  otherSeenAt: string | null | undefined,
  otherOnline = false,
): Exclude<MessageState, "waiting"> {
  if (otherReadAt && otherReadAt >= createdAt) return "read";
  if (otherOnline || (otherSeenAt && otherSeenAt >= createdAt)) return "delivered";
  return "sent";
}

/** Falha de conexão (e não uma recusa do servidor): vale tentar de novo depois. */
export function isNetworkError(err: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const e = err as { message?: string; code?: string; status?: number } | null;
  if (!e) return false;
  if (e.status === 0) return true;
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(
    e.message ?? "",
  );
}

/** Links são proibidos no chat. Mesma regra do banco (contains_link), para avisar antes de enviar. */
const LINK_RE =
  /(https?:|ftp:|www\.|(?<![a-z0-9-])[a-z0-9-]+\.(?:com|net|org|edu|gov|br|io|me|app|link|ly|gl|co|info|xyz|site|online|store|shop|tv|cc|gg|dev|page|click|top|biz|us|ai)(?![a-z0-9-]))/i;

export function hasLink(text: string): boolean {
  return LINK_RE.test(text);
}

export function isLinkError(error: { message?: string } | null | undefined): boolean {
  return !!error?.message?.includes("LINK_BLOQUEADO");
}

export const LINK_MESSAGE =
  "Links não são permitidos no chat. Combine tudo por aqui, sem endereços de sites.";

/** Conta em vigilância por denúncia (2 horas): o banco recusa a mensagem. */
export function isHoldError(error: { message?: string } | null | undefined): boolean {
  return !!error?.message?.includes("CONTA_EM_ANALISE");
}

export const HOLD_MESSAGE =
  "Há uma denúncia em análise envolvendo uma das contas. Por até 2 horas não é possível enviar mensagens nesta conversa.";

/** Fotos e PDFs do chat ficam 48 horas; depois o arquivo é apagado e só o texto da mensagem fica. */
export const ATTACHMENT_HOURS = 48;

export function attachmentExpired(
  msg: { created_at: string; attachment_expired_at?: string | null },
  now = Date.now(),
): boolean {
  if (msg.attachment_expired_at) return true;
  return now - new Date(msg.created_at).getTime() > ATTACHMENT_HOURS * 3600_000;
}

/** Rascunho da caixa de mensagem, guardado por conversa neste aparelho. */
export function chatDraftKey(userId: string, conversationId: string): string {
  return `beecos-rascunho-chat:${userId}:${conversationId}`;
}

export function loadChatDraft(userId: string, conversationId: string): string {
  try {
    return (localStorage.getItem(chatDraftKey(userId, conversationId)) ?? "").slice(
      0,
      MAX_MESSAGE_LENGTH,
    );
  } catch {
    return "";
  }
}

export function saveChatDraft(userId: string, conversationId: string, text: string) {
  try {
    if (text) localStorage.setItem(chatDraftKey(userId, conversationId), text);
    else localStorage.removeItem(chatDraftKey(userId, conversationId));
  } catch {
    /* sem armazenamento: o rascunho vive só na tela */
  }
}

/**
 * Texto para o leitor de tela anunciar no chat: só a última mensagem que
 * chegou depois de abrir a conversa (`seenIds` = o que já estava na tela).
 * Histórico, mensagens minhas e avisos do sistema não são anunciados.
 */
export function incomingAnnouncement(
  msgs: {
    id: string;
    sender_id: string;
    content: string;
    kind?: string;
    attachment_name?: string | null;
    attachment_type?: string | null;
  }[],
  userId: string,
  seenIds: ReadonlySet<string> | null,
  otherName?: string | null,
): string {
  if (!seenIds) return "";
  const fresh = msgs.filter(
    (m) => m.sender_id !== userId && m.kind !== "system" && !seenIds.has(m.id),
  );
  const last = fresh[fresh.length - 1];
  if (!last) return "";
  const name = otherName?.trim().split(/\s+/)[0];
  const body = last.content.trim();
  if (body) return name ? `Nova mensagem de ${name}: ${body}` : `Nova mensagem: ${body}`;
  if (last.attachment_name || last.attachment_type) {
    const what = isImageType(last.attachment_type) ? "uma foto" : "um arquivo";
    return name ? `${name} enviou ${what}` : `Nova mensagem: ${what} enviado`;
  }
  return "";
}
