import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Attribution } from "./attribution";

// Contract from migration 0066, pending application. Keep the generated schema
// untouched and reuse the existing authenticated client (no runtime changes).
// The generated client types _profession_id/_service_id as required strings, but
// the database function takes nullable uuid columns. Omit drops the generated
// entries so this local contract wins instead of intersecting with them.
type QuickPostFunctions = Omit<
  Database["public"]["Functions"],
  | "create_quick_post"
  | "express_quick_post_interest"
  | "my_quick_post_interest"
  | "lookup_quick_post_claim"
  | "claim_quick_post"
> & {
  create_quick_post: {
    Args: {
      _title: string;
      _description: string;
      _city: string;
      _price: string;
      _profession_id: string | null;
      _service_id: string | null;
      _email: string;
      _phone: string;
      _utm: Attribution | null;
      _hp?: string;
      _kind?: QuickPostKind;
    };
    Returns: QuickPostCreated[];
  };
  express_quick_post_interest: {
    Args: { _post: string };
    Returns: "ok" | "already";
  };
  my_quick_post_interest: {
    Args: { _post: string };
    Returns: boolean;
  };
  lookup_quick_post_claim: {
    Args: { _token: string };
    Returns: QuickClaim[];
  };
  claim_quick_post: {
    Args: { _token: string };
    Returns: QuickClaimResult[];
  };
};

type QuickPostDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & { Functions: QuickPostFunctions };
};
const quickPostClient = supabase as SupabaseClient<QuickPostDatabase>;

/**
 * Vaga rápida: publicar sem conta, com o cadastro só no momento do interesse.
 * Dois lados, mesmo desenho: prestador divulga o serviço ('available', /vaga-rapida, o principal) e
 * cliente publica vaga ('job', /vaga-rapida?tipo=cliente, secundário)
 * "Conhece quem faz bico?"). Migration 0073.
 * A criação, o interesse e o resgate passam por funções SECURITY DEFINER no banco
 * (migration 0066): o visitante não escreve direto em posts, e o contato do convidado
 * nunca sai do banco (fica em quick_post_guests, sem leitura pelo app).
 */

export const QUICK_POST_DAYS = 14;
/**
 * Prazo do link de resgate. Nasceu 7 dias (0066), subiu para 14 na 0071 e a
 * 0073 (prestador, a mais recente) mantém 14 — igual ao tempo no ar. Toda tela
 * que fala do prazo usa esta constante, para não voltar a divergir.
 */
export const CLAIM_DAYS = 14;
export const MAX_QUICK_TITLE = 80;
export const MAX_QUICK_CITY = 60;

/** Uma vaga é rápida quando não tem autor (user_id nulo). */
export function isQuickPost(post: { user_id: string | null | undefined }): boolean {
  return post.user_id == null;
}

export function normalizeQuickEmail(v: string): string {
  return v.trim().toLowerCase();
}

export function isValidQuickEmail(v: string): boolean {
  const e = normalizeQuickEmail(v);
  return e.length > 0 && e.length <= 100 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
}

/** Lado da vaga rápida: 'job' contrata, 'available' divulga o serviço. */
export type QuickPostKind = "job" | "available";

/** O formulário da vaga rápida: só o que precisa/oferece, a cidade e o e-mail. */
export type QuickPostForm = {
  title: string;
  city: string;
  email: string;
  professionId: string | null;
  serviceId: string | null;
  other: boolean;
};

export type QuickPostField = "profession" | "title" | "city" | "email";

/** Ordem em que os campos aparecem na tela: o foco vai para o primeiro erro dela. */
export const QUICK_POST_FIELD_ORDER: QuickPostField[] = ["profession", "title", "city", "email"];

/** Problemas do formulário por campo, para mostrar o erro embaixo de cada um. */
export function quickPostFieldErrors(
  f: QuickPostForm,
  kind: QuickPostKind = "job",
): Partial<Record<QuickPostField, string>> {
  const errors: Partial<Record<QuickPostField, string>> = {};
  if (!f.professionId && !f.other) {
    errors.profession = 'Escolha a profissão, ou "Outro" se ela não estiver na lista.';
  }
  if (f.title.trim().length < 3) {
    errors.title =
      kind === "available" ? "Escreva o que você oferece." : "Escreva o que você precisa.";
  } else if (f.title.trim().length > MAX_QUICK_TITLE) {
    errors.title = "O título tem no máximo 80 letras.";
  }
  if (f.city.trim().length < 2) errors.city = "Informe a cidade.";
  else if (f.city.trim().length > MAX_QUICK_CITY) errors.city = "A cidade tem no máximo 60 letras.";
  if (!isValidQuickEmail(f.email)) {
    errors.email = "Informe um e-mail válido para receber o aviso.";
  }
  return errors;
}

