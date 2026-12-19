import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Crown, Minus } from "lucide-react";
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
  // ?para=contrata abre na aba de quem contrata (links de contratação);
  // ?papel=cliente/prestador, o parâmetro de intenção usado no resto do site,
  // também cai na aba certa
  validateSearch: (q: Record<string, unknown>): { para?: "contrata" | "trabalha" } => {
    if (q["para"] === "contrata" || q["papel"] === "cliente") return { para: "contrata" };
    if (q["para"] === "trabalha" || q["papel"] === "prestador") return { para: "trabalha" };
    return {};
  },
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

/** Só os 3 benefícios que decidem; o resto está na tabela de comparação. */
const AUDIENCE_COPY: Record<Audience, { label: string; subtitle: string; benefits: string[] }> = {
  trabalha: {
    label: "Para quem trabalha",
    subtitle: "Para quem trabalha e quer mais cliente.",
    benefits: [
      "Aparece primeiro nas buscas e na home, com selo Premium",
      "Conversas novas sem limite para demonstrar interesse",
      `Até ${PREMIUM_PHOTOS_PER_POST} fotos em cada anúncio para mostrar seu trabalho`,
    ],
  },
  contrata: {
    label: "Para quem contrata",
    subtitle: "Para quem contrata sem travar no limite do mês.",
    benefits: [
      "Vagas de contratação sem limite",
      "Conversas novas sem limite para falar com profissionais",
      `Até ${PREMIUM_PHOTOS_PER_POST} fotos em cada vaga, com selo Urgente incluído`,
    ],
  },
};

type Cell = string | boolean;
/** Tabela enxuta: cada audiência vê só o que importa para ela, em linguagem simples. */
const ROWS: { label: string; free: Cell; premium: Cell; only?: Audience }[] = [
  {
    label: "Vagas para contratar",
    free: `${FREE_JOBS_PER_MONTH} por mês`,
    premium: "Sem limite",
  },
  {
    label: "Anúncios do seu serviço",
    free: "Sem limite",
    premium: "Sem limite",
    only: "trabalha",
  },
  {
    label: "Conversas novas com quem você ainda não falou",
    free: `${FREE_CHATS_PER_MONTH} por mês`,
    premium: "Sem limite",
  },
  {
    label: "Fotos em cada anúncio ou vaga",
    free: `Até ${FREE_PHOTOS_PER_POST}`,
    premium: `Até ${PREMIUM_PHOTOS_PER_POST}`,
  },
  {
    label: "Aparece primeiro nas buscas e na home, com selo Premium",
    free: false,
    premium: true,
    only: "trabalha",
  },
  {
    label: "Avisos de vagas perto de você",
    free: "Até 20 km",
    premium: "Até 50 km",
    only: "trabalha",
  },
  {
    label: "Escolher de quais profissões receber avisos",
    free: false,
    premium: true,
    only: "trabalha",
  },
  {
    label: "Selo Urgente na vaga",
    free: `${URGENT_PRICE} por vaga`,
    premium: "Incluído",
    only: "contrata",
  },
  {
    label: "Trocar quem está negociando na sua vaga (fila de espera)",
    free: false,
    premium: true,
    only: "contrata",
  },
  {
    label: "Canal para reunir as vagas da sua empresa",
    free: false,
    premium: true,
    only: "trabalha",
  },
  { label: "Escrever no blog (com aprovação)", free: false, premium: true, only: "trabalha" },
  { label: "Sem anúncios", free: false, premium: true },
];

