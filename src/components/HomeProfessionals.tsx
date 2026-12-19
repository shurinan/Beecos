import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PostCard, type PostWithAuthor } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { EMPTY_FILTERS, searchArgs } from "@/lib/discovery";
import { withPublicAuthors } from "@/lib/public-authors";

/** Quantos profissionais a home mostra antes do "Ver todos os profissionais". */
export const HOME_PROFESSIONALS_LIMIT = 6;

export type HomeProfessional = PostWithAuthor & {
  hidden_at?: string | null;
  closed_at?: string | null;
  expires_at?: string | null;
};

/**
 * Da ordem da aba "Profissionais" (Premium primeiro, depois os mais recentes),
 * fica só com anúncios de disponibilidade visíveis e abertos. A busca da aba
 * já esconde os ocultos, mas não os fechados ou expirados; a home não mostra
 * profissional que não pode mais ser contratado.
 */
export function pickAvailableProfessionals(
  posts: HomeProfessional[],
  limit = HOME_PROFESSIONALS_LIMIT,
  now = new Date(),
): HomeProfessional[] {
  return posts
    .filter(
      (p) =>
        p.kind === "available" &&
        !p.hidden_at &&
        !p.closed_at &&
        (!p.expires_at || new Date(p.expires_at) > now),
    )
    .slice(0, limit);
}

/**
 * "Profissionais disponíveis" na home, logo depois do bloco principal.
 *
 * Quem chega para contratar — inclusive pelo Reel chamando para contratar uma
 * diarista — vê prestadores de verdade sem antes achar a aba "Profissionais".
 * A busca é a mesma da aba (search_post_ids com kind=available, Premium
 * primeiro e depois os mais recentes), só leitura e pelo client gerado com
 * RLS: o anúncio e o detalhe são visíveis sem login. Nome, foto e avaliação
 * de quem publicou vêm da leitura pública mínima (public-authors); sem
 * permissão no banco, o card cai no convite para entrar, sem quebrar.
 *
 * Sem profissional disponível (ou se a busca falhar), a seção some: um vazio
 * na home espanta mais do que ajuda.
 */
export function HomeProfessionals() {
  const { userId, ready } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["home-professionals", !!userId],
    enabled: ready,
    staleTime: 60_000,
    queryFn: async () => {
      const found = await supabase.rpc(
        "search_post_ids",
        searchArgs({ ...EMPTY_FILTERS, kind: "available" }),
      );
      if (found.error) throw found.error;
      const order = found.data ?? [];
      if (order.length === 0) return [] as HomeProfessional[];

      const { data, error } = await supabase
        .from("posts")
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

      const byId = new Map((data as unknown as HomeProfessional[]).map((p) => [p.id, p] as const));
      const posts: HomeProfessional[] = [];
      for (const o of order) {
        const p = byId.get(o.id);
        if (p) posts.push({ ...p, premium: o.premium });
      }
      return withPublicAuthors(pickAvailableProfessionals(posts));
    },
  });

  if (isLoading) {
    return (
      <section className="space-y-3" aria-busy="true">
        <div className="space-y-1">
          <h2 className="text-xl">Profissionais disponíveis</h2>
          <p className="text-sm text-muted-foreground">
            Gente pronta para trabalhar. Toque num profissional para ver os detalhes.
          </p>
        </div>
        <p className="sr-only">Carregando profissionais…</p>
        <div className="grid gap-4 sm:grid-cols-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="block-card h-56 animate-pulse bg-muted" />
          ))}
        </div>
      </section>
    );
  }
  if (isError || !data || data.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-xl">Profissionais disponíveis</h2>
        <p className="text-sm text-muted-foreground">
          Gente pronta para trabalhar. Toque num profissional para ver os detalhes.
        </p>
      </div>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {data.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>
      <Button asChild size="lg" variant="outline" className="w-full">
        <Link to="/vagas" search={{ q: undefined, tipo: "trabalhadores" }}>
          Ver todos os profissionais →
        </Link>
      </Button>
    </section>
  );
}
