import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronDown, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PhotoGallery } from "@/components/PhotoGallery";
import { PostActions } from "@/components/PostActions";
import { PostCard, type PostWithAuthor } from "@/components/PostCard";
import { useAuth } from "@/lib/auth";
import { rememberDestination } from "@/lib/after-login";
import { formatKm, usePostDistances, type PostDistance } from "@/lib/geo";
import { openConversationWithPlanNotice, showInterestError } from "@/lib/interest";
import { publicCity } from "@/lib/location";
import { postCode } from "@/lib/post-code";
import { photoUrl, sortPhotos } from "@/lib/post-photos";
import { expressQuickPostInterest, myQuickPostInterest, quickPostRpcError } from "@/lib/quick-post";
import { usePostStats } from "@/lib/services-hooks";
import { postParams, profileParam } from "@/lib/urls";
import { takeJustPublished } from "@/lib/social";
import { InstagramFollowCard } from "@/components/SocialButtons";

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
      return data as PostWithAuthor | null;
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
  const mine = userId === post.user_id;
  const code = postCode(post.slug);
  return (
    <div className="space-y-4">
      {back}
      {justPublished && mine && <InstagramFollowCard placement="publicou" />}
      {/* Resumo simples: nome, cidade, preço, fotos e um botão. O resto
          (selos, código, compartilhar, denunciar) fica atrás de "ver mais". */}
      <SimpleSummary post={post} distance={distance} />
      {mine ? (
        <PostActions post={post} />
      ) : (
        <div className="space-y-2">
          <TalkButton post={post} />
          <p className="text-center text-xs text-muted-foreground">
            Grátis · sem moedas para falar
          </p>
        </div>
      )}
      {mine && (post as { hidden_at?: string | null }).hidden_at && (
        <p role="note" className="rounded border-2 border-destructive p-3 text-sm">
          <b>Esta vaga está oculta.</b> A moderação a tirou das listas e das buscas. Se achar que
          foi um engano, escreva para contato@beecos.com.br.
        </p>
      )}
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-center gap-1 py-2 text-sm font-bold underline [&::-webkit-details-marker]:hidden">
          Ver mais
          <ChevronDown
            className="h-4 w-4 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="space-y-4 pt-2">
          {code && (
            <p className="text-center text-sm text-muted-foreground">
              Código <span className="font-mono font-bold text-foreground">#{code}</span>
            </p>
          )}
          <PostCard post={post} slots={slots[post.id]} distance={distance} full />
          {!mine && <PostActions post={post} />}
        </div>
      </details>
    </div>
  );
}

/** Nome, profissão, cidade, preço e fotos — sem selos nem chips. */
function SimpleSummary({
  post,
  distance,
}: {
  post: PostWithAuthor;
  distance?: PostDistance | undefined;
}) {
  const available = post.kind === "available";
  const authorName = post.profiles?.full_name?.trim();
  const heading = available && authorName ? authorName : post.title;
  const subtitle = [
    post.professions?.name,
    publicCity(post.city),
    distance ? `a ${formatKm(distance.km)} de você` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const price = post.negotiable ? "Combinar valor" : post.price?.trim();
  const photos = sortPhotos(post.post_photos).map((p) => photoUrl(p.path));
  return (
    <section className="block-card space-y-3 p-5">
      <div className="space-y-1">
        <h1 className="text-2xl leading-tight">{heading}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {available && authorName && post.title && (
        <p className="font-semibold leading-snug">{post.title}</p>
      )}
      {post.description && (
        <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">
          {post.description}
        </p>
      )}
      {price && <p className="text-xl font-extrabold">{price}</p>}
      {photos.length > 0 && <PhotoGallery urls={photos} title={post.title} />}
    </section>
  );
}

/**
 * O botão principal de quem não é o dono: conversar (ou demonstrar interesse,
 * na vaga e na vaga rápida). Mesma lógica do botão em PostActions, que segue
 * atrás de "ver mais" com compartilhar/denunciar.
 */
function TalkButton({ post }: { post: PostWithAuthor }) {
  const { userId } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isQuick = post.user_id === null;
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
    if (!userId) {
      if (post.slug) {
        const p = postParams({ slug: post.slug, professions: post.professions ?? null });
        rememberDestination(`/vagas/${p.profissao}/${p.codigo}`);
      }
      return navigate({ to: "/auth" });
    }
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
  }

  const firstName = post.profiles?.full_name?.trim().split(/\s+/)[0];
  const label = waiting
    ? isQuick
      ? "Interesse registrado"
      : "Você está na fila de espera"
    : post.kind === "job"
      ? "Tenho interesse"
      : isQuick
        ? "Quero contratar"
        : firstName
          ? `Conversar com ${firstName}`
          : "Conversar";
  return (
    <Button size="lg" className="w-full" onClick={talk} disabled={!!waiting}>
      <MessageCircle /> {label}
    </Button>
  );
}
