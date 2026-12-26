import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, MessageCircle, Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PostActions } from "@/components/PostActions";
import { PostCard, type PostWithAuthor } from "@/components/PostCard";
import { useAuth } from "@/lib/auth";
import { rememberDestination } from "@/lib/after-login";
import { formatKm, usePostDistances, type PostDistance } from "@/lib/geo";
import { openConversationWithPlanNotice, showInterestError } from "@/lib/interest";
import { publicCity } from "@/lib/location";
import { ShareButton } from "@/components/ShareButton";
import { ReportButton } from "@/components/ReportButton";
import { levelLabel } from "@/lib/skills";
import { postCode } from "@/lib/post-code";
import { photoUrl, sortPhotos } from "@/lib/post-photos";
import { expressQuickPostInterest, myQuickPostInterest, quickPostRpcError } from "@/lib/quick-post";
import { usePostStats } from "@/lib/services-hooks";
import { postParams, profileParam } from "@/lib/urls";
import { takeJustPublished } from "@/lib/social";
import { InstagramFollowCard } from "@/components/SocialButtons";
import { PlanUsageCard } from "@/components/PlanUsageCard";
import { getPlanUsage } from "@/lib/plans";
import { withPublicAuthors } from "@/lib/public-authors";

export const Route = createFileRoute("/vagas/$profissao/$codigo/")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Vaga — Beecos" },
      { name: "description", content: "Veja os detalhes da vaga e converse direto no Beecos." },
    ],
  }),
  component: PostPage,
});

