import { AdSlot } from "@/components/AdSlot";
import { HomeBanner } from "@/components/HomeBanner";
import { BANNER_SIZES, FIRST_BANNER, webpBase } from "@/lib/home-banner";
import { HomeProfessionals } from "@/components/HomeProfessionals";
import { ShareProviderInvite } from "@/components/ShareQuickPost";
import { SocialStaticBar } from "@/components/SocialButtons";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bike,
  Briefcase,
  Crown,
  Droplets,
  HardHat,
  HeartPulse,
  MessageCircle,
  Plus,
  Scissors,
  Sparkles,
  Star,
  Newspaper,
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

const FIND = [
  {
    icon: Users,
    title: "Profissionais",
    text: "Profissionais disponíveis perto de você, prontos para trabalhar.",
    link: { to: "/vagas", search: { q: undefined, tipo: "trabalhadores" } },
  },
  {
    icon: Briefcase,
    title: "Vagas",
    text: "Gente precisando de ajuda hoje, perto de você.",
    link: { to: "/vagas", search: { q: undefined, tipo: "trabalhadores" } },
  },
  {
    icon: MessageCircle,
    title: "Chat direto",
    text: "Combine preço e horário sem intermediário.",
    link: { to: "/conversas" },
  },
  {
    icon: Star,
    title: "Avaliações",
    text: "Só quem concluiu um serviço pode avaliar.",
    link: { to: "/ajuda", hash: "avaliacoes" },
  },
] as const;

const STEPS = [
  { title: "Publique ou procure", text: "Conte o que precisa ou o que você sabe fazer." },
  { title: "Converse e escolha", text: "Quem contrata escolhe o prestador, e ele aceita." },
  { title: "Conclua e avalie", text: "Terminou o serviço, os dois se avaliam." },
] as const;

function Index() {
  const { userId } = useAuth();
  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr] lg:items-start">
        <div className="space-y-8">
          <HomeBanner />
          <section className="block-card overflow-hidden">
            <div className="p-5">
              <p className="mb-2 inline-block rounded border-2 border-foreground bg-accent px-2 py-0.5 text-xs font-bold uppercase">
                Oportunidades perto de você
              </p>
              <h1 className="text-4xl leading-[0.95]">
                Precisou? Achou.
                <br />
                <span className="bg-primary px-1">Combinou? Fechou.</span>
              </h1>
              <p className="mt-3 text-muted-foreground">
                Encontre serviços, profissionais e oportunidades perto de você. Combine tudo direto
                pelo chat.
              </p>
              <div className="mt-4 grid gap-2">
                {!userId && (
                  <div className="hazard-stripe rounded-lg border border-foreground p-1">
                    <Button asChild size="lg" className="w-full border">
                      <Link to="/vaga-rapida">
                        <Zap /> Sem conta? Publique uma vaga rápida
                      </Link>
                    </Button>
                  </div>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button
                    asChild
                    size="lg"
                    variant={userId ? "default" : "outline"}
                    className={userId ? "w-full border" : "w-full"}
                  >
                    <Link to="/publicar" search={{ tipo: "contratar" }}>
                      <Plus /> Quero contratar
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="w-full">
                    <Link to="/publicar" search={{ tipo: "trabalhar" }}>
                      Quero trabalhar
                    </Link>
                  </Button>
                </div>
              </div>
              {!userId && (
                <p className="mt-2 text-center text-sm text-muted-foreground">
                  Sem cadastro · sua vaga aparece na hora
                </p>
              )}
              <div className="mt-3">
                <ShareProviderInvite content="home" variant="button" />
              </div>
              <SocialStaticBar />
            </div>
            <div className="hazard-stripe h-2.5" />
          </section>
          {/* profissionais reais logo depois do bloco principal: quem quer
              contratar vê quem está disponível sem achar a aba "Profissionais" */}
          <HomeProfessionals />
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
        <div className="space-y-8">
          <AdSlot placement="home" />
          {!userId && (
            <section className="space-y-3">
              <h2 className="text-xl">Como funciona</h2>
              <ol className="space-y-2">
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

          <section className="space-y-3">
            <h2 className="text-xl">Procure por assunto</h2>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => {
                const Icon = TOPIC_ICON[t.icon];
                return (
                  <Link
                    key={t.label}
                    to="/vagas"
                    search={{ q: t.q, tipo: "trabalhadores" }}
                    className="flex min-h-10 items-center gap-1.5 rounded-full border-2 border-foreground bg-card px-3 text-sm font-bold transition-[background-color,box-shadow,transform] duration-150 hover:bg-foreground/[0.07] hover:shadow-[inset_0_1px_3px_rgba(0,0,0,0.18)] active:scale-95"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" /> {t.label}
                  </Link>
                );
              })}
            </div>

            <Link
              to="/comunidade"
              search={{ grupo: undefined }}
              className="block-card flex items-start gap-3 bg-accent p-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-primary">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-display">
                  Comunidades por profissão
                </p>
                <p className="text-sm text-muted-foreground">
                  Grupos de pedreiros, eletricistas, diaristas e outros, com as vagas de cada área.
                </p>
              </div>
            </Link>

            <Link
              to="/blog"
              search={{ assunto: undefined }}
              className="block-card flex items-start gap-3 p-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-primary">
                <Newspaper className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-display">Blog do Beecos</p>
                <p className="text-sm text-muted-foreground">
                  Dicas de quem faz: profissionais contando o que aprenderam no dia a dia.
                </p>
              </div>
            </Link>
          </section>
        </div>
      </div>
      {
        <section className="space-y-3">
          <h2 className="text-xl">O que você encontra aqui</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {FIND.map(({ icon: Icon, title, text, link }) => (
              <Link
                key={title}
                {...link}
                className="block-card group block space-y-1 p-3 transition-[background-color,box-shadow,transform] duration-150 hover:bg-foreground/[0.04] active:scale-[0.98]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-foreground bg-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="flex items-center gap-1 text-base">
                  {title}
                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </h3>
                <p className="text-sm leading-snug text-muted-foreground">{text}</p>
              </Link>
            ))}
          </div>
        </section>
      }
    </div>
  );
}
