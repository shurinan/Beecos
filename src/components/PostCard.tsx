import { Link } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { Camera } from "lucide-react";
import { PhotoGallery } from "@/components/PhotoGallery";
import { photoUrl, sortPhotos, type PostPhoto } from "@/lib/post-photos";
import { useAuth } from "@/lib/auth";
import { MapPin, Banknote, Crown, Star } from "lucide-react";
import { COVER_BG, coverVars, FILLED_COVER, resolveCover, resolveIcon } from "@/lib/post-look";
import { areaClass, resolveArea } from "@/lib/area-colors";
import { Avatar } from "@/components/profile-bits";
import { UserSeal } from "@/components/Seal";
import { useBadge } from "@/lib/badges";
import { KIND_LABEL, timeAgo, type PostKind } from "@/lib/data";
import { levelLabel, topSkill, type SkillBase } from "@/lib/skills";
import { catalogLabel } from "@/lib/catalog";
import { formatKm, type PostDistance } from "@/lib/geo";
import { isFilled, vacanciesLabel } from "@/lib/services";
import type { PostSlots } from "@/lib/services-hooks";
import { postParams, profileParam } from "@/lib/urls";
import { rememberDestination } from "@/lib/after-login";
import { FREE_PHOTOS_PER_POST } from "@/lib/plans";
import { openPostEditor } from "@/lib/post-editor";
import { publicCity } from "@/lib/location";
import { clickableCardHandlers } from "@/lib/clickable-card";
import { ratingLabel } from "@/lib/public-authors";

export type PostWithAuthor = {
  id: string;
  /** Endereço da vaga (/vagas/profissao/codigo). */
  slug?: string;
  kind: string;
  title: string;
  description: string;
  city: string;
  price: string;
  created_at: string;
  user_id: string | null;
  vacancies?: number;
  premium?: boolean;
  cover_color?: string | null;
  cover_icon?: string | null;
  urgent?: boolean;
  negotiable?: boolean;
  highlight?: boolean;
  /** Fotos do serviço, vindas do embed post_photos. */
  post_photos?: PostPhoto[] | null;
  professions?: { name: string; slug?: string | null } | null;
  services?: { name: string } | null;
  profiles: {
    full_name: string;
    slug?: string | null;
    avatar_path?: string | null;
    profile_skills: SkillBase[];
  } | null;
  /** Avaliação média de quem publicou (leitura pública mínima). */
  author_avg_rating?: number | null;
  author_review_count?: number;
};

const PostDialog = lazy(() =>
  import("@/components/PostDialog").then((m) => ({ default: m.PostDialog })),
);

