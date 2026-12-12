import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PostCard, type PostWithAuthor } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { isFilled } from "@/lib/services";
import type { PostSlots } from "@/lib/services-hooks";

/** Quantas vagas a home mostra antes do "Ver todas as vagas". */
export const HOME_JOBS_LIMIT = 6;

/**
 * Das vagas abertas mais recentes, tira as já preenchidas e fica com as
 * primeiras da home. A ordem de chegada (mais nova primeiro) é mantida.
 */
export function pickOpenJobs(
  posts: PostWithAuthor[],
  slots: Record<string, PostSlots>,
  limit = HOME_JOBS_LIMIT,
): PostWithAuthor[] {
  return posts.filter((p) => !isFilled(slots[p.id])).slice(0, limit);
}

/**
 * "Vagas abertas agora" na home, logo depois do bloco principal.
 *
 * Quem chega procurando trabalho — muita gente leiga em internet — precisa
 * ver vagas de verdade sem antes achar e apertar a opção "Vagas": a vaga na
 * tela ("Precisa-se de diarista — R$ 150/dia — Mogi") se explica sozinha.
 * Só leitura, pelo client gerado com RLS, igual à página /vagas: vaga e
 * detalhe são visíveis sem login; quem não está logado não lê perfis, então
 * o autor só é pedido para quem tem conta.
 *
 * Sem vaga aberta (ou se a busca falhar), a seção some: um vazio na home
 * espanta mais do que ajuda.
 */
export function HomeJobs() {
  const { userId, ready } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["home-jobs", !!userId],
    enabled: ready,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select(
          userId
            ? "*, professions(name, slug), services(name), post_photos(id, path, sort), profiles!posts_user_id_fkey(full_name, slug, avatar_path, profile_skills(skill, level))"
            : "*, professions(name, slug), services(name), post_photos(id, path, sort)",
        )
        .eq("kind", "job")
        .is("hidden_at", null)
        .is("closed_at", null)
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
        .order("created_at", { ascending: false })
        // busca um pouco mais: as já preenchidas saem e ainda sobram as da home
        .limit(HOME_JOBS_LIMIT * 2);
      if (error) throw error;
      const posts = (data ?? []) as unknown as PostWithAuthor[];
      const slots: Record<string, PostSlots> = {};
      if (posts.length > 0) {
        const stats = await supabase
          .from("post_stats")
          .select("post_id, vacancies, taken")
          .in(
            "post_id",
            posts.map((p) => p.id),
          );
        // sem as vagas ocupadas a seção continua de pé, só sem esse filtro
        for (const r of stats.data ?? []) {
          if (r.post_id) slots[r.post_id] = { vacancies: r.vacancies ?? 1, taken: r.taken ?? 0 };
        }
      }
      return { posts: pickOpenJobs(posts, slots), slots };
    },
  });

  if (isLoading) {
    return (
      <section className="space-y-3" aria-busy="true">
        <h2 className="text-xl">Vagas abertas agora</h2>
        <p className="sr-only">Carregando vagas…</p>
        <div className="grid gap-4 sm:grid-cols-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="block-card h-56 animate-pulse bg-muted" />
          ))}
        </div>
      </section>
    );
  }
  if (isError || !data || data.posts.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-xl">Vagas abertas agora</h2>
        <p className="text-sm text-muted-foreground">
          Gente precisando de ajuda. Toque numa vaga para ver os detalhes.
        </p>
      </div>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {data.posts.map((p) => (
          <PostCard key={p.id} post={p} slots={data.slots[p.id]} />
        ))}
      </div>
      <Button asChild size="lg" variant="outline" className="w-full">
        <Link to="/vagas" search={{ q: undefined, tipo: "vagas" }}>
          Ver todas as vagas →
        </Link>
      </Button>
    </section>
  );
}
