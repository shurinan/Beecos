import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { openPostEditor } from "@/lib/post-editor";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/lib/catalog";
import {
  type Badge,
  interestBadge,
  isOpen,
  type MyInterest,
  type MyPost,
  postBadges,
  useMyJobs,
} from "@/lib/my-jobs";
import { postParams, profileParam } from "@/lib/urls";
import { useQuery } from "@tanstack/react-query";
import { getPlanUsage } from "@/lib/plans";
import { PlanUsageCard } from "@/components/PlanUsageCard";
import { ShareProviderInvite } from "@/components/ShareQuickPost";

/** Valores antigos mantidos: links já compartilhados (?aba=…) continuam valendo. */
type Aba = "contratei" | "trabalhar";

export const Route = createFileRoute("/_authenticated/minhas-vagas")({
  staticData: { sitemap: false },
  validateSearch: (q: Record<string, unknown>): { aba: Aba } => ({
    aba: q["aba"] === "trabalhar" ? "trabalhar" : "contratei",
  }),
  head: () => ({
    meta: [
      { title: "Minhas vagas — Beecos" },
      {
        name: "description",
        content: "O que você publicou e as vagas em que demonstrou interesse.",
      },
    ],
  }),
  component: MinhasVagas,
});

const TONE: Record<Badge["tone"], string> = {
  yellow: "bg-primary text-primary-foreground",
  green: "bg-[oklch(0.9_0.08_150)] text-[oklch(0.25_0.06_150)]",
  blue: "bg-[oklch(0.9_0.05_255)] text-[oklch(0.28_0.08_255)]",
  gray: "bg-muted text-foreground",
};

function Pill({ b }: { b: Badge }) {
  return (
    <span
      className={`inline-block rounded-full border-[1.5px] border-foreground px-2 py-px text-xs font-bold ${TONE[b.tone]}`}
    >
      {b.text}
    </span>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 mt-5 font-sans text-xs font-bold uppercase tracking-wider text-muted-foreground">
      {children}
    </h2>
  );
}

function metaLine(parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(" · ");
}

/** Título, resumo curto e situação — sem botão escondido no cartão inteiro. */
function CardHead({ title, meta, badges }: { title: string; meta: string; badges: Badge[] }) {
  return (
    <div className="min-w-0">
      <p className="truncate font-bold">{title}</p>
      <p className="truncate text-sm text-muted-foreground">{meta}</p>
      {badges.length > 0 && (
        <p className="mt-1.5 flex flex-wrap gap-1">
          {badges.map((b) => (
            <Pill key={b.text} b={b} />
          ))}
        </p>
      )}
    </div>
  );
}

/** Publicação minha: um botão principal; editar/ver ficam como links pequenos. */
function MyPostCard({ p, profession }: { p: MyPost; profession: string | undefined }) {
  const mainLabel =
    p.kind === "available"
      ? `Ver quem quer contratar${p.interested > 0 ? ` (${p.interested})` : ""}`
      : `Ver quem se interessou${p.interested > 0 ? ` (${p.interested})` : ""}`;
  return (
    <li className="block-card space-y-3 p-3">
      <CardHead
        title={p.title}
        meta={metaLine([
          profession,
          p.city,
          p.kind === "available" ? "Disponível" : p.price || "a combinar",
        ])}
        badges={postBadges(p)}
      />
      <Button asChild className="w-full">
        <Link to="/vagas/$profissao/$codigo/interessados" params={postParams(p)}>
          {mainLabel}
        </Link>
      </Button>
      <p className="flex justify-center gap-4 text-sm font-bold">
        <button type="button" className="underline" onClick={() => openPostEditor(p.id)}>
          Editar
        </button>
        <Link to="/vagas/$profissao/$codigo" params={postParams(p)} className="underline">
          Ver como os outros veem
        </Link>
      </p>
    </li>
  );
}

/** Vaga de outra pessoa: a ação principal é conversar. */
function InterestCard({ i, profession }: { i: MyInterest; profession: string | undefined }) {
  const owner = i.owner.full_name || "Quem publicou";
  return (
    <li className="block-card space-y-3 p-3">
      <CardHead
        title={i.post.title}
        meta={metaLine([owner, profession, i.post.city, i.post.price || "a combinar"])}
        badges={[interestBadge(i)]}
      />
      <Button asChild className="w-full">
        <Link
          to="/conversas/$slug"
          params={{ slug: profileParam({ id: i.owner.id, slug: i.owner.slug }) }}
        >
          Conversar
        </Link>
      </Button>
      <p className="text-center text-sm font-bold">
        <Link to="/vagas/$profissao/$codigo" params={postParams(i.post)} className="underline">
          Ver a vaga
        </Link>
      </p>
    </li>
  );
}

function Empty({ text, cta, onCta }: { text: string; cta: string; onCta: () => void }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-foreground/40 p-4 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      <Button type="button" className="mt-3 w-full sm:w-auto" onClick={onCta}>
        <Plus /> {cta}
      </Button>
    </div>
  );
}

