import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ChevronDown, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PhotoGallery } from "@/components/PhotoGallery";
import { PostCard, type PostWithAuthor } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/ShareButton";
import { useAuth } from "@/lib/auth";
import { rememberDestination } from "@/lib/after-login";
import { publicCity } from "@/lib/location";
import { postCode } from "@/lib/post-code";
import { photoUrl, sortPhotos } from "@/lib/post-photos";
import { postPreview } from "@/lib/share";
import { jsonLdString, postCanonical, postJsonLd, postRobots, type SeoPost } from "@/lib/seo";
import { postParams } from "@/lib/urls";

/** Link público de uma vaga ou anúncio (beecos.com.br/v/codigo), feito para compartilhar. */
export const Route = createFileRoute("/v/$codigo")({
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    try {
      const { data } = await supabase
        .from("posts")
        .select("*, professions(name, slug), services(name), post_photos(id, path, sort)")
        .eq("slug", params.codigo)
        .maybeSingle();
      return { post: (data as PostWithAuthor | null) ?? null };
    } catch {
      return { post: null };
    }
  },
  head: ({ loaderData, params }) => {
    const post = loaderData?.post;
    const { title, description } = post
      ? postPreview(post)
      : { title: "Vaga no Beecos", description: "Vagas de serviço perto de você." };
    const first = post ? sortPhotos(post.post_photos)[0] : undefined;
    const image = first ? photoUrl(first.path) : null;
    const seoPost = post as SeoPost | null;
    const robots = postRobots(seoPost);
    const jsonLd = postJsonLd(seoPost);
    const canonical = postCanonical(post?.slug || params.codigo);
    return {
      links: [{ rel: "canonical", href: canonical }],
      scripts: jsonLd ? [{ type: "application/ld+json", children: jsonLdString(jsonLd) }] : [],
      meta: [
        ...(robots ? [{ name: "robots", content: robots }] : []),
        { title: `${title} — Beecos` },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: canonical },
        { property: "og:type", content: "article" },
        ...(image
          ? [
              { property: "og:image", content: image },
              { property: "og:image:alt", content: title },
              { name: "twitter:image", content: image },
            ]
          : []),
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
    };
  },
  component: SharedPost,
});

function SharedPost() {
  const { post } = Route.useLoaderData();
  const { userId, ready } = useAuth();
  const navigate = useNavigate();
  const full = post?.slug
    ? postParams({ slug: post.slug, professions: post.professions ?? null })
    : null;

  // quem já tem conta vai direto para a página completa da vaga
  useEffect(() => {
    if (ready && userId && full) {
      void navigate({ to: "/vagas/$profissao/$codigo", params: full, replace: true });
    }
  }, [ready, userId, full, navigate]);

  if (!post) {
    return (
      <div className="block-card mx-auto mt-4 max-w-md space-y-3 p-6 text-center">
        <h1 className="text-2xl">Esta publicação não existe mais</h1>
        <p className="text-sm text-muted-foreground">Veja os profissionais perto de você.</p>
        <Button asChild>
          <Link to="/vagas" search={{ q: undefined, tipo: "trabalhadores" }}>
            Ver profissionais
          </Link>
        </Button>
      </div>
    );
  }

  const dates = post as { closed_at?: string | null; expires_at?: string | null };
  const closed =
    !!dates.closed_at || (!!dates.expires_at && new Date(dates.expires_at).getTime() < Date.now());

  function enter() {
    if (full) rememberDestination(`/vagas/${full.profissao}/${full.codigo}`);
    void navigate({ to: "/auth" });
  }

  const code = postCode(post.slug);
  const subtitle = [post.professions?.name, publicCity(post.city)].filter(Boolean).join(" · ");
  const price = post.negotiable ? "Combinar valor" : post.price?.trim();
  const photos = sortPhotos(post.post_photos).map((p) => photoUrl(p.path));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Resumo simples: nome, cidade, preço, fotos e um botão. Selos, código
          e compartilhar ficam atrás de "ver mais". */}
      <section className="block-card space-y-3 p-5">
        <div className="space-y-1">
          <h1 className="text-2xl leading-tight">{post.title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {post.description && (
          <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {post.description}
          </p>
        )}
        {price && <p className="text-xl font-extrabold">{price}</p>}
        {photos.length > 0 && <PhotoGallery urls={photos} title={post.title} />}
      </section>
      {closed ? (
        <div className="block-card space-y-3 p-4 text-center">
          <p className="font-semibold">
            {post.kind === "job" ? "Esta vaga já foi encerrada." : "Este anúncio já foi encerrado."}
          </p>
          <Button asChild variant="outline">
            <Link
              to="/vagas"
              search={{
                q: undefined,
                tipo: post.kind === "available" ? "trabalhadores" : "vagas",
              }}
            >
              {post.kind === "available" ? "Ver outros profissionais" : "Ver outras vagas"}
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Button size="lg" className="w-full" onClick={enter}>
            <MessageCircle /> {post.kind === "job" ? "Tenho interesse" : "Conversar"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Grátis · sem moedas para falar. Você entra e volta direto para cá.
          </p>
        </div>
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
          <PostCard post={post} full />
          <ShareButton post={post} mine={false} />
        </div>
      </details>
    </div>
  );
}
