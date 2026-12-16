import { toast } from "@/lib/toast";
import { openConversation } from "@/lib/data";
import {
  FREE_CHATS_PER_MONTH,
  currentMonthName,
  getPlanUsage,
  limitMessage,
  planLimitKind,
} from "@/lib/plans";
import { openPremiumLimit } from "@/lib/premium-limit";

/** Aviso ao tocar em "Tenho interesse": limite do Grátis vira tela de venda; fila é aviso. */
export function showInterestError(e: unknown) {
  const msg = (e as { message?: string } | null)?.message ?? "";
  if (planLimitKind(e) === "chats" && openPremiumLimit("chats")) return;
  const text = limitMessage(e) ?? "Não foi possível abrir a conversa.";
  if (msg.includes("FILA_ESPERA")) toast.info(text);
  else toast.error(text);
}

/**
 * Abre a conversa e, se ela usou a última cota grátis do mês, avisa na hora.
 * Reabrir conversa existente não conta: só avisa se a cota realmente virou 5/5.
 */
export async function openConversationWithPlanNotice(
  me: string,
  other: string,
  postId: string | null,
) {
  let chatsBefore: number | null = null;
  try {
    const usage = await getPlanUsage(me);
    chatsBefore = usage.premium ? null : usage.chats;
  } catch {
    chatsBefore = null;
  }
  const id = await openConversation(me, other, postId);
  if (chatsBefore === FREE_CHATS_PER_MONTH - 1) {
    void getPlanUsage(me)
      .then((fresh) => {
        if (!fresh.premium && fresh.chats >= FREE_CHATS_PER_MONTH) {
          toast.info(
            `Essa foi sua última conversa grátis de ${currentMonthName()}. As conversas voltam dia 1º; no Premium, sem limite.`,
          );
        }
      })
      .catch(() => undefined);
  }
  return id;
}
