import { AdSlot } from "@/components/AdSlot";
import { HomeBanner } from "@/components/HomeBanner";
import { BANNER_SIZES, FIRST_BANNER, webpBase } from "@/lib/home-banner";
import { HomeProfessionals } from "@/components/HomeProfessionals";
import { ShareProviderInvite } from "@/components/ShareQuickPost";
import { SocialStaticBar } from "@/components/SocialButtons";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bike,
  Crown,
  Droplets,
  HardHat,
  HeartPulse,
  Newspaper,
  Scissors,
  Search,
  Sparkles,
  Truck,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { TOPICS } from "@/lib/discovery";
import { FREE_PHOTOS_PER_POST, PREMIUM_PHOTOS_PER_POST, PREMIUM_PRICE } from "@/lib/plans";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    // a foto principal da home começa a baixar junto com a página (maior item da primeira tela)
    links: [
      {
        rel: "preload",
        as: "image",
        type: "image/webp",
        imageSrcSet: `${webpBase(FIRST_BANNER)}-640.webp 640w, ${webpBase(FIRST_BANNER)}.webp 1200w`,
        imageSizes: BANNER_SIZES,
        fetchPriority: "high",
      } as Record<string, string>,
    ],
    meta: [
      { title: "Beecos: serviços e profissionais perto de você" },
      {
        name: "description",
        content:
          "Encontre pedreiro, encanador, diarista e mais perto de você. Converse direto pelo chat, sem intermediário. Comece grátis.",
      },
      { property: "og:title", content: "Beecos: serviços e profissionais perto de você" },
      {
        property: "og:description",
        content:
          "Encontre pedreiro, encanador, diarista e mais perto de você. Converse direto pelo chat, sem intermediário. Comece grátis.",
      },
    ],
  }),
  component: Index,
});

const TOPIC_ICON = {
  hardhat: HardHat,
  zap: Zap,
  droplets: Droplets,
  sparkles: Sparkles,
  truck: Truck,
  heart: HeartPulse,
  scissors: Scissors,
  bike: Bike,
} as const;

const STEPS = [
  { title: "Publique ou procure", text: "Conte o que precisa ou o que você sabe fazer." },
  { title: "Converse e escolha", text: "Quem contrata escolhe o prestador, e ele aceita." },
  { title: "Conclua e avalie", text: "Terminou o serviço, os dois se avaliam." },
] as const;

function Index() {
  const { userId } = useAuth();
  return (
    <div className="mx-auto max-w-3xl space-y-6 lg:max-w-4xl">
      {/* Primeira dobra: banner de identificação + duas ações grandes.
          Quem não tem conta cai na vaga rápida (sem cadastro); quem já
          entrou publica direto. */}
      <HomeBanner />
      <section aria-label="Começar" className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Button asChild size="lg" className="h-14 border text-base font-bold sm:text-lg">
            {userId ? (
              <Link to="/publicar" search={{ tipo: "trabalhar" }}>
                <HardHat aria-hidden="true" /> Divulgar meu serviço
              </Link>
            ) : (
              <Link to="/vaga-rapida" search={{ tipo: "prestador" }}>
                <HardHat aria-hidden="true" /> Divulgar meu serviço
              </Link>
            )}
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-14 text-base font-bold sm:text-lg"
          >
            {userId ? (
              <Link to="/publicar" search={{ tipo: "contratar" }}>
                <Search aria-hidden="true" /> Preciso de um profissional
              </Link>
            ) : (
              <Link to="/vaga-rapida" search={{ tipo: "cliente" }}>
                <Search aria-hidden="true" /> Preciso de um profissional
              </Link>
            )}
          </Button>
        </div>
        {!userId && (
          <p className="text-center text-sm text-muted-foreground">
            Sem cadastro para começar · grátis
          </p>
        )}
      </section>

      {/* Atalhos por assunto logo depois das ações principais: quem já
          sabe o que precisa toca direto, sem rolar a página toda. */}
      <section aria-label="O que você precisa?" className="space-y-2">
        <h2 className="text-base font-bold">O que você precisa?</h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TOPICS.map((t) => {
            const Icon = TOPIC_ICON[t.icon];
            return (
              <Link
                key={t.label}
                to="/vagas"
                search={{ q: t.q, tipo: "trabalhadores" }}
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-foreground bg-card px-3.5 text-sm font-bold transition-[background-color,box-shadow,transform] duration-150 hover:bg-foreground/[0.07] hover:shadow-[inset_0_1px_3px_rgba(0,0,0,0.18)] active:scale-95"
              >
                <Icon className="h-4 w-4" aria-hidden="true" /> {t.label}
              </Link>
            );
          })}
        </div>
      </section>

      {/* profissionais reais logo depois das ações: quem quer contratar
          vê quem está disponível sem precisar procurar a aba certa */}
      <HomeProfessionals />

      {/* Indicar e seguir só depois da prova (profissionais reais):
          a primeira dobra fica com dois pedidos, não três. */}
      <section aria-label="Indicar e seguir o Beecos" className="space-y-3">
        <ShareProviderInvite content="home" variant="button" />
        <SocialStaticBar />
      </section>

      <AdSlot placement="home" />

      {!userId && (
        <section aria-label="Como funciona" className="space-y-3">
          <h2 className="text-xl">Como funciona</h2>
          <ol className="grid gap-3 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-foreground font-display text-background">
                  {i + 1}
                </span>
                <div>
                  <p className="font-bold leading-tight">{s.title}</p>
                  <p className="text-sm text-muted-foreground">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-label="Comunidades e blog" className="grid gap-3 sm:grid-cols-2">
        <Link
          to="/comunidade"
          search={{ grupo: undefined }}
          className="block-card flex items-center gap-3 bg-accent p-4"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-primary">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-display leading-tight">Comunidades por profissão</span>
            <span className="block text-sm text-muted-foreground">
              Grupos de pedreiros, eletricistas, diaristas e outros.
            </span>
          </span>
        </Link>
        <Link
          to="/blog"
          search={{ assunto: undefined }}
          className="block-card flex items-center gap-3 p-4"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-primary">
            <Newspaper className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-display leading-tight">Blog do Beecos</span>
            <span className="block text-sm text-muted-foreground">
              Dicas de quem faz, no dia a dia do serviço.
            </span>
          </span>
        </Link>
      </section>

      <section className="block-card overflow-hidden" aria-label="Planos do Beecos">
        <div className="flex items-start gap-3 bg-accent p-4 sm:p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-primary text-primary-foreground">
            <Crown className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wide">Grátis ou Premium</p>
            <h2 className="text-xl leading-tight">Mostre seu trabalho e apareça primeiro</h2>
            <p className="text-sm text-muted-foreground">
              No Grátis, até {FREE_PHOTOS_PER_POST} fotos por anúncio. No Premium, até{" "}
              {PREMIUM_PHOTOS_PER_POST}, vagas e conversas sem limite e primeiro nas buscas —{" "}
              {PREMIUM_PRICE}.
            </p>
            <Link to="/plano" className="inline-block pt-1 text-sm font-bold underline">
              Comparar os planos →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
