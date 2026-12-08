import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Attribution } from "./attribution";

// Contract from migration 0066, pending application. Keep the generated schema
// untouched and reuse the existing authenticated client (no runtime changes).
type QuickPostDatabase = Database & {
  public: Database["public"] & {
    Functions: {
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
  };
};
const quickPostClient = supabase as SupabaseClient<QuickPostDatabase>;

/**
 * Vaga rápida: publicar sem conta, com o cadastro só no momento do interesse.
 * A criação, o interesse e o resgate passam por funções SECURITY DEFINER no banco
 * (migration 0066): o visitante não escreve direto em posts, e o contato do convidado
 * nunca sai do banco (fica em quick_post_guests, sem leitura pelo app).
 */

export const QUICK_POST_DAYS = 14;
export const CLAIM_DAYS = 7;
export const MAX_QUICK_TITLE = 80;
export const MAX_QUICK_DESCRIPTION = 600;
export const MAX_QUICK_CITY = 60;
export const MAX_QUICK_PRICE = 60;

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

/** Só os números: DDD + número (10 ou 11 dígitos). */
export function normalizeQuickPhone(v: string): string {
  return v.replace(/\D/g, "");
}

export function isValidQuickPhone(v: string): boolean {
  const d = normalizeQuickPhone(v);
  return d.length === 10 || d.length === 11;
}

export type QuickPostForm = {
  title: string;
  description: string;
  city: string;
  price: string;
  email: string;
  phone: string;
  professionId: string | null;
  serviceId: string | null;
  other: boolean;
};

/** Primeiro problema do formulário, em palavras simples; nulo se está tudo certo. */
export function quickPostError(f: QuickPostForm): string | null {
  if (f.title.trim().length < 3) return "Escreva o que você precisa.";
  if (f.title.trim().length > MAX_QUICK_TITLE) return "O título tem no máximo 80 letras.";
  if (f.description.trim().length > MAX_QUICK_DESCRIPTION)
    return "A descrição tem no máximo 600 letras.";
  if (f.city.trim().length < 2) return "Informe a cidade.";
  if (f.city.trim().length > MAX_QUICK_CITY) return "A cidade tem no máximo 60 letras.";
  if (f.price.trim().length > MAX_QUICK_PRICE) return "O preço tem no máximo 60 letras.";
  if (!f.professionId && !f.other) {
    return 'Escolha a profissão, ou "Outro" se ela não estiver na lista.';
  }
  const hasEmail = f.email.trim() !== "";
  const hasPhone = f.phone.trim() !== "";
  if (!hasEmail && !hasPhone) {
    return "Informe WhatsApp ou e-mail para receber o aviso quando alguém se interessar.";
  }
  if (hasEmail && !isValidQuickEmail(f.email)) return "Confira o e-mail.";
  if (hasPhone && !isValidQuickPhone(f.phone)) return "Confira o WhatsApp (DDD + número).";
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
    return "Informe WhatsApp ou e-mail para receber o aviso quando alguém se interessar.";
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
): Promise<QuickPostCreated> {
  const { data, error } = await quickPostClient.rpc("create_quick_post", {
    _title: f.title,
    _description: f.description,
    _city: f.city,
    _price: f.price,
    _profession_id: f.professionId,
    _service_id: f.serviceId,
    _email: f.email,
    _phone: f.phone,
    _utm: attribution ?? null,
    _hp: honeypot,
  });
  if (error) throw error;
  const row = data?.[0];
  if (!row?.id || !row?.slug || !row?.token) throw new Error("VAGA_RAPIDA_INVALIDA");
  return row;
}

/** "Tenho interesse" numa vaga rápida: registra e avisa o postador por e-mail. */
export async function expressQuickPostInterest(postId: string): Promise<"ok" | "already"> {
  const { data, error } = await quickPostClient.rpc("express_quick_post_interest", { _post: postId });
  if (error) throw error;
  return data === "already" ? "already" : "ok";
}

export async function myQuickPostInterest(postId: string): Promise<boolean> {
  const { data, error } = await quickPostClient.rpc("my_quick_post_interest", { _post: postId });
  if (error) throw error;
  return data === true;
}

export type QuickClaim = {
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
