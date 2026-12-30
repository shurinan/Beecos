import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/**
 * Mês grátis de Premium pelo Instagram (janeiro de 2027): quem se cadastra pela
 * campanha ganha 30 dias de Premium, sem cadastrar cartão. A ativação é automática
 * pela origem do cadastro e quem decide é o banco (migration 0077); aqui só
 * chamamos a função e lemos o estado para o contador e os popups de renovação.
 * Contrato da migration 0077 tipado localmente, como manda a regra do repo.
 */
type FreeMonthDatabase = Database & {
  public: Database["public"] & {
    Functions: Database["public"]["Functions"] & {
      claim_instagram_free_month: { Args: Record<PropertyKey, never>; Returns: string };
      my_instagram_free_month: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active_until: string;
          popup_ending_seen: boolean;
          popup_ended_seen: boolean;
          still_free_month: boolean;
        } | null;
      };
      mark_instagram_free_month_popup: { Args: { _which: string }; Returns: undefined };
    };
  };
};
const freeMonthClient = supabase as SupabaseClient<FreeMonthDatabase>;

/** Frase oficial da campanha, igual em todo lugar. */
export const FREE_MONTH_PHRASE = "1 mês de Premium grátis, sem cadastrar cartão.";

export type FreeMonthState = {
  activeUntil: string;
  popupEndingSeen: boolean;
  popupEndedSeen: boolean;
  stillFreeMonth: boolean;
};

/** Pede a ativação; o banco confere origem, janela da campanha e um por conta. */
export async function claimInstagramFreeMonth(): Promise<string | null> {
  const { data, error } = await freeMonthClient.rpc("claim_instagram_free_month");
  if (error) return null;
  return typeof data === "string" ? data : null;
}

export async function getInstagramFreeMonth(): Promise<FreeMonthState | null> {
  const { data, error } = await freeMonthClient.rpc("my_instagram_free_month");
  if (error || !data) return null;
  return {
    activeUntil: data.active_until,
    popupEndingSeen: data.popup_ending_seen,
    popupEndedSeen: data.popup_ended_seen,
    stillFreeMonth: data.still_free_month,
  };
}

export async function markFreeMonthPopup(which: "ending" | "ended"): Promise<void> {
  await freeMonthClient.rpc("mark_instagram_free_month_popup", { _which: which });
}

/** Dias inteiros que restam do mês grátis (0 no último dia). */
export function freeMonthDaysLeft(activeUntil: string | null, now = Date.now()): number {
  if (!activeUntil) return 0;
  const ms = Date.parse(activeUntil) - now;
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.ceil(ms / 86400_000);
}

export type FreeMonthPopup = "welcome" | "ending" | "ended" | null;

/**
 * Qual popup mostrar agora. No máximo 3 toques de renovação: popup 3 dias antes
 * (com o e-mail no mesmo dia), popup no dia do fim e depois silêncio. O popup de
 * boas-vindas confirma a ativação e não conta como toque de renovação.
 * Quem já assinou pago (stillFreeMonth falso) não vê popup nenhum.
 */
export function freeMonthPopup(
  state: FreeMonthState | null,
  welcomeSeen: boolean,
  now = Date.now(),
): FreeMonthPopup {
  if (!state || !state.stillFreeMonth) return null;
  const end = Date.parse(state.activeUntil);
  if (!Number.isFinite(end)) return null;
  const day = 86400_000;
  if (now < end) {
    if (!welcomeSeen && end - now > 23 * day) return "welcome";
    if (!state.popupEndingSeen && end - now <= 3 * day) return "ending";
    return null;
  }
  // Dia do fim e os 2 dias seguintes, uma vez só; depois disso, silêncio.
  if (!state.popupEndedSeen && now - end < 3 * day) return "ended";
  return null;
}
