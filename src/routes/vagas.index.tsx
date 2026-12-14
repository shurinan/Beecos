import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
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
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Truck,
  Users,
  X,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PostCard, type PostWithAuthor } from "@/components/PostCard";
import { usePostDistances, useWorkArea } from "@/lib/geo";
import { usePostStats } from "@/lib/services-hooks";
import { AdSlot } from "@/components/AdSlot";
import { FEED_AD_AFTER, shouldShowFeedAd } from "@/lib/ads";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { parsePostCode } from "@/lib/post-code";
import { AREAS, areaClass, resolveArea, type AreaKey } from "@/lib/area-colors";
import type { PostKind } from "@/lib/data";
import {
  DISTANCE_OPTIONS,
  EMPTY_FILTERS,
  RATING_OPTIONS,
  filterByDistance,
  TOPICS,
  activeFilterCount,
  feedKindFromTipo,
  searchArgs,
  useDebounced,
  type FeedFilters,
} from "@/lib/discovery";

export const Route = createFileRoute("/vagas/")({
  staticData: { sitemap: true },
  validateSearch: (q: Record<string, unknown>) => ({
    q: typeof q["q"] === "string" ? (q["q"] as string) : undefined,
    tipo:
      q["tipo"] === "vagas"
        ? ("vagas" as const)
        : q["tipo"] === "trabalhadores"
          ? ("trabalhadores" as const)
          : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Vagas e trabalhadores — Beecos" },
      {
        name: "description",
        content:
          "Veja vagas de trabalho braçal e profissionais disponíveis na sua cidade. Negocie direto pelo chat.",
      },
      { property: "og:title", content: "Beecos — Vagas e trabalhadores na sua cidade" },
      {
        property: "og:description",
        content: "Veja vagas de trabalho braçal e profissionais disponíveis na sua cidade.",
      },
    ],
  }),
  component: Vagas,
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
  { icon: Briefcase, title: "Vagas", text: "Gente precisando de ajuda hoje, perto de você." },
  {
    icon: Users,
    title: "Trabalhadores",
    text: "Profissionais disponíveis, com habilidades e nível.",
  },
  { icon: MessageCircle, title: "Chat direto", text: "Combine preço e horário sem intermediário." },
  { icon: Star, title: "Avaliações", text: "Só quem concluiu um serviço pode avaliar." },
] as const;

const STEPS = [
  { title: "Publique ou procure", text: "Conte o que precisa ou o que você sabe fazer." },
  { title: "Converse e escolha", text: "Quem contrata escolhe o prestador, e ele aceita." },
  { title: "Conclua e avalie", text: "Terminou o serviço, os dois se avaliam." },
] as const;

