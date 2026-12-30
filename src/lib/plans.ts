import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Contrato da migration 0069, ainda não aplicada: a contagem permanente das
// conversas novas. Schema gerado fica intacto, como manda a regra do repo.
type PlansDatabase = Database & {
  public: Database["public"] & {
    Functions: Database["public"]["Functions"] & {
      my_chats_this_month: { Args: Record<PropertyKey, never>; Returns: number };
    };
  };
};
const plansClient = supabase as SupabaseClient<PlansDatabase>;

export const FREE_JOBS_PER_MONTH = 2;
export const FREE_CHATS_PER_MONTH = 5;
/** Regra dos limites mensais, dita do mesmo jeito em todas as telas. */
export const DELETE_DOES_NOT_REFUND_QUOTA =
  "Excluir uma vaga ou conversa não devolve o limite do mês.";
export const FREE_PHOTOS_PER_POST = 3;
export const PREMIUM_PHOTOS_PER_POST = 10;
/** Valor do Premium mensal. Mudou aqui, muda em todas as telas (o servidor cobra o valor dele). */
export const PREMIUM_MONTHLY = "R$ 14,90";
export const PREMIUM_PRICE = `${PREMIUM_MONTHLY}/mês`;
/** Plano anual: pagamento único, vale 12 meses (equivale a 10 meses do mensal). */
export const ANNUAL_PRICE = "R$ 149";
export const ANNUAL_PER_MONTH = "R$ 12,42";
/** 1 − 149 ÷ (12 × 14,90) = 16,7%. */
export const ANNUAL_SAVING = "17%";
/** Selo Urgente para quem não é Premium (pagamento avulso). */
export const URGENT_PRICE = "R$ 2";

export type PlanLimitKind = "jobs" | "chats";

export type PlanUsage = {
  premium: boolean;
  activeUntil: string | null;
  cancelRequestedAt: string | null;
  annual: boolean;
  referral: boolean;
  /** Mês grátis pelo Instagram: Premium de presente, sem cartão e sem cobrança. */
  instagramFreeMonth: boolean;
  firstPaidAt: string | null;
  jobs: number;
  chats: number;
};

/** Qual limite do plano Grátis o banco recusou, se foi um deles. */
export function planLimitKind(err: unknown): PlanLimitKind | null {
  const msg = (err as { message?: string } | null)?.message ?? "";
  if (msg.includes("LIMITE_VAGAS")) return "jobs";
  if (msg.includes("LIMITE_CHATS")) return "chats";
  return null;
}

/** Nome do mês atual em pt-BR, para a tela de limite ("suas conversas grátis de dezembro"). */
export function currentMonthName(date = new Date()): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(date);
}

/** Porcentagem de uma cota mensal já usada, sempre entre 0 e 100. */
export function usagePercent(used: number, limit: number): number {
  if (limit <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
}

export function limitMessage(err: unknown): string | null {
  const msg = (err as { message?: string } | null)?.message ?? "";
  const kind = planLimitKind(err);
  if (kind === "jobs")
    return `Você já publicou ${FREE_JOBS_PER_MONTH} vagas este mês. Seja Premium para publicar sem limite.`;
  if (kind === "chats")
    return `Você já iniciou ${FREE_CHATS_PER_MONTH} conversas este mês. Seja Premium para conversar sem limite.`;
  if (msg.includes("FILA_ESPERA"))
    return "Você está na fila de espera. Avisamos quando chegar a sua vez.";
  if (msg.includes("VAGA_PREENCHIDA")) return "Essa vaga foi preenchida.";
  if (msg.includes("NEGOCIACOES_CHEIAS")) return "Essa vaga foi preenchida.";
  if (msg.includes("NEGOCIACAO_ENCERRADA"))
    return "Quem publicou esta vaga encerrou a negociação com você.";
  if (msg.includes("CONTA_EM_ANALISE"))
    return "Há uma denúncia em análise envolvendo uma das contas. Por até 2 horas não é possível negociar, publicar vagas nem receber propostas.";
  return null;
}

/**
 * Conversas novas iniciadas no mês, pela conta do banco (migration 0069):
 * registro de criação, então excluir ou arquivar a conversa não devolve a cota.
 * Enquanto a 0069 não entra no banco, cai para contar as conversas existentes,
 * que é a conta antiga — o limite em si continua sendo imposto pelo banco.
 */
async function chatsThisMonth(userId: string, since: string): Promise<number> {
  const { data, error } = await plansClient.rpc("my_chats_this_month");
  if (!error && typeof data === "number") return data;
  const { count } = await supabase
    .from("conversations")
    .select("id", { count: "exact", head: true })
    .eq("user_a", userId)
    .gte("created_at", since);
  return count ?? 0;
}

export async function getPlanUsage(userId: string): Promise<PlanUsage> {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const since = monthStart.toISOString();
  const [sub, jobs, chats] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("plan, active_until, cancel_requested_at, plan_term, first_paid_at")
      .eq("user_id", userId)
      .maybeSingle(),
    // conta do banco: vagas apagadas continuam valendo no limite do mês
    supabase.rpc("my_jobs_this_month"),
    chatsThisMonth(userId, since),
  ]);
  // Se a leitura do plano falhar, não dá para saber se a pessoa é Premium. Em vez de tratá-la como
  // Grátis (anúncio, convite para assinar), a consulta falha e as telas esperam, como já fazem.
  if (sub.error) throw sub.error;
  const s = sub.data;
  const premium =
    !!s && s.plan === "premium" && (!s.active_until || new Date(s.active_until) > new Date());
  return {
    premium,
    activeUntil: s?.active_until ?? null,
    cancelRequestedAt: s?.cancel_requested_at ?? null,
    annual: s?.plan_term === "annual",
    /** Premium de presente (Indique e ganhe, cortesia ou mês grátis): não renova e não tem cobrança. */
    referral:
      s?.plan_term === "referral" || s?.plan_term === "courtesy" || s?.plan_term === "instagram",
    instagramFreeMonth: s?.plan_term === "instagram" && premium,
    firstPaidAt: s?.first_paid_at ?? null,
    jobs: typeof jobs.data === "number" ? jobs.data : 0,
    chats,
  };
}
