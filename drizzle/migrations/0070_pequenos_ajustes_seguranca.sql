-- Ajustes pequenos da revisão de 12/12/2026. Nada muda para quem usa o app.

-- 1) post_stats (vagas ocupadas por vaga) não lista mais vagas escondidas pela moderação.
--    Continua sem security_invoker de propósito: a conta de interessados depende de enxergar
--    as negociações de todos, o que o RLS de engagements não permite a quem visita.
CREATE OR REPLACE VIEW public.post_stats AS
  SELECT p.id AS post_id,
    p.vacancies,
    (count(e.id) FILTER (WHERE (e.status = ANY (ARRAY['proposed'::text, 'accepted'::text, 'completed'::text]))))::integer AS taken
  FROM (public.posts p
    LEFT JOIN public.engagements e ON ((e.post_id = p.id)))
  WHERE p.hidden_at IS NULL
  GROUP BY p.id;

-- 2) Visitante sem conta não precisa de nenhum acesso a push_subscriptions (o RLS já barrava).
REVOKE ALL ON public.push_subscriptions FROM anon;

-- 3) Funções de gatilho só rodam como gatilho: ninguém as chama de fora. (Gatilho dispara
--    sem checar quem pode executar a função.)
REVOKE EXECUTE ON FUNCTION public.email_on_conversation_post() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.email_on_engagement() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.email_on_payment() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.email_on_profile() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.email_on_verification() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_suggestion_done() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.push_on_message() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.push_on_notification() FROM PUBLIC, anon, authenticated;
