import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, Check, Crown, HardHat, Minus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckoutButton } from "@/components/CheckoutButton";
import { useAuth } from "@/lib/auth";
import { rememberDestination } from "@/lib/after-login";
import {
  ANNUAL_PER_MONTH,
  ANNUAL_PRICE,
  ANNUAL_SAVING,
  DELETE_DOES_NOT_REFUND_QUOTA,
  FREE_CHATS_PER_MONTH,
  FREE_JOBS_PER_MONTH,
  FREE_PHOTOS_PER_POST,
  PREMIUM_MONTHLY,
  PREMIUM_PHOTOS_PER_POST,
  PREMIUM_PRICE,
  URGENT_PRICE,
  getPlanUsage,
} from "@/lib/plans";

export const Route = createFileRoute("/plano")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Plano Grátis e Premium — Beecos" },
      {
        name: "description",
        content: `Compare o plano Grátis e o Premium (${PREMIUM_PRICE}) do Beecos: vagas, conversas, fotos e destaque.`,
      },
    ],
  }),
  component: PlanPage,
});

type Audience = "trabalha" | "contrata";

const AUDIENCE_COPY: Record<
  Audience,
  { label: string; hint: string; title: string; benefits: string[] }
> = {
  trabalha: {
    label: "Para quem trabalha",
    hint: "prestadores",
    title: "Apareça primeiro e receba mais pedidos",
    benefits: [
      "Aparece primeiro nas buscas e na home, com selo Premium",
      `Até ${PREMIUM_PHOTOS_PER_POST} fotos em cada anúncio para mostrar seu trabalho`,
      "Conversas novas sem limite para demonstrar interesse",
      "Avisos de vagas até 50 km, escolhendo as profissões",
      "Destaque na lista, blog e canal para construir reputação",
    ],
  },
  contrata: {
    label: "Para quem contrata",
    hint: "clientes",
    title: "Publique sem travar no limite do mês",
    benefits: [
      "Vagas de contratação sem limite",
      `Até ${PREMIUM_PHOTOS_PER_POST} fotos em cada vaga para mostrar o serviço ou o local`,
      "Selo Urgente incluído, sem pagar por vaga",
      "Fila de espera e troca de quem negocia",
      "Conversas novas sem limite para falar com profissionais",
    ],
  },
};

type Cell = string | boolean;
const ROWS: { label: string; free: Cell; premium: Cell }[] = [
  {
    label: "Vagas de contratação publicadas",
    free: `${FREE_JOBS_PER_MONTH} por mês`,
    premium: "Sem limite",
  },
  { label: "Anúncios de disponibilidade", free: "Sem limite", premium: "Sem limite" },
  {
    label: "Novas conversas iniciadas",
    free: `${FREE_CHATS_PER_MONTH} por mês`,
    premium: "Sem limite",
  },
  {
    label: "Fotos em cada vaga ou anúncio",
    free: `Até ${FREE_PHOTOS_PER_POST}`,
    premium: `Até ${PREMIUM_PHOTOS_PER_POST}`,
  },
  { label: "Aparece primeiro nas buscas e na home", free: false, premium: true },
  { label: "Selo Premium no perfil e nos anúncios", free: false, premium: true },
  { label: "Destaque na lista", free: false, premium: true },
  { label: "Avisos de vagas perto de você", free: "Até 20 km", premium: "Até 50 km" },
  { label: "Escolher de quais profissões receber avisos", free: false, premium: true },
  { label: "Pausar ou desligar os avisos", free: true, premium: true },
  { label: "Selo Urgente na vaga", free: `${URGENT_PRICE} por vaga`, premium: "Incluído" },
  { label: "Fila de espera e trocar quem negocia", free: false, premium: true },
  { label: "Escrever no blog (com aprovação)", free: false, premium: true },
  { label: "Criar canal", free: false, premium: true },
  { label: "Sem anúncios", free: false, premium: true },
  { label: "Chat, avaliações e negociação", free: true, premium: true },
];

function Mark({ value }: { value: Cell }) {
  if (typeof value === "string") return <span className="font-semibold">{value}</span>;
  return value ? (
    <>
      <Check className="mx-auto h-5 w-5" aria-hidden="true" />
      <span className="sr-only">Incluído</span>
    </>
  ) : (
    <>
      <Minus className="mx-auto h-5 w-5 text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">Não incluído</span>
    </>
  );
}

