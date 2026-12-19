import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

/**
 * Prova social mínima de quem publicou, para o card e o detalhe também
 * deslogado: nome, foto e avaliação média. Nunca e-mail, telefone ou
 * documento — essas colunas nem são pedidas.
 *
 * Caminho preferido: a função `public_post_authors` no banco (SECURITY
 * DEFINER, só autores de anúncio visível, respeita `hide_from_visitors`:
 * quem escondeu aparece só com o primeiro nome e sem foto). Enquanto ela
 * não existir no banco, tenta as colunas públicas direto nas tabelas; se a
 * permissão de leitura (RLS) barrar o visitante, devolve vazio e a tela
 * cai no texto antigo ("Entre para ver quem publicou") — a listagem nunca
 * quebra por causa disso.
 *
 * SQL para aplicar no banco (não aplicado por este código):
 *
 *   create or replace function public.public_post_authors(_ids uuid[])
 *   returns table (
 *     user_id uuid,
 *     full_name text,
 *     slug text,
 *     avatar_path text,
 *     avg_rating numeric,
 *     review_count bigint
 *   )
 *   language sql
 *   stable
 *   security definer
 *   set search_path = public
 *   as $$
 *     select
 *       p.id,
 *       case when p.hide_from_visitors
 *         then split_part(trim(p.full_name), ' ', 1)
 *         else p.full_name
 *       end,
 *       case when p.hide_from_visitors then null else p.slug end,
 *       case when p.hide_from_visitors then null else p.avatar_path end,
 *       s.avg_rating::numeric,
 *       coalesce(s.review_count, 0)::bigint
 *     from public.profiles p
 *     left join public.profile_rating_stats s on s.user_id = p.id
 *     where p.id = any (_ids)
 *       and exists (
 *         select 1 from public.posts po
 *         where po.user_id = p.id and po.hidden_at is null
 *       );
 *   $$;
 *   revoke all on function public.public_post_authors(uuid[]) from public;
 *   grant execute on function public.public_post_authors(uuid[]) to anon, authenticated;
 */

// Contrato da função acima, tipado localmente (mesmo padrão da vaga rápida):
// o schema gerado não muda e a compilação não depende do SQL aplicado.
type PublicAuthorsDatabase = Database & {
  public: Database["public"] & {
    Functions: {
      public_post_authors: {
        Args: { _ids: string[] };
        Returns: PublicAuthor[];
      };
    };
  };
};
const authorsClient = supabase as SupabaseClient<PublicAuthorsDatabase>;

export type PublicAuthor = {
  user_id: string;
  full_name: string;
  slug: string | null;
  avatar_path: string | null;
  avg_rating: number | null;
  review_count: number;
};

/** "4,9 (12 avaliações)"; sem avaliação, nada para mostrar. */
export function ratingLabel(
  avgRating: number | null | undefined,
  reviewCount: number | null | undefined,
): string | null {
  if (!reviewCount || reviewCount < 1 || avgRating == null || !Number.isFinite(avgRating)) {
    return null;
  }
  const avg = avgRating.toFixed(1).replace(".", ",");
  return `${avg} (${reviewCount} ${reviewCount === 1 ? "avaliação" : "avaliações"})`;
}

/** Quem marcou "esconder de visitantes" aparece só com o primeiro nome. */
export function publicDisplayName(fullName: string, hideFromVisitors: boolean): string {
  const name = fullName.trim();
  return hideFromVisitors ? (name.split(/\s+/)[0] ?? "") : name;
}

type PostLike = {
  user_id: string | null;
  profiles?: {
    full_name: string;
    slug?: string | null;
    avatar_path?: string | null;
    profile_skills?: unknown[];
  } | null;
  author_avg_rating?: number | null;
  author_review_count?: number;
};

/**
 * Junta nome/foto/avaliação nos anúncios sem apagar o que a consulta
 * principal já trouxe (logado, o perfil vem junto e manda).
 */
export function mergePublicAuthors<T extends PostLike>(
  posts: T[],
  authors: Map<string, PublicAuthor>,
): T[] {
  if (authors.size === 0) return posts;
  return posts.map((post) => {
    if (!post.user_id) return post;
    const author = authors.get(post.user_id);
    if (!author) return post;
    const existing = post.profiles;
    const profiles =
      existing?.full_name?.trim() || !author.full_name.trim()
        ? existing
          ? {
              ...existing,
              slug: existing.slug ?? author.slug,
              avatar_path: existing.avatar_path ?? author.avatar_path,
            }
          : existing
        : {
            full_name: author.full_name,
            slug: author.slug,
            avatar_path: author.avatar_path,
            profile_skills: existing?.profile_skills ?? [],
          };
    return {
      ...post,
      profiles,
      author_avg_rating: author.avg_rating,
      author_review_count: author.review_count,
    } as T;
  });
}

// Se a função ainda não existe no banco, não insiste a cada lista da sessão.
let rpcUnavailable = false;

/**
 * Nome, foto e avaliação dos autores pedidos. Nunca lança erro: sem
 * permissão de leitura para visitante, devolve mapa vazio.
 */
export async function fetchPublicAuthors(
  ids: (string | null | undefined)[],
): Promise<Map<string, PublicAuthor>> {
  const list = [...new Set(ids.filter((x): x is string => !!x))];
  if (list.length === 0) return new Map();
  try {
    if (!rpcUnavailable) {
      const { data, error } = await authorsClient.rpc("public_post_authors", { _ids: list });
      if (!error && data) return new Map(data.map((a) => [a.user_id, a] as const));
      rpcUnavailable = true;
    }
    const [profiles, stats] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, slug, avatar_path, hide_from_visitors")
        .in("id", list),
      supabase
        .from("profile_rating_stats")
        .select("user_id, avg_rating, review_count")
        .in("user_id", list),
    ]);
    const authors = new Map<string, PublicAuthor>();
    for (const p of profiles.data ?? []) {
      authors.set(p.id, {
        user_id: p.id,
        full_name: publicDisplayName(p.full_name ?? "", !!p.hide_from_visitors),
        slug: p.hide_from_visitors ? null : p.slug,
        avatar_path: p.hide_from_visitors ? null : p.avatar_path,
        avg_rating: null,
        review_count: 0,
      });
    }
    for (const s of stats.data ?? []) {
      if (!s.user_id) continue;
      const author = authors.get(s.user_id) ?? {
        user_id: s.user_id,
        full_name: "",
        slug: null,
        avatar_path: null,
        avg_rating: null,
        review_count: 0,
      };
      author.avg_rating = s.avg_rating;
      author.review_count = s.review_count ?? 0;
      authors.set(s.user_id, author);
    }
    return authors;
  } catch {
    return new Map();
  }
}

/** Atalho para as listagens: busca os autores e já junta nos anúncios. */
export async function withPublicAuthors<T extends PostLike>(posts: T[]): Promise<T[]> {
  if (posts.length === 0) return posts;
  const authors = await fetchPublicAuthors(posts.map((p) => p.user_id));
  return mergePublicAuthors(posts, authors);
}
