import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PostActions } from "@/components/PostActions";
import { PostCard, type PostWithAuthor } from "@/components/PostCard";
import { useAuth } from "@/lib/auth";
import { usePostDistances } from "@/lib/geo";
import { usePostStats } from "@/lib/services-hooks";
import { postParams } from "@/lib/urls";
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
      <ArrowLeft className="h-4 w-4" />{" "}
      {post?.kind === "available" ? "Todos os profissionais" : "Todas as vagas"}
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
  return (
    <div className="space-y-4">
      {back}
      {justPublished && mine && <InstagramFollowCard placement="publicou" />}
      <PostCard post={post} slots={slots[post.id]} distance={distance} full />
      <PostActions post={post} />
      {mine && (post as { hidden_at?: string | null }).hidden_at && (
        <p role="note" className="rounded border-2 border-destructive p-3 text-sm">
          <b>Esta vaga está oculta.</b> A moderação a tirou das listas e das buscas. Se achar que
          foi um engano, escreva para contato@beecos.com.br.
        </p>
      )}
    </div>
  );
}