function PlanPage() {
  const { userId } = useAuth();
  const navigate = useNavigate();
  const [audience, setAudience] = useState<Audience>("trabalha");
  const { data: usage } = useQuery({
    queryKey: ["plan", userId],
    queryFn: () => getPlanUsage(userId!),
    enabled: !!userId,
    // quem acabou de pagar volta para esta tela: atualiza sozinho ao voltar
    refetchOnWindowFocus: true,
  });
  const selected = AUDIENCE_COPY[audience];

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="inline-flex items-center gap-1.5 rounded border-2 border-foreground bg-accent px-2 py-0.5 text-xs font-bold uppercase">
          <Crown className="h-3.5 w-3.5" aria-hidden="true" /> Planos do Beecos
        </p>
        <h1 className="text-3xl">Grátis ou Premium</h1>
        <p className="text-muted-foreground">
          Dá para usar o Beecos de graça. O Premium tira os limites, mostra mais do seu trabalho e
          te põe na frente.
        </p>
      </header>

      <section className="block-card space-y-4 p-4 sm:p-5" aria-label="Vantagens do Premium">
        <div
          role="tablist"
          aria-label="Para quem é o Premium"
          className="grid grid-cols-2 overflow-hidden rounded-xl border-2 border-foreground bg-card"
        >
          {(Object.keys(AUDIENCE_COPY) as Audience[]).map((key) => {
            const item = AUDIENCE_COPY[key];
            const Icon = key === "trabalha" ? HardHat : Briefcase;
            const on = audience === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setAudience(key)}
                className={
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-2 py-2 text-center font-bold leading-tight transition-colors " +
                  (on ? "bg-foreground text-primary dark:text-background" : "hover:bg-muted")
                }
              >
                <span className="flex items-center gap-1.5">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </span>
                <span className="text-xs font-semibold opacity-75">{item.hint}</span>
              </button>
            );
          })}
        </div>

        <div role="tabpanel" className="space-y-3">
          <h2 className="text-xl leading-tight">{selected.title}</h2>
          <ul className="space-y-2">
            {selected.benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2 text-sm sm:text-base">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-foreground bg-primary text-primary-foreground">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
          <p className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold">
            No Grátis: {FREE_JOBS_PER_MONTH} vagas e {FREE_CHATS_PER_MONTH} conversas novas por mês,
            até {FREE_PHOTOS_PER_POST} fotos por anúncio. Os limites zeram dia 1º.{" "}
            {DELETE_DOES_NOT_REFUND_QUOTA}
          </p>
        </div>
      </section>

      <div className="block-card overflow-hidden">
        <table className="w-full text-sm">
          <caption className="sr-only">Comparativo entre os planos Grátis e Premium</caption>
          <thead>
            <tr className="border-b-2 border-foreground text-left">
              <th scope="col" className="p-3">
                Recurso
              </th>
              <th scope="col" className="w-24 p-3 text-center">
                Grátis
              </th>
              <th scope="col" className="w-28 bg-primary p-3 text-center text-primary-foreground">
                <Crown className="mr-1 inline h-4 w-4" aria-hidden="true" />
                Premium
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label} className="border-b border-border last:border-0">
                <th scope="row" className="p-3 text-left font-semibold">
                  {r.label}
                </th>
                <td className="p-3 text-center">
                  <Mark value={r.free} />
                </td>
                <td className="bg-accent p-3 text-center">
                  <Mark value={r.premium} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="block-card space-y-3 p-5">
        <p className="font-display text-xl">Premium</p>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-lg border-2 border-foreground bg-card p-3">
            <p className="text-sm font-bold">Mensal</p>
            <p className="font-display text-xl leading-tight">{PREMIUM_MONTHLY}</p>
            <p className="text-xs text-muted-foreground">por mês</p>
          </div>
          <div className="relative rounded-lg border-2 border-foreground bg-accent p-3">
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border-2 border-foreground bg-primary px-1.5 text-[11px] font-bold uppercase text-primary-foreground">
              Economize {ANNUAL_SAVING}
            </span>
            <p className="text-sm font-bold">Anual</p>
            <p className="font-display text-xl leading-tight">{ANNUAL_PRICE}</p>
            <p className="text-xs text-muted-foreground">≈ {ANNUAL_PER_MONTH} por mês</p>
          </div>
        </div>
        <div className="space-y-1 text-sm text-muted-foreground">
          <p>
            Pague com Pix, boleto ou cartão. O anual é um pagamento único que vale 12 meses e não
            renova sozinho.
          </p>
          <p>
            No mensal, cancele quando quiser em Meu perfil; o Premium continua até o fim do período
            já pago.
          </p>
          <p>Você pode desistir em até 7 dias da primeira cobrança e receber o valor de volta.</p>
        </div>
        {usage?.premium ? (
          <p
            role="status"
            className="rounded border-2 border-foreground p-2 text-center text-sm font-bold"
          >
            Você já é Premium
            {usage.activeUntil
              ? ` até ${new Date(usage.activeUntil).toLocaleDateString("pt-BR")}`
              : ""}
            .
          </p>
        ) : userId ? (
          <div className="space-y-2">
            <CheckoutButton kind="annual" className="w-full">
              Quero o plano anual · {ANNUAL_PRICE}
            </CheckoutButton>
            <CheckoutButton kind="premium" variant="outline" className="w-full">
              Prefiro pagar por mês · {PREMIUM_MONTHLY}
            </CheckoutButton>
          </div>
        ) : (
          <Button
            className="w-full"
            onClick={() => {
              rememberDestination("/plano");
              void navigate({ to: "/auth" });
            }}
          >
            Entrar para ser Premium
          </Button>
        )}
        <p className="rounded-lg border-2 border-dashed border-foreground/40 bg-muted/50 p-3 text-center text-sm">
          <Users className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
          Não quer assinar? Traga 5 prestadores e ganhe 1 mês de Premium.
          {userId && (
            <>
              {" "}
              <Link to="/perfil" search={{ secao: "indique" }} className="font-bold underline">
                Ver meu convite
              </Link>
            </>
          )}
        </p>
        <p className="text-center text-xs text-muted-foreground">
          Os limites do plano Grátis zeram todo mês. Quem publicou antes continua publicado.
        </p>
      </section>

      <p className="text-center text-sm">
        <Link
          to="/vagas"
          search={{ q: undefined, tipo: "trabalhadores" }}
          className="font-bold underline"
        >
          Ver profissionais
        </Link>
      </p>
    </div>
  );
}
