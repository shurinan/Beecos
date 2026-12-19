-- Item 11 da análise UX/UI de 19/12/2026: nome, foto e avaliação de quem
-- publicou, visíveis também para quem ainda não tem conta (prova social).
-- Só expõe nome/foto/avaliação de quem tem anúncio visível, respeitando
-- hide_from_visitors (só primeiro nome, sem foto nem slug). Nunca e-mail,
-- telefone ou documento. Aplicada por SQL direto, sem crédito do Lovable;
-- não consta no histórico de migrations do Lovable (como 0066/0067 etc.).

CREATE OR REPLACE FUNCTION public.public_post_authors(_ids uuid[])
RETURNS TABLE (
  user_id uuid,
  full_name text,
  slug text,
  avatar_path text,
  avg_rating numeric,
  review_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    CASE WHEN p.hide_from_visitors
      THEN split_part(trim(p.full_name), ' ', 1)
      ELSE p.full_name
    END,
    CASE WHEN p.hide_from_visitors THEN NULL ELSE p.slug END,
    CASE WHEN p.hide_from_visitors THEN NULL ELSE p.avatar_path END,
    s.avg_rating::numeric,
    coalesce(s.review_count, 0)::bigint
  FROM public.profiles p
  LEFT JOIN public.profile_rating_stats s ON s.user_id = p.id
  WHERE p.id = ANY (_ids[1:200])
    AND EXISTS (
      SELECT 1 FROM public.posts po
      WHERE po.user_id = p.id AND po.hidden_at IS NULL
    );
$$;

REVOKE ALL ON FUNCTION public.public_post_authors(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_post_authors(uuid[]) TO anon, authenticated;