export function PostCard({
  post,
  slots,
  distance,
  full = false,
  light = false,
  photoUrls,
}: {
  /** Na página da vaga: mostra o texto inteiro, sem cortar com "…". */
  full?: boolean;
  /** Lista longa: borda fina e sem sombra dura (o destaque mantém o block-card). */
  light?: boolean;
  /** Prévia do formulário: endereços das fotos ainda não enviadas. */
  photoUrls?: string[];
  post: PostWithAuthor;
  slots?: PostSlots | undefined;
  /** Distância até quem está vendo; só existe para quem informou onde atua. */
  distance?: PostDistance | undefined;
}) {
  const kind = post.kind as PostKind;
  const { userId } = useAuth();
  const mine = !!userId && userId === post.user_id;
  // vaga rápida: sem autor; o contato do anunciante nunca aparece
  const isQuick = post.user_id === null;
  const top = topSkill(post.profiles?.profile_skills);
  const filled = kind === "job" && isFilled(slots);
  const vacancy =
    kind === "job"
      ? vacanciesLabel(slots ?? (post.vacancies ? { vacancies: post.vacancies, taken: 0 } : null))
      : null;
  const photos = photoUrls ?? sortPhotos(post.post_photos).map((p) => photoUrl(p.path));
  // No detalhe, a lista nem sempre traz o plano do autor: o selo confirma.
  // O convite Premium da galeria é só para o dono comprovadamente Grátis.
  const authorBadge = useBadge(full ? post.user_id : null);
  const authorPremium = post.premium ?? authorBadge.info?.premium;
  const Icon = resolveIcon(post.cover_icon, post.professions?.name);
  // cor por área: a capa usa a cor da área da profissão; sem profissão vinculada,
  // usa o título (é onde o "disponível" sem catálogo escreve o serviço, ex.:
  // "Médico Veterinário", "Desenhista CAD"). Sem área, cai em Outros.
  const area = filled
    ? null
    : resolveArea(post.professions?.slug ?? post.professions?.name ?? post.title);
  const cover = filled
    ? FILLED_COVER
    : resolveCover(post.cover_color, post.professions?.slug ?? post.professions?.name);
  const highlighted = !!post.premium && !!post.highlight && !filled;
  const params = post.slug
    ? postParams({ slug: post.slug, professions: post.professions ?? null })
    : null;
  const expandable = !full && !!params;
  const [open, setOpenState] = useState(false);
  // o popup (janela + ações) só entra no aparelho quando alguém abre um card
  const [dialogMounted, setDialogMounted] = useState(false);
  const setOpen = (v: boolean) => {
    if (v) setDialogMounted(true);
    setOpenState(v);
  };
  const activateCard = () => {
    if (!expandable) return;
    if (mine && openPostEditor(post.id)) return;
    setOpen(true);
  };
  const tag = "rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wide";
  // Card leve: no máximo 2 selos na capa, por importância (urgente e
  // anúncio rápido antes do tipo). O carimbo Premium é à parte, no canto.
  const kindTag = kind === "job" ? "Vaga" : "Disponível";
  const coverTags = [
    ...(filled ? [{ label: "Preenchida", className: "bg-[#5a5d66] text-white" }] : []),
    ...(post.urgent && !filled
      ? [{ label: "Urgente", className: "bg-destructive text-destructive-foreground" }]
      : []),
    ...(isQuick
      ? [
          {
            label: kind === "available" ? "Anúncio rápido" : "Vaga rápida",
            className: "bg-primary text-primary-foreground",
          },
        ]
      : []),
    ...(post.professions
      ? [{ label: kindTag, className: "border border-current bg-white/70 text-[#1B1D23]" }]
      : []),
  ].slice(0, 2);
  const rating = ratingLabel(post.author_avg_rating, post.author_review_count);
  const authorName = post.profiles?.full_name?.trim() ?? "";
  return (
    <>
      <article
        {...(expandable ? clickableCardHandlers(activateCard) : {})}
        role={expandable ? "button" : undefined}
        tabIndex={expandable ? 0 : undefined}
        aria-label={
          expandable
            ? `${mine ? "Editar" : "Ver"} ${kind === "job" ? "vaga" : "profissional"}: ${post.title}`
            : undefined
        }
        className={
          (light
            ? "overflow-hidden rounded-lg border border-foreground/25 bg-card shadow-none "
            : "block-card overflow-hidden ") +
          (filled ? "opacity-75 " : "") +
          (highlighted ? "bg-primary/10 " : "") +
          (expandable
            ? "cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-x-0.5 active:translate-y-0.5"
            : "")
        }
      >
        <div
          className={
            "relative px-4 pb-3 pt-4 " +
            (filled
              ? "text-[#1B1D23]"
              : area
                ? areaClass(area.key) + " bg-[var(--area)] text-[var(--area-ink)]"
                : "flex min-h-[76px] flex-wrap items-end gap-1.5 text-[#1B1D23] " + COVER_BG)
          }
          style={filled ? { background: cover } : area ? undefined : coverVars(cover)}
        >
          {post.premium && (
            <span className="pointer-events-none absolute right-3 top-3.5 z-10 flex -rotate-6 items-center gap-1 rounded-md border-2 border-[#1B1D23] bg-[#ffc81f] px-2 py-1 text-xs font-black uppercase tracking-wider text-[#1B1D23] shadow-[3px_3px_0_#1B1D23]">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" /> Premium
            </span>
          )}
          {area ? (
            <>
              <div className="flex items-center gap-2.5">
                <span
                  className={
                    "flex shrink-0 items-center justify-center rounded-[10px] border-2 bg-[var(--area-ico-bg)] text-[var(--area-ico-ink)] " +
                    (full ? "h-14 w-14" : area.bigIcon ? "h-12 w-12" : "h-10 w-10")
                  }
                >
                  <Icon
                    className={full ? "h-7 w-7" : area.bigIcon ? "h-6 w-6" : "h-5 w-5"}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
                <span className="min-w-0">
                  <span
                    className={
                      "block font-extrabold leading-tight " + (full ? "text-[19px]" : "text-[15px]")
                    }
                  >
                    {area.label}
                  </span>
                  <span className="block truncate text-xs font-semibold leading-tight">
                    {post.professions?.name ?? KIND_LABEL[kind]}
                  </span>
                </span>
              </div>
              {coverTags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {coverTags.map((t) => (
                    <span key={t.label} className={tag + " " + t.className}>
                      {t.label}
                    </span>
                  ))}
                </div>
              )}
              {area.stripe && (
                <div
                  className="absolute inset-x-0 bottom-0 h-[6px] bg-[var(--hazard)]"
                  aria-hidden="true"
                />
              )}
              {area.band && (
                <div
                  className="absolute inset-x-0 bottom-0 h-[5px] bg-[var(--area-band)]"
                  aria-hidden="true"
                />
              )}
            </>
          ) : (
            <>
              {!post.premium && (
                <Icon
                  className="absolute right-3 top-2.5 h-12 w-12 opacity-90"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              )}
              <span className={tag + " bg-[#1B1D23] text-[#F9C80E]"}>
                {post.professions?.name ?? kindTag}
              </span>
              {coverTags
                .filter((t) => post.professions || t.label !== kindTag)
                .slice(0, 1)
                .map((t) => (
                  <span key={t.label} className={tag + " " + t.className}>
                    {t.label}
                  </span>
                ))}
            </>
          )}
        </div>
        <div className="space-y-2.5 p-4">
          <div className="flex items-start gap-3">
            <h3 className="min-w-0 flex-1 text-lg leading-tight">
              {expandable ? (
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="text-left hover:underline"
                >
                  {post.title}
                </button>
              ) : (
                post.title
              )}
            </h3>
            {!full && photos.length > 0 && (
              <button
                type="button"
                onClick={() => expandable && setOpen(true)}
                aria-label={`${photos.length} ${photos.length === 1 ? "foto" : "fotos"}: ver`}
                className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-lg border-2 border-foreground bg-muted"
              >
                <img src={photos[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute bottom-0 right-0 flex items-center gap-0.5 rounded-tl bg-[#1B1D23] px-1 text-[10px] font-bold text-white">
                  <Camera className="h-2.5 w-2.5" aria-hidden="true" />
                  {photos.length}
                </span>
              </button>
            )}
          </div>
          {full && (photos.length > 0 || mine) && (
            <PhotoGallery
              urls={photos}
              title={post.title}
              premiumInvite={
                mine && authorPremium === false && photos.length <= FREE_PHOTOS_PER_POST
              }
            />
          )}
          {post.professions && post.services && (
            <p className="text-sm font-semibold text-muted-foreground">
              {catalogLabel(post.professions, post.services)}
            </p>
          )}
          {post.description && (
            <p
              className={
                "text-sm text-muted-foreground " +
                (full ? "selectable whitespace-pre-wrap break-words" : "line-clamp-2")
              }
            >
              {post.description}
            </p>
          )}
          <div className="flex flex-wrap gap-1.5 text-sm font-semibold">
            {publicCity(post.city) && (
              <span className="flex items-center gap-1 rounded-full border-[1.5px] border-foreground bg-card px-2.5 py-0.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {publicCity(post.city)}
              </span>
            )}
            {distance && (
              <span className="rounded-full border-[1.5px] border-foreground bg-card px-2.5 py-0.5">
                a {formatKm(distance.km)} de você
                {distance.far && (
                  <span className="ml-1.5 rounded border border-foreground bg-destructive px-1.5 py-0.5 text-xs font-bold text-destructive-foreground">
                    Pode ser longe
                  </span>
                )}
              </span>
            )}
            {(post.negotiable || post.price) && (
              <span className="flex items-center gap-1 rounded-full border-[1.5px] border-foreground bg-card px-2.5 py-0.5">
                <Banknote className="h-3.5 w-3.5" aria-hidden="true" />{" "}
                {post.negotiable ? "Combinar valor" : post.price}
              </span>
            )}
          </div>
          {post.user_id === null ? (
            <span className="min-w-0 text-sm font-semibold leading-tight">
              Anunciante
              <span className="block text-xs font-normal text-muted-foreground">
                {post.kind === "available" ? "Anúncio rápido" : "Vaga rápida"} · o contato aparece
                só no chat
              </span>
            </span>
          ) : authorName || rating ? (
            // Prova social mínima também deslogado: nome, foto e avaliação.
            // Contato nunca aparece aqui; conversar pede conta.
            <div className="flex items-center gap-2">
              {authorName && (
                <Avatar
                  name={authorName}
                  path={post.profiles?.avatar_path}
                  size={36}
                  userId={userId ? post.user_id : undefined}
                />
              )}
              <span className="min-w-0 flex-1 text-sm font-semibold leading-tight">
                {authorName && (
                  <>
                    {authorName} {userId && <UserSeal userId={post.user_id} size={15} />}
                  </>
                )}
                {(rating || top) && (
                  <span className="flex flex-wrap items-center gap-x-2 text-xs font-normal text-muted-foreground">
                    {rating && (
                      <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        {rating}
                      </span>
                    )}
                    {top && (
                      <span className="truncate">
                        {top.skill} · {levelLabel(top.level)}
                      </span>
                    )}
                  </span>
                )}
              </span>
              {userId ? (
                <Link
                  to="/perfil/$slug"
                  params={{
                    slug: profileParam({ id: post.user_id, slug: post.profiles?.slug }),
                  }}
                  search={{ post: post.id }}
                  className="shrink-0 text-sm font-bold underline"
                >
                  Ver perfil
                </Link>
              ) : (
                <Link
                  to="/auth"
                  search={{ modo: "criar" }}
                  onClick={() =>
                    rememberDestination(
                      `/perfil/${profileParam({ id: post.user_id!, slug: post.profiles?.slug })}?post=${post.id}`,
                    )
                  }
                  className="shrink-0 text-sm font-bold underline"
                >
                  Entrar para conversar
                </Link>
              )}
            </div>
          ) : userId ? (
            <Link
              to="/perfil/$slug"
              params={{ slug: profileParam({ id: post.user_id, slug: post.profiles?.slug }) }}
              search={{ post: post.id }}
              className="flex items-center gap-2"
            >
              <Avatar name="" path={post.profiles?.avatar_path} size={36} userId={post.user_id} />
              <span className="min-w-0 text-sm font-semibold leading-tight">
                Usuário <UserSeal userId={post.user_id} size={15} />
              </span>
            </Link>
          ) : (
            <Link
              to="/auth"
              search={{ modo: "criar" }}
              onClick={() =>
                rememberDestination(
                  `/perfil/${profileParam({ id: post.user_id!, slug: post.profiles?.slug })}?post=${post.id}`,
                )
              }
              className="block text-sm font-bold underline"
            >
              Entre para ver quem publicou →
            </Link>
          )}
          <div className="flex items-center justify-between gap-3 border-t-[1.5px] border-dashed border-foreground/40 pt-2.5 text-sm">
            <span className="min-w-0 text-muted-foreground">
              {[vacancy, timeAgo(post.created_at)].filter(Boolean).join(" · ")}
            </span>
            {expandable && (
              <button type="button" onClick={activateCard} className="shrink-0 font-bold underline">
                {mine ? "Editar" : kind === "job" ? "Ver vaga" : "Ver"}
              </button>
            )}
          </div>
        </div>
      </article>
      {expandable && dialogMounted && (
        <Suspense fallback={null}>
          <PostDialog
            post={post}
            slots={slots}
            distance={distance}
            open={open}
            onOpenChange={setOpen}
          />
        </Suspense>
      )}
    </>
  );
}