function MinhasVagas() {
  const { userId } = Route.useRouteContext();
  const { aba } = Route.useSearch();
  const navigate = useNavigate();
  const { data: catalog } = useCatalog();
  const { data, isLoading, isError, refetch } = useMyJobs(userId);
  const { data: usage } = useQuery({
    queryKey: ["plan", userId],
    queryFn: () => getPlanUsage(userId),
  });
  const prof = (id: string | null) => (id ? catalog?.professions.get(id)?.name : undefined);
  const publish = (tipo: "contratar" | "trabalhar") =>
    void navigate({ to: "/publicar", search: { tipo } });

  const tabs: { id: Aba; label: string }[] = [
    { id: "contratei", label: "Publiquei" },
    { id: "trabalhar", label: "Me interessei" },
  ];

  const openJobs = data?.jobs.filter((p) => isOpen(p)) ?? [];
  const doneJobs = data?.jobs.filter((p) => !isOpen(p)) ?? [];

  return (
    <div className="space-y-3">
      <h1 className="text-3xl">Minhas vagas</h1>
      <div
        role="tablist"
        aria-label="Minhas vagas"
        className="flex overflow-hidden rounded-xl border-2 border-foreground bg-card"
      >
        {tabs.map((t) => {
          const on = aba === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() =>
                void navigate({ to: "/minhas-vagas", search: { aba: t.id }, replace: true })
              }
              className={`min-h-11 flex-1 px-2 py-2 text-center font-bold leading-tight ${on ? "bg-foreground text-primary dark:text-background" : ""}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {isLoading && <p className="py-8 text-center text-muted-foreground">Carregando…</p>}
      {isError && (
        <div className="block-card space-y-3 p-5 text-center">
          <p className="font-semibold">Não foi possível carregar as suas vagas.</p>
          <Button onClick={() => refetch()}>Tentar de novo</Button>
        </div>
      )}

      {data && aba === "contratei" && (
        <div role="tabpanel">
          {data.jobs.length === 0 && data.ads.length === 0 ? (
            <div className="mt-4 space-y-3">
              <Empty
                text="Você ainda não publicou nada."
                cta="Contratar um profissional"
                onCta={() => publish("contratar")}
              />
              <p className="text-center text-sm font-bold">
                <button type="button" className="underline" onClick={() => publish("trabalhar")}>
                  Ou oferecer um serviço
                </button>
              </p>
            </div>
          ) : (
            <>
              {data.jobs.length > 0 && (
                <>
                  {openJobs.length > 0 && <Label>Abertas · {openJobs.length}</Label>}
                  <ul className="space-y-2.5">
                    {openJobs.map((p) => (
                      <MyPostCard key={p.id} p={p} profession={prof(p.profession_id)} />
                    ))}
                  </ul>
                  {doneJobs.length > 0 && <Label>Encerradas · {doneJobs.length}</Label>}
                  <ul className="space-y-2.5">
                    {doneJobs.map((p) => (
                      <MyPostCard key={p.id} p={p} profession={prof(p.profession_id)} />
                    ))}
                  </ul>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4 w-full"
                    onClick={() => publish("contratar")}
                  >
                    <Plus /> Publicar outra vaga
                  </Button>
                </>
              )}
              <Label>Meus anúncios de serviço · {data.ads.length}</Label>
              {data.ads.length === 0 ? (
                <Empty
                  text="Anuncie que você está disponível para quem quer contratar."
                  cta="Oferecer um serviço"
                  onCta={() => publish("trabalhar")}
                />
              ) : (
                <>
                  <ul className="space-y-2.5">
                    {data.ads.map((p) => (
                      <MyPostCard key={p.id} p={p} profession={prof(p.profession_id)} />
                    ))}
                  </ul>
                  <p className="mt-3 text-center text-sm font-bold">
                    <button
                      type="button"
                      className="underline"
                      onClick={() => publish("trabalhar")}
                    >
                      Oferecer outro serviço
                    </button>
                  </p>
                </>
              )}
            </>
          )}
        </div>
      )}

      {data && aba === "trabalhar" && (
        <div role="tabpanel">
          {data.interests.length === 0 ? (
            <div className="mt-4 rounded-lg border-2 border-dashed border-foreground/40 p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Quando você tocar em “Tenho interesse” numa vaga, ela aparece aqui.
              </p>
              <Button asChild className="mt-3 w-full sm:w-auto">
                <Link to="/vagas" search={{ q: undefined, tipo: "vagas" }}>
                  Procurar vagas
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.interests.map((i) => (
                <InterestCard key={i.post.id} i={i} profession={prof(i.post.profession_id)} />
              ))}
            </ul>
          )}
        </div>
      )}

      {/* plano e convite no fim, sem disputar com as vagas */}
      <div className="space-y-4 pt-2">
        <PlanUsageCard usage={usage} />
        <ShareProviderInvite content="minhas-vagas" variant="button" />
      </div>
    </div>
  );
}