function PostPage() {
  const { profissao, codigo } = Route.useParams();
  const { userId, ready } = useAuth();
  const navigate = useNavigate();

  const {
    data: post,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["post-page", codigo, !!userId],
    enabled: ready,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select(
          userId
            ? "*, professions(name, slug), services(name), post_photos(id, path, sort), profiles!posts_user_id_fkey(full_name, slug, avatar_path, profile_skills(skill, level))"
            : "*, professions(name, slug), services(name), post_photos(id, path, sort)",
        )
        .eq("slug", codigo)
        .maybeSingle();
      if (error) throw error;
      const found = data as PostWithAuthor | null;
      // nome, foto e avaliação no resumo também deslogado
      return found ? (await withPublicAuthors([found]))[0]! : null;
    },
  });

  // a profissão no endereço segue a da vaga: se ela mudou, o link corrige sozinho
  const canonical = post
    ? postParams({ slug: post.slug ?? codigo, professions: post.professions ?? null })
    : null;
  useEffect(() => {
    if (canonical && canonical.profissao !== profissao) {
      navigate({ to: "/vagas/$profissao/$codigo", params: canonical, replace: true });
    }
  }, [canonical, profissao, navigate]);

  const slots = usePostStats(post ? [post.id] : []);
  // acabou de publicar e caiu aqui: convite para seguir, uma vez só
  const [justPublished] = useState(() => takeJustPublished());
  const distance = usePostDistances(userId, post ? [post.id] : []).get(post?.id ?? "");

  const back = (
    <Link
      to="/vagas"
      search={{ q: undefined, tipo: post?.kind === "available" ? "trabalhadores" : "vagas" }}
      className="mb-2 inline-flex items-center gap-1 text-sm font-semibold underline"
    >
      <ArrowLeft className="h-4 w-4" /> Voltar
    </Link>
  );

  if (isError) {
    return (
      <div className="block-card space-y-3 p-5 text-center">
        <p className="font-semibold">Não foi possível carregar esta vaga.</p>
        <Button onClick={() => refetch()}>Tentar de novo</Button>
      </div>
    );
  }
  if (isLoading || !ready) return <p className="text-center text-muted-foreground">Carregando…</p>;
  if (!post) {
    return (
      <div className="space-y-3 text-center">
        <p className="font-semibold">Esta vaga não existe mais.</p>
        {back}
      </div>
    );
  }
  // vaga rápida não tem autor (null): visitante sem conta (null) não pode virar dono
  const mine = !!userId && userId === post.user_id;
  const code = postCode(post.slug);
  return (
    <div className="space-y-4">
      {back}
      {justPublished && mine && <InstagramFollowCard placement="publicou" />}
      {/* Detalhe completo de uma vez: quem clicou quer ver tudo, sem "ver mais". */}
      <PostCard post={post} slots={slots[post.id]} distance={distance} full />
      {mine ? (
        <PostActions post={post} />
      ) : (
        <div className="space-y-2">
          <TalkButton post={post} />
          <p className="text-center text-xs text-muted-foreground">
            {post.user_id === null
              ? "Avisamos por e-mail quem publicou. A conversa é pelo chat, grátis."
              : "Grátis · sem moedas para falar"}
          </p>
        </div>
      )}
      {mine && (post as { hidden_at?: string | null }).hidden_at && (
        <p role="note" className="rounded border-2 border-destructive p-3 text-sm">
          <b>Esta vaga está oculta.</b> A moderação a tirou das listas e das buscas. Se achar que
          foi um engano, escreva para contato@beecos.com.br.
        </p>
      )}
      <AuthorExtras post={post} />
      {code && (
        <p className="text-center text-sm text-muted-foreground">
          Código <span className="font-mono font-bold text-foreground">#{code}</span>
        </p>
      )}
      {!mine && (
        <>
          <ShareButton post={post} mine={false} />
          {userId && (
            <div className="text-center">
              <ReportButton type="post" targetId={post.id} what="esta publicação" />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Habilidades, avaliações e outros anúncios de quem publicou, abertos no
 * detalhe — também deslogado, no que a leitura pública permitir. O que a
 * permissão barrar volta vazio e a seção simplesmente não aparece.
 */
function AuthorExtras({ post }: { post: PostWithAuthor }) {
  const { userId } = useAuth();
  const authorId = post.user_id;
  const { data } = useQuery({
    queryKey: ["post-author-extras", authorId, post.id, !!userId],
    enabled: !!authorId,
    queryFn: async () => {
      const [profile, skills, stats, reviews, others] = await Promise.all([
        supabase
          .from("profiles")
          .select("headline, bio, city, service_area, certificate_note, available")
          .eq("id", authorId!)
          .maybeSingle(),
        supabase.from("profile_skills").select("skill, level").eq("user_id", authorId!),
        supabase
          .from("profile_rating_stats")
          .select("review_count, avg_rating")
          .eq("user_id", authorId!)
          .maybeSingle(),
        supabase
          .from("reviews")
          .select(
            "id, rating, comment, created_at, reviewer:profiles!reviews_reviewer_id_fkey(full_name)",
          )
          .eq("reviewee_id", authorId!)
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("posts")
          .select(
            userId
              ? "*, professions(name, slug), services(name), post_photos(id, path, sort), profiles!posts_user_id_fkey(full_name, slug, avatar_path, profile_skills(skill, level))"
              : "*, professions(name, slug), services(name), post_photos(id, path, sort)",
          )
          .eq("user_id", authorId!)
          .neq("id", post.id)
          .order("created_at", { ascending: false })
          .limit(4),
      ]);
      return {
        profile: profile.data,
        skills: skills.data ?? [],
        reviewCount: stats.data?.review_count ?? 0,
        avgRating: stats.data?.avg_rating ?? null,
        reviews: reviews.data ?? [],
        others: await withPublicAuthors((others.data ?? []) as unknown as PostWithAuthor[]),
      };
    },
  });
  if (!data) return null;
  const pr = data.profile;
  const hasProfile = !!(
    pr?.headline ||
    pr?.bio ||
    pr?.service_area ||
    pr?.certificate_note ||
    pr?.available
  );
  return (
    <div className="space-y-4">
      {(hasProfile || data.skills.length > 0) && (
        <section className="block-card space-y-3 p-5">
          <h2 className="text-lg">Sobre quem publicou</h2>
          {pr?.available && <p className="text-sm font-bold">● Disponível para trabalhar</p>}
          {pr?.headline && <p className="font-semibold">{pr.headline}</p>}
          {pr?.bio && (
            <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
              {pr.bio}
            </p>
          )}
          {publicCity(pr?.city) && <p className="text-sm">Cidade: {publicCity(pr?.city)}</p>}
          {pr?.service_area && <p className="text-sm">Atende: {pr.service_area}</p>}
          {pr?.certificate_note && <p className="text-sm">{pr.certificate_note}</p>}
          {data.skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {data.skills.map((sk) => (
                <span
                  key={sk.skill}
                  className="rounded-full border-[1.5px] border-foreground bg-card px-2.5 py-0.5 text-sm font-semibold"
                >
                  {sk.skill} · {levelLabel(sk.level)}
                </span>
              ))}
            </div>
          )}
        </section>
      )}
      {data.reviewCount > 0 && (
        <section className="block-card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-lg">
            Avaliações
            <span className="inline-flex items-center gap-1 text-base">
              <Star className="h-4 w-4 fill-current" aria-hidden="true" />
              {Number(data.avgRating).toFixed(1).replace(".", ",")} ({data.reviewCount})
            </span>
          </h2>
          {data.reviews.map((r) => (
            <article
              key={r.id}
              className="space-y-1 border-t border-dashed border-foreground/30 pt-3 first:border-0 first:pt-0"
            >
              <p className="text-sm font-semibold">
                {"★".repeat(r.rating)} {r.reviewer?.full_name ?? "Cliente"}
              </p>
              {r.comment && <p className="text-sm text-muted-foreground">{r.comment}</p>}
            </article>
          ))}
        </section>
      )}
      {data.others.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg">Outros anúncios desta pessoa</h2>
          {data.others.map((other) => (
            <PostCard key={other.id} post={other} light />
          ))}
        </section>
      )}
    </div>
  );
}

/**
 * O botão principal de quem não é o dono: conversar (ou demonstrar interesse,
 * na vaga e na vaga rápida).
 */
function TalkButton({ post }: { post: PostWithAuthor }) {
  const { userId } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const isQuick = post.user_id === null;
  // uso do plano antes de conversar: o limite aparece antes de bater nele
  const { data: usage } = useQuery({
    queryKey: ["plan", userId],
    queryFn: () => getPlanUsage(userId!),
    enabled: !!userId,
  });
  const { data: waiting } = useQuery({
    queryKey: ["my-waiting", post.id, userId],
    enabled: !!userId && (post.kind === "job" || isQuick),
    queryFn: async () => {
      if (isQuick) return myQuickPostInterest(post.id);
      const { data, error } = await supabase
        .from("post_waitlist")
        .select("post_id")
        .eq("post_id", post.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  async function talk() {
    if (busy) return;
    if (!userId) {
      if (post.slug) {
        const p = postParams({ slug: post.slug, professions: post.professions ?? null });
        rememberDestination(`/vagas/${p.profissao}/${p.codigo}`);
      }
      return navigate({ to: "/auth", search: { modo: "criar" } });
    }
    setBusy(true);
    try {
      if (post.user_id === null) {
        try {
          const status = await expressQuickPostInterest(post.id);
          if (status === "already")
            toast.info(
              post.kind === "available"
                ? "Você já demonstrou interesse neste anúncio."
                : "Você já demonstrou interesse nesta vaga.",
            );
          else toast.success("Interesse registrado! O anunciante será avisado por e-mail.");
          void qc.invalidateQueries({ queryKey: ["my-waiting", post.id, userId] });
        } catch (e) {
          toast.error(quickPostRpcError(e) ?? "Não foi possível registrar o interesse.");
        }
        return;
      }
      try {
        await openConversationWithPlanNotice(userId, post.user_id, post.id);
        void qc.invalidateQueries({ queryKey: ["plan", userId] });
        navigate({
          to: "/conversas/$slug",
          params: { slug: profileParam({ id: post.user_id, slug: post.profiles?.slug }) },
        });
      } catch (e) {
        showInterestError(e);
        void qc.invalidateQueries({ queryKey: ["plan", userId] });
        void qc.invalidateQueries({ queryKey: ["my-waiting", post.id, userId] });
      }
    } finally {
      setBusy(false);
    }
  }

  const firstName = post.profiles?.full_name?.trim().split(/\s+/)[0];
  // Anúncio rápido não abre conversa na hora: registra o interesse e avisa
  // por e-mail. O rótulo diz isso, sem prometer contratação.
  const label = busy
    ? "Aguarde…"
    : waiting
      ? isQuick
        ? "Interesse registrado"
        : "Você está na fila de espera"
      : isQuick
        ? "Demonstrar interesse"
        : post.kind === "job"
          ? "Tenho interesse"
          : firstName
            ? `Conversar com ${firstName}`
            : "Conversar";
  return (
    <>
      {userId && <PlanUsageCard usage={usage} />}
      <Button
        size="lg"
        className="w-full"
        onClick={talk}
        disabled={!!waiting || busy}
        aria-busy={busy}
      >
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <MessageCircle />} {label}
      </Button>
    </>
  );
}