function Vagas() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  // A aba vem do endereço: sem tipo (ou tipo=trabalhadores) abre em
  // Profissionais. Assim, tocar em "Vagas" no menu sempre volta para
  // Profissionais, mesmo se a pessoa já estiver nesta página na aba Vagas.
  const kind = feedKindFromTipo(search.tipo);
  const [filters, setFilters] = useState<FeedFilters>(() => ({
    ...EMPTY_FILTERS,
    q: search.q ?? "",
    kind,
  }));
  const activeFilters = useMemo(() => ({ ...filters, kind }), [filters, kind]);
  const [open, setOpen] = useState(false);
  const { userId, ready } = useAuth();
  const set = <K extends keyof FeedFilters>(k: K, v: FeedFilters[K]) =>
    setFilters((f) => ({ ...f, [k]: v }));

  const typed = useDebounced(activeFilters);
  const args = searchArgs(typed);
  const activeCount = activeFilterCount(activeFilters);

  const { data: posts, isLoading } = useQuery({
    queryKey: ["feed", args, !!userId],
    enabled: ready,
    queryFn: async () => {
      // 1) o banco filtra e ordena (premium primeiro); 2) busca os dados dos anúncios
      const found = await supabase.rpc("search_post_ids", args);
      if (found.error) throw found.error;
      const order = found.data ?? [];
      if (order.length === 0) return [] as PostWithAuthor[];
      const { data, error } = await supabase
        .from("posts")
        // quem não está logado não lê perfis (só quem tem conta), então não pede o autor
        .select(
          userId
            ? "*, professions(name, slug), services(name), post_photos(id, path, sort), profiles!posts_user_id_fkey(full_name, slug, avatar_path, profile_skills(skill, level))"
            : "*, professions(name, slug), services(name), post_photos(id, path, sort)",
        )
        .in(
          "id",
          order.map((o) => o.id),
        );
      if (error) throw error;
      const byId = new Map((data as unknown as PostWithAuthor[]).map((p) => [p.id, p] as const));
      const result: PostWithAuthor[] = [];
      for (const o of order) {
        const p = byId.get(o.id);
        if (p) result.push({ ...p, premium: o.premium });
      }
      return result;
    },
  });

  // quem digita o código de uma vaga (A3F9C1, #a3f9c1 ou o link) a encontra direto
  const code = parsePostCode(typed.q);
  const { data: byCode } = useQuery({
    queryKey: ["post-by-code", code, !!userId],
    enabled: ready && code !== null,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select(
          userId
            ? "*, professions(name, slug), services(name), post_photos(id, path, sort), profiles!posts_user_id_fkey(full_name, slug, avatar_path, profile_skills(skill, level))"
            : "*, professions(name, slug), services(name), post_photos(id, path, sort)",
        )
        .like("slug", `%-${code}`)
        .is("hidden_at", null)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as PostWithAuthor | null;
    },
  });
  const shown = useMemo(() => {
    if (!posts) return posts;
    if (!code || !byCode) return posts;
    return [byCode, ...posts.filter((p) => p.id !== byCode.id)];
  }, [posts, byCode, code]);

  const slots = usePostStats(shown?.map((p) => p.id));
  const distances = usePostDistances(userId, shown?.map((p) => p.id) ?? []);
  const { data: workArea, isSuccess: areaLoaded } = useWorkArea(userId);
  // filtro de distância: só quem informou onde atua (CEP) tem distância das vagas
  const [maxKm, setMaxKm] = useState<number | null>(null);
  // filtro por área: a cor da capa é a mesma do chip; seleção única
  const [areaFilter, setAreaFilter] = useState<AreaKey | null>(null);
  const near = filterByDistance(shown ?? [], distances, workArea ? maxKm : null);
  const visible = shown ? near.list : shown;
  const listed = areaFilter
    ? visible?.filter(
        (p) =>
          resolveArea(p.professions?.slug ?? p.professions?.name ?? p.title).key === areaFilter,
      )
    : visible;

  function scrollToResults() {
    // espera a página entrar no modo resultado antes de rolar
    requestAnimationFrame(() => {
      document.getElementById("resultados")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function pickTopic(q: string) {
    setFilters((f) => ({ ...f, q }));
    if (q) scrollToResults();
  }

  function clearAll() {
    setFilters({ ...EMPTY_FILTERS, kind });
    setAreaFilter(null);
    setMaxKm(null);
    setOpen(false);
  }

  // Modo resultado: com busca ou filtro aplicado, os cards sobem para logo
  // abaixo da barra de busca e os blocos de exploração (assuntos,
  // comunidades, faixa de publicar) recolhem para depois dos resultados.
  const hasSearch =
    filters.q.trim() !== "" || activeCount > 0 || areaFilter !== null || maxKm !== null;
  const resultMode = hasSearch;
  const term = filters.q.trim();
  const noun = kind === "job" ? ["vaga", "vagas"] : ["profissional", "profissionais"];
  const countLabel = isLoading
    ? "Buscando…"
    : listed
      ? `${listed.length} ${listed.length === 1 ? noun[0] : noun[1]}${
          listed.length === 1 ? " encontrado" : " encontrados"
        }${term ? ` para "${term}"` : ""}`
      : "";

  const explorar = (
    <section className="space-y-3">
      <h2 className="text-xl">Procure por assunto</h2>
      <div className="flex flex-wrap gap-2">
        {TOPICS.map((t) => {
          const Icon = TOPIC_ICON[t.icon];
          const on = filters.q.trim().toLowerCase() === t.q;
          return (
            <button
              key={t.label}
              type="button"
              onClick={() => pickTopic(on ? "" : t.q)}
              aria-pressed={on}
              className={
                "flex min-h-10 items-center gap-1.5 rounded-full border-2 border-foreground px-3 text-sm font-bold transition-[background-color,box-shadow,transform] duration-150 hover:bg-foreground/[0.07] hover:shadow-[inset_0_1px_3px_rgba(0,0,0,0.18)] active:scale-95 " +
                (on ? "bg-foreground text-background" : "bg-card")
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {t.label}
            </button>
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
    </section>
  );

  const publicar = (
    <div className="space-y-2">
      <Link
        to="/publicar"
        search={{ tipo: kind === "job" ? "contratar" : "trabalhar" }}
        className="flex items-center justify-between gap-3 rounded-lg border-2 border-dashed border-foreground/50 px-3 py-2 text-sm font-semibold hover:bg-foreground/[0.05]"
      >
        {kind === "job"
          ? "Precisa de alguém? Publique uma vaga"
          : "Quer trabalhar? Publique que você está disponível"}
        <span className="flex items-center gap-1 font-bold">
          <Plus className="h-4 w-4" aria-hidden="true" /> Publicar
        </span>
      </Link>
      {!userId && kind === "job" && (
        <Link to="/vaga-rapida" className="block text-center text-sm font-bold underline">
          Sem conta? Publique uma vaga rápida, sem cadastro →
        </Link>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Vagas e trabalhadores</h1>

      {!resultMode && explorar}

      <section id="feed" className="scroll-mt-20 space-y-4">
        <div className="grid grid-cols-2 overflow-hidden rounded-lg border-2 border-foreground">
          {(["available", "job"] as PostKind[]).map((k) => (
            <button
              key={k}
              onClick={() =>
                void navigate({
                  search: (prev) => ({
                    ...prev,
                    tipo: k === "job" ? "vagas" : "trabalhadores",
                  }),
                  replace: true,
                })
              }
              className={
                (resultMode ? "min-h-9 py-1.5 " : "min-h-11 py-2.5 ") +
                "text-sm font-bold " +
                (kind === k ? "bg-foreground text-background" : "bg-background text-foreground")
              }
            >
              <span className="block">{k === "job" ? "Vagas" : "Profissionais"}</span>
              {!resultMode && (
                <span className="block text-xs font-normal opacity-80">
                  {k === "job" ? "quem precisa de serviço" : "disponíveis para contratar"}
                </span>
              )}
            </button>
          ))}
        </div>

        {!resultMode && publicar}

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            scrollToResults();
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filters.q}
              onChange={(e) => set("q", e.target.value)}
              placeholder="Buscar: pedreiro, limpeza ou código da vaga"
              aria-label="Buscar"
              className="h-11 border-2 pl-9"
            />
          </div>
          <Button
            type="button"
            variant={open || activeCount > 0 ? "default" : "outline"}
            className="h-11 shrink-0"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <SlidersHorizontal /> Filtros
            {activeCount > 0 && (
              <span className="rounded-full bg-foreground px-1.5 text-xs text-background">
                {activeCount}
              </span>
            )}
          </Button>
        </form>

        {resultMode && (
          <div className="flex items-center justify-between gap-3" role="status">
            <p className="min-w-0 text-sm font-bold">{countLabel}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={clearAll}
            >
              <X /> Limpar
            </Button>
          </div>
        )}

        {open && (
          <div className="block-card space-y-3 p-4">
            <label className="block space-y-1 text-sm font-semibold">
              Cidade
              <Input
                value={filters.city}
                onChange={(e) => set("city", e.target.value)}
                placeholder="Ex: Osasco"
                className="h-11 border-2"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-sm font-semibold">
                Preço mínimo (R$)
                <Input
                  inputMode="decimal"
                  value={filters.minPrice}
                  onChange={(e) => set("minPrice", e.target.value)}
                  placeholder="0"
                  className="h-11 border-2"
                />
              </label>
              <label className="block space-y-1 text-sm font-semibold">
                Preço máximo (R$)
                <Input
                  inputMode="decimal"
                  value={filters.maxPrice}
                  onChange={(e) => set("maxPrice", e.target.value)}
                  placeholder="Sem limite"
                  className="h-11 border-2"
                />
              </label>
            </div>
            <label className="block space-y-1 text-sm font-semibold">
              Avaliação de quem publicou
              <select
                value={filters.minRating}
                onChange={(e) => set("minRating", e.target.value)}
                className="h-11 w-full rounded-md border-2 border-foreground bg-background px-3 font-normal"
              >
                {RATING_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={filters.onlyPremium}
                onChange={(e) => set("onlyPremium", e.target.checked)}
                className="h-5 w-5 accent-[var(--primary)]"
              />
              <Crown className="h-4 w-4" aria-hidden="true" /> Só perfis Premium
            </label>
            <p className="text-xs text-muted-foreground">
              Anúncios sem preço combinado ("a combinar") não aparecem quando você filtra por preço.
            </p>
            {hasSearch && (
              <Button type="button" variant="outline" size="sm" onClick={clearAll}>
                <X /> Limpar busca e filtros
              </Button>
            )}
          </div>
        )}

        {userId && workArea && (
          <div className="space-y-1">
            <p className="text-sm font-bold" id="distancia">
              Até quantos km de você?
            </p>
            <div
              className={
                resultMode
                  ? "flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  : "flex flex-wrap gap-2"
              }
              role="radiogroup"
              aria-labelledby="distancia"
            >
              {[null, ...DISTANCE_OPTIONS].map((km) => {
                const on = maxKm === km;
                return (
                  <button
                    key={km ?? "todas"}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setMaxKm(km)}
                    className={
                      "min-h-9 shrink-0 rounded-full border-2 border-foreground px-2.5 text-sm font-bold transition-transform active:scale-95 " +
                      (on ? "bg-foreground text-background" : "bg-card")
                    }
                  >
                    {km === null ? "Todas" : `${km} km`}
                  </button>
                );
              })}
            </div>
            {maxKm !== null && near.noLocation > 0 && (
              <p className="text-xs text-muted-foreground">
                {near.noLocation === 1
                  ? "1 publicação sem endereço não aparece com esse filtro."
                  : `${near.noLocation} publicações sem endereço não aparecem com esse filtro.`}
              </p>
            )}
          </div>
        )}

        {userId && areaLoaded && !workArea && !resultMode && (
          <Link
            to="/perfil"
            className="block-card flex items-center justify-between gap-3 p-3 text-sm font-semibold"
          >
            Informe o seu CEP para ver a distância das vagas
            <span className="font-bold underline">Informar →</span>
          </Link>
        )}

        <div className="space-y-2">
          {!resultMode && (
            <p className="text-sm text-muted-foreground">
              Cor = área: a cor da capa é a mesma do filtro abaixo. Toque para filtrar.
            </p>
          )}
          <div
            className={
              resultMode
                ? "flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                : "flex flex-wrap gap-2"
            }
            role="group"
            aria-label="Filtrar vagas por área"
          >
            <button
              type="button"
              onClick={() => setAreaFilter(null)}
              aria-pressed={areaFilter === null}
              className={
                "min-h-9 shrink-0 rounded-full border-2 border-foreground px-2.5 text-sm font-bold transition-transform active:scale-95 " +
                (areaFilter === null ? "bg-foreground text-background" : "bg-card")
              }
            >
              Todas
            </button>
            {AREAS.map((area) => {
              const on = areaFilter === area.key;
              const AreaIcon = area.Icon;
              return (
                <button
                  key={area.key}
                  type="button"
                  onClick={() => setAreaFilter(on ? null : area.key)}
                  aria-pressed={on}
                  className={
                    areaClass(area.key) +
                    " flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border-2 border-foreground px-2.5 text-sm font-bold transition-transform active:scale-95 " +
                    (on ? "bg-foreground text-background" : "bg-card")
                  }
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--area)]"
                    aria-hidden="true"
                  />
                  <AreaIcon className="h-4 w-4" aria-hidden="true" />
                  {area.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          id="resultados"
          className="scroll-mt-20 space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0"
        >
          {isLoading && (
            <p className="text-center text-muted-foreground lg:col-span-2">Carregando…</p>
          )}
          {listed?.length === 0 && (
            <div className="rounded-lg border-2 border-dashed border-foreground/40 p-8 text-center text-muted-foreground lg:col-span-2">
              {maxKm !== null && (shown?.length ?? 0) > 0 ? (
                <>
                  Nada até {maxKm} km de você.{" "}
                  <button
                    type="button"
                    className="font-bold underline"
                    onClick={() => setMaxKm(null)}
                  >
                    Ver todas
                  </button>
                </>
              ) : hasSearch ? (
                "Nada encontrado com esses filtros. Tente tirar algum."
              ) : (
                "Nada por aqui ainda. Seja o primeiro a publicar!"
              )}
            </div>
          )}
          {listed?.map((p, i) => (
            <div key={p.id} className="space-y-4">
              <PostCard post={p} slots={slots[p.id]} distance={distances.get(p.id)} />
              {i === FEED_AD_AFTER - 1 && shouldShowFeedAd(listed.length) && (
                <AdSlot placement="feed" />
              )}
            </div>
          ))}
        </div>
      </section>

      {resultMode && (
        <>
          {publicar}
          {explorar}
        </>
      )}
    </div>
  );
}
