-- Nova profissão: Professor particular, no novo setor Educação.
-- Pedido do Júnior em 2026-12-14. Idempotente (ON CONFLICT), no mesmo
-- padrão da carga inicial do catálogo (0012). Aplicar por SQL direto
-- depois do deploy do código da área Educação, para o card já nascer
-- com a cor índigo em vez de cair em Outros.

INSERT INTO public.sectors (slug, name, sort) VALUES
  ('educacao', 'Educação', 10)
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort = EXCLUDED.sort, active = true;

INSERT INTO public.professions (sector_id, slug, name, aliases, sort)
SELECT s.id, 'professor-particular', 'Professor particular',
  ARRAY['professor','professora','aula particular','aulas particulares','reforço escolar','reforco escolar','tutoria','explicador']::text[], 0
FROM public.sectors s WHERE s.slug = 'educacao'
ON CONFLICT (slug) DO UPDATE SET sector_id = EXCLUDED.sector_id, name = EXCLUDED.name,
  aliases = EXCLUDED.aliases, sort = EXCLUDED.sort, active = true;

INSERT INTO public.services (profession_id, slug, name, aliases, sort, active)
SELECT p.id, v.slug, v.name, v.aliases, v.sort, true FROM (VALUES
  ('reforco-escolar', 'Reforço escolar', ARRAY['reforço','ajuda com lição de casa']::text[], 0),
  ('aulas-de-matematica', 'Aulas de matemática', ARRAY['matemática','exatas']::text[], 1),
  ('aulas-de-portugues', 'Aulas de português', ARRAY['português','redação','gramática']::text[], 2),
  ('aulas-de-ingles', 'Aulas de inglês', ARRAY['inglês','english']::text[], 3),
  ('preparacao-para-vestibular-e-enem', 'Preparação para vestibular e ENEM', ARRAY['vestibular','enem','concurso']::text[], 4),
  ('alfabetizacao', 'Alfabetização', ARRAY['alfabetização de crianças','alfabetização de adultos']::text[], 5)
) AS v(slug, name, aliases, sort)
JOIN public.professions p ON p.slug = 'professor-particular'
ON CONFLICT (profession_id, slug) DO UPDATE SET name = EXCLUDED.name,
  aliases = EXCLUDED.aliases, sort = EXCLUDED.sort, active = EXCLUDED.active;
