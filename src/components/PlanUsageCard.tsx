import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import {
  DELETE_DOES_NOT_REFUND_QUOTA,
  FREE_CHATS_PER_MONTH,
  FREE_JOBS_PER_MONTH,
  PREMIUM_PRICE,
  usagePercent,
  type PlanUsage,
} from "@/lib/plans";

function UsageRow({ label, used, limit }: { label: string; used: number; limit: number }) {
  const percent = usagePercent(used, limit);
  const full = used >= limit;
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold">{label}</span>
        <span className={full ? "font-bold text-destructive" : "font-bold"}>
          {Math.min(used, limit)}/{limit}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${label}: ${Math.min(used, limit)} de ${limit} usados neste mês`}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
        className="h-2.5 overflow-hidden rounded-full border border-foreground/50 bg-muted"
      >
        <div
          className={"h-full rounded-full " + (full ? "bg-destructive" : "bg-primary")}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Medidor do plano Grátis: quanto já foi usado de vagas e conversas no mês,
 * antes de a pessoa bater no limite e descobrir pelo erro.
 */
export function PlanUsageCard({ usage }: { usage: PlanUsage | undefined }) {
  if (!usage) return null;

  if (usage.premium) {
    return (
      <section className="block-card flex items-center gap-3 p-4" aria-label="Seu plano">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-primary text-primary-foreground">
          <Crown className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display leading-tight">Plano Premium</p>
          <p className="text-sm text-muted-foreground">
            Vagas e conversas sem limite, primeiro nas buscas.
          </p>
        </div>
        <Link to="/plano" className="shrink-0 text-sm font-bold underline">
          Ver planos
        </Link>
      </section>
    );
  }

  const jobsLeft = Math.max(0, FREE_JOBS_PER_MONTH - usage.jobs);
  const chatsLeft = Math.max(0, FREE_CHATS_PER_MONTH - usage.chats);
  const warning =
    jobsLeft === 0 && chatsLeft === 0
      ? "Você atingiu os limites grátis deste mês. Eles voltam dia 1º."
      : jobsLeft === 0
        ? "Suas vagas grátis acabaram neste mês. Elas voltam dia 1º."
        : chatsLeft === 0
          ? "Suas conversas grátis acabaram neste mês. Elas voltam dia 1º."
          : jobsLeft === 1 && chatsLeft === 1
            ? "Resta 1 vaga e 1 conversa grátis neste mês."
            : jobsLeft === 1
              ? "Resta 1 vaga grátis neste mês."
              : chatsLeft === 1
                ? "Resta 1 conversa grátis neste mês."
                : null;

  return (
    <section className="block-card space-y-3 p-4" aria-label="Uso do plano Grátis">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg leading-tight">Plano Grátis</h2>
        <span className="text-xs font-semibold text-muted-foreground">renova dia 1º</span>
      </div>
      <UsageRow label="Vagas" used={usage.jobs} limit={FREE_JOBS_PER_MONTH} />
      <UsageRow label="Conversas novas" used={usage.chats} limit={FREE_CHATS_PER_MONTH} />
      {warning && (
        <p role="status" className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold">
          {warning}
        </p>
      )}
      <p className="text-xs text-muted-foreground">{DELETE_DOES_NOT_REFUND_QUOTA}</p>
      <p className="text-sm text-muted-foreground">
        Com o Premium ({PREMIUM_PRICE}), vagas e conversas são sem limite e você aparece primeiro
        nas buscas.{" "}
        <Link to="/plano" className="font-bold text-foreground underline">
          Ver planos
        </Link>
      </p>
    </section>
  );
}
