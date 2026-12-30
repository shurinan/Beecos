import { Link } from "@tanstack/react-router";
import { FREE_CHATS_PER_MONTH, FREE_JOBS_PER_MONTH, type PlanUsage } from "@/lib/plans";
import { freeMonthDaysLeft } from "@/lib/instagram-free-month";

/**
 * Uso do plano em uma linha só: o limite aparece antes de a pessoa bater nele,
 * sem medidor disputando atenção com a ação principal da tela.
 * Preços e limites não mudam; o detalhe completo fica em /plano.
 */
export function PlanUsageCard({ usage }: { usage: PlanUsage | undefined }) {
  if (!usage) return null;

  if (usage.premium) {
    const daysLeft = usage.instagramFreeMonth ? freeMonthDaysLeft(usage.activeUntil) : null;
    return (
      <p className="text-center text-sm text-muted-foreground" aria-label="Seu plano">
        {daysLeft !== null ? (
          <>
            Mês grátis: {daysLeft === 1 ? "resta 1 dia" : `restam ${daysLeft} dias`}, sem cartão
            cadastrado.{" "}
          </>
        ) : (
          <>Plano Premium: vagas e conversas sem limite. </>
        )}
        <Link to="/plano" className="font-bold text-foreground underline">
          Ver planos
        </Link>
      </p>
    );
  }

  const jobsLeft = Math.max(0, FREE_JOBS_PER_MONTH - usage.jobs);
  const chatsLeft = Math.max(0, FREE_CHATS_PER_MONTH - usage.chats);
  const warning =
    jobsLeft === 0 && chatsLeft === 0
      ? "Limites grátis deste mês atingidos; voltam dia 1º."
      : jobsLeft === 0
        ? "Vagas grátis acabaram neste mês; voltam dia 1º."
        : chatsLeft === 0
          ? "Conversas grátis acabaram neste mês; voltam dia 1º."
          : jobsLeft === 1 && chatsLeft === 1
            ? "Resta 1 vaga e 1 conversa grátis neste mês."
            : jobsLeft === 1
              ? "Resta 1 vaga grátis neste mês."
              : chatsLeft === 1
                ? "Resta 1 conversa grátis neste mês."
                : null;

  return (
    <p className="text-center text-sm text-muted-foreground" aria-label="Uso do plano Grátis">
      Plano grátis: {Math.min(usage.jobs, FREE_JOBS_PER_MONTH)} de {FREE_JOBS_PER_MONTH} vagas ·{" "}
      {Math.min(usage.chats, FREE_CHATS_PER_MONTH)} de {FREE_CHATS_PER_MONTH} conversas neste mês
      {warning ? (
        <>
          {" "}
          <span role="status" className="font-semibold text-foreground">
            {warning}
          </span>
        </>
      ) : null}{" "}
      <Link to="/plano" className="font-bold text-foreground underline">
        Ver planos
      </Link>
    </p>
  );
}