/** Primeiro problema do formulário (na ordem da tela); nulo se está tudo certo. */
export function quickPostError(f: QuickPostForm, kind: QuickPostKind = "job"): string | null {
  const errors = quickPostFieldErrors(f, kind);
  for (const field of QUICK_POST_FIELD_ORDER) {
    if (errors[field]) return errors[field];
  }
  return null;
}

/** Link de resgate: quem tem o link assume a vaga. O token é o da criação ou do e-mail. */
export function quickClaimUrl(token: string): string {
  return `/resgatar?token=${token}`;
}

function rpcMessage(e: unknown): string {
  return (e as { message?: string } | null)?.message ?? "";
}

/** Erro do banco em palavras simples; nulo quando não é um erro conhecido da vaga rápida. */
export function quickPostRpcError(e: unknown): string | null {
  const m = rpcMessage(e);
  if (m.includes("LIMITE_VAGA_RAPIDA"))
    return "Você já publicou uma vaga rápida com este contato hoje. Tente de novo amanhã.";
  if (m.includes("VAGA_RAPIDA_SEM_CONTATO"))
    return "Informe o e-mail para receber o aviso quando alguém se interessar.";
  if (m.includes("VAGA_RAPIDA_INVALIDA")) return "Confira os dados da vaga e tente de novo.";
  if (m.includes("RESGATE_INVALIDO")) return "Este link expirou ou já foi usado.";
  if (m.includes("RESGATE_EMAIL_DIFERENTE"))
    return "Este link é de outro e-mail. Entre com a conta desse e-mail.";
  if (m.includes("CONTA_EM_ANALISE")) return "Sua conta está em análise. Tente mais tarde.";
  if (m.includes("BLOQUEADO") || m.includes("blocked"))
    return "Este texto não pode ser publicado. Reveja e tente de novo.";
  return null;
}

export type QuickPostCreated = { id: string; slug: string; token: string };

export async function createQuickPost(
  f: QuickPostForm,
  attribution: Attribution | null,
  honeypot = "",
  kind: QuickPostKind = "job",
): Promise<QuickPostCreated> {
  const { data, error } = await quickPostClient.rpc("create_quick_post", {
    _title: f.title,
    // a vaga rápida não tem detalhes nem preço: o título é o pedido inteiro
    _description: "",
    _city: f.city,
    _price: "",
    _profession_id: f.professionId,
    _service_id: f.serviceId,
    _email: f.email,
    // só e-mail: o Beecos não tem WhatsApp Business para avisar
    _phone: "",
    _utm: attribution ?? null,
    _hp: honeypot,
    _kind: kind,
  });
  if (error) throw error;
  const row = data?.[0];
  if (!row?.id || !row?.slug || !row?.token) throw new Error("VAGA_RAPIDA_INVALIDA");
  return row;
}

/** "Tenho interesse" numa vaga rápida: registra e avisa o postador por e-mail. */
export async function expressQuickPostInterest(postId: string): Promise<"ok" | "already"> {
  const { data, error } = await quickPostClient.rpc("express_quick_post_interest", {
    _post: postId,
  });
  if (error) throw error;
  return data === "already" ? "already" : "ok";
}

export async function myQuickPostInterest(postId: string): Promise<boolean> {
  const { data, error } = await quickPostClient.rpc("my_quick_post_interest", { _post: postId });
  if (error) throw error;
  return data === true;
}

export type QuickClaim = {
  kind: QuickPostKind;
  post_id: string;
  post_slug: string;
  title: string;
  guest_email: string | null;
  has_account: boolean;
  utm: Attribution | null;
  interested_names: string[];
};

/** Lê um link de resgate; nulo quando o token não existe, expirou ou já foi usado. */
export async function lookupQuickPostClaim(token: string): Promise<QuickClaim | null> {
  const { data, error } = await quickPostClient.rpc("lookup_quick_post_claim", { _token: token });
  if (error) throw error;
  const row = data?.[0];
  return row ?? null;
}

export type QuickClaimResult = {
  post_slug: string;
  other_user_id: string | null;
  other_user_slug: string | null;
};

/** Assume a vaga e abre a conversa com quem se interessou. Token de uso único. */
export async function claimQuickPost(token: string): Promise<QuickClaimResult> {
  const { data, error } = await quickPostClient.rpc("claim_quick_post", { _token: token });
  if (error) throw error;
  const row = data?.[0];
  if (!row?.post_slug) throw new Error("RESGATE_INVALIDO");
  return row;
}