const CANCEL_FAQ: { q: string; a: string }[] = [
  {
    q: "Como cancelo?",
    a: "Em Meu perfil › Plano e pagamento, quando quiser. O Premium continua até o fim do período já pago e não renova.",
  },
  {
    q: "Recebo o dinheiro de volta?",
    a: "Se desistir em até 7 dias da compra, sim: o valor volta e o Premium termina na hora. Depois disso, ele fica até o fim do período pago.",
  },
  {
    q: "O plano anual renova sozinho?",
    a: `Não. É um pagamento único de ${ANNUAL_PRICE} por 12 meses; quando acabar, você decide se assina de novo.`,
  },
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
  const { para } = Route.useSearch();
  const audience: Audience = para ?? "trabalha";
  const [compareOpen, setCompareOpen] = useState(false);
  const { data: usage } = useQuery({
    queryKey: ["plan", userId],
    queryFn: () => getPlanUsage(userId!),
    enabled: !!userId,
    // quem acabou de pagar volta para esta tela: atualiza sozinho ao voltar
    refetchOnWindowFocus: true,
  });
  const selected = AUDIENCE_COPY[audience];

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-3xl">Premium</h1>
        <p className="text-muted-foreground">{selected.subtitle}</p>
      </header>

      <div
        role="tablist"
        aria-label="Para quem é o Premium"
        className="grid grid-cols-2 overflow-hidden rounded-xl border-2 border-foreground bg-card"
      >
        {(Object.keys(AUDIENCE_COPY) as Audience[]).map((key) => {
          const item = AUDIENCE_COPY[key];
          const on = audience === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => void navigate({ to: "/plano", search: { para: key }, replace: true })}
              className={
                "min-h-11 px-2 py-2 text-center font-bold leading-tight transition-colors " +
                (on ? "bg-foreground text-primary dark:text-background" : "hover:bg-muted")
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <section className="block-card space-y-4 p-4 sm:p-5" aria-label="Vantagens do Premium">
        <ul role="tabpanel" className="space-y-2">
          {selected.benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2 text-sm sm:text-base">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-foreground bg-primary text-primary-foreground">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>{benefit}</span>
            </li>
          ))}
        </ul>

        <div>
          <p className="font-display text-3xl leading-tight">
            {PREMIUM_MONTHLY}
            <span className="text-base font-semibold text-muted-foreground">/mês</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Ou {ANNUAL_PRICE}/ano (≈ {ANNUAL_PER_MONTH} por mês, economize {ANNUAL_SAVING}).
          </p>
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
            <CheckoutButton kind="premium" size="lg" className="w-full">
              Assinar · {PREMIUM_PRICE}
            </CheckoutButton>
            <CheckoutButton kind="annual" variant="outline" className="w-full">
              Prefiro o anual · {ANNUAL_PRICE}
            </CheckoutButton>
          </div>
        ) : (
          <div className="space-y-2">
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                rememberDestination("/plano");
                void navigate({
                  to: "/auth",
                  search: { papel: audience === "contrata" ? "cliente" : "prestador" },
                });
              }}
            >
              Criar conta para ser Premium
            </Button>
            <button
              type="button"
              className="w-full py-2 text-sm font-semibold underline"
              onClick={() => {
                rememberDestination("/plano");
                void navigate({ to: "/auth" });
              }}
            >
              Já tenho conta
            </button>
          </div>
        )}
        <p className="text-center text-xs text-muted-foreground">
          Pix, boleto ou cartão. Cancele quando quiser; 7 dias para desistir e receber de volta. O
          anual é pagamento único de 12 meses e não renova sozinho.
        </p>
      </section>

      <p className="text-center text-sm text-muted-foreground">
        No grátis você já publica e conversa: {FREE_JOBS_PER_MONTH} vagas e {FREE_CHATS_PER_MONTH}{" "}
        conversas novas por mês, até {FREE_PHOTOS_PER_POST} fotos por anúncio.
      </p>

      <div className="text-center">
        <button
          type="button"
          aria-expanded={compareOpen}
          onClick={() => setCompareOpen((v) => !v)}
          className="inline-flex min-h-11 items-center gap-1 font-bold underline"
        >
          Comparar com o grátis
          <ChevronDown
            className={"h-4 w-4 transition-transform " + (compareOpen ? "rotate-180" : "")}
            aria-hidden="true"
          />
        </button>
      </div>

      {compareOpen && (
        <div className="space-y-3">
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
                  <th
                    scope="col"
                    className="w-28 bg-primary p-3 text-center text-primary-foreground"
                  >
                    <Crown className="mr-1 inline h-4 w-4" aria-hidden="true" />
                    Premium
                  </th>
                </tr>
              </thead>
              <tbody>
                {ROWS.filter((r) => !r.only || r.only === audience).map((r) => (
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
          <p className="text-center text-xs text-muted-foreground">
            Os limites do Grátis zeram dia 1º. {DELETE_DOES_NOT_REFUND_QUOTA} Quem publicou antes
            continua publicado.
          </p>
        </div>
      )}

      <section aria-label="Dúvidas sobre cancelar" className="space-y-2">
        <h2 className="text-lg">E se eu quiser cancelar?</h2>
        <ul className="space-y-2">
          {CANCEL_FAQ.map((f) => (
            <li key={f.q}>
              <details className="block-card p-3">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-sm text-muted-foreground">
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
