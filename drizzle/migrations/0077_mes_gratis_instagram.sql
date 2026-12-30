-- Mês grátis de Premium pelo Instagram (campanha de janeiro de 2027).
-- Quem se cadastrar pelo Instagram em janeiro ganha 30 dias de Premium grátis,
-- sem cadastrar cartão: nenhuma cobrança é criada, não renova sozinho e, quando
-- acaba, a conta volta para o Grátis sem apagar nada.
-- Ativação automática pela origem do cadastro (signup_source/signup_campaign),
-- sem código digitado. Um mês por conta nova, com até 7 dias depois do cadastro
-- para ativar (quem entra com o Google grava a origem depois do cadastro).
-- Aplicar em produção ANTES de publicar o código que chama as funções novas.

ALTER TABLE public.subscriptions DROP CONSTRAINT subscriptions_plan_term_check;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_plan_term_check
  CHECK (plan_term IN ('monthly', 'annual', 'referral', 'courtesy', 'instagram'));

ALTER TABLE public.notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_kind_check
  CHECK (kind IN ('new_job', 'queue_turn', 'referral', 'suggestion_done', 'courtesy',
                  'article_review', 'article_published', 'article_adjusted', 'article_rejected',
                  'article_removed', 'article_comment', 'instagram_free_month'));

-- Registro do mês grátis: trava de um por conta e controle dos toques de renovação
-- (no máximo 3: popup e e-mail 3 dias antes, popup no dia do fim, depois silêncio).
CREATE TABLE IF NOT EXISTS public.instagram_free_months (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_at timestamptz NOT NULL DEFAULT now(),
  active_until timestamptz NOT NULL,
  popup_ending_seen_at timestamptz,
  popup_ended_seen_at timestamptz,
  email_ending_queued_at timestamptz
);
REVOKE ALL ON public.instagram_free_months FROM anon, authenticated;
GRANT ALL ON public.instagram_free_months TO service_role;
ALTER TABLE public.instagram_free_months ENABLE ROW LEVEL SECURITY;

-- Concede o mês grátis se a conta for elegível. _now é parâmetro interno para o
-- teste do fluxo poder simular janeiro sem mexer no relógio do banco; quem chama
-- de fora é só a função claim_instagram_free_month(), sempre com now().
CREATE OR REPLACE FUNCTION public.grant_instagram_free_month(_user uuid, _now timestamptz)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p record;
  s record;
  till timestamptz;
BEGIN
  SELECT id, created_at, signup_source, signup_campaign INTO p
  FROM public.profiles WHERE id = _user FOR UPDATE;
  IF NOT FOUND THEN RETURN 'sem_perfil'; END IF;
  IF p.signup_source IS DISTINCT FROM 'instagram'
     OR p.signup_campaign IS DISTINCT FROM 'mes-gratis-janeiro' THEN
    RETURN 'sem_origem';
  END IF;
  -- Cadastro em janeiro de 2027, no horário de Brasília.
  IF p.created_at < timestamptz '2027-01-01 00:00:00 America/Sao_Paulo'
     OR p.created_at >= timestamptz '2027-02-01 00:00:00 America/Sao_Paulo' THEN
    RETURN 'fora_da_campanha';
  END IF;
  -- Até 7 dias depois do cadastro para ativar; o mês conta da ativação.
  IF _now < p.created_at OR _now > p.created_at + interval '7 days' THEN
    RETURN 'prazo_ativacao';
  END IF;
  IF EXISTS (SELECT 1 FROM public.instagram_free_months WHERE user_id = _user) THEN
    RETURN 'ja_ganhou';
  END IF;
  SELECT * INTO s FROM public.subscriptions WHERE user_id = _user FOR UPDATE;
  IF FOUND AND s.plan = 'premium' AND (s.active_until IS NULL OR s.active_until > _now) THEN
    -- Já é Premium (pagou ou ganhou de outro jeito): não sobrescreve nada.
    RETURN 'ja_premium';
  END IF;
  till := _now + interval '30 days';
  INSERT INTO public.instagram_free_months (user_id, granted_at, active_until)
  VALUES (_user, _now, till);
  INSERT INTO public.subscriptions (user_id, plan, active_until, plan_term, cancel_requested_at)
  VALUES (_user, 'premium', till, 'instagram', _now)
  ON CONFLICT (user_id) DO UPDATE SET plan = 'premium', active_until = till,
    plan_term = 'instagram', cancel_requested_at = _now, asaas_subscription_id = NULL;
  INSERT INTO public.notifications (user_id, kind, title, body)
  VALUES (_user, 'instagram_free_month', 'Seu mês de Premium grátis está ativo',
          '1 mês de Premium grátis, sem cadastrar cartão. Vale até '
          || to_char(till AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY')
          || '. Quando acabar, sua conta volta para o plano Grátis sozinha, sem cobrança.');
  RETURN 'ativo';
END $$;
REVOKE EXECUTE ON FUNCTION public.grant_instagram_free_month(uuid, timestamptz)
  FROM PUBLIC, anon, authenticated;

-- O app chama depois de registrar a origem (caminho do Google); o banco decide.
CREATE OR REPLACE FUNCTION public.claim_instagram_free_month()
RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT public.grant_instagram_free_month(auth.uid(), now())
$$;
REVOKE EXECUTE ON FUNCTION public.claim_instagram_free_month() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_instagram_free_month() TO authenticated;

-- Cadastro por e-mail já nasce com a origem no perfil; quem entra com o Google
-- grava a origem depois. Nos dois casos a ativação é automática, sem código.
CREATE OR REPLACE FUNCTION public.instagram_free_month_on_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.grant_instagram_free_month(NEW.id, now());
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.instagram_free_month_on_profile() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS instagram_free_month_signup ON public.profiles;
CREATE TRIGGER instagram_free_month_signup AFTER INSERT ON public.profiles
  FOR EACH ROW WHEN (NEW.signup_source = 'instagram' AND NEW.signup_campaign = 'mes-gratis-janeiro')
  EXECUTE FUNCTION public.instagram_free_month_on_profile();
DROP TRIGGER IF EXISTS instagram_free_month_attribution ON public.profiles;
CREATE TRIGGER instagram_free_month_attribution AFTER UPDATE OF signup_source, signup_campaign
  ON public.profiles FOR EACH ROW
  WHEN (NEW.signup_source = 'instagram' AND NEW.signup_campaign = 'mes-gratis-janeiro')
  EXECUTE FUNCTION public.instagram_free_month_on_profile();

-- Estado do mês grátis de quem está logado, para o contador e os popups.
CREATE OR REPLACE FUNCTION public.my_instagram_free_month()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'active_until', g.active_until,
    'popup_ending_seen', g.popup_ending_seen_at IS NOT NULL,
    'popup_ended_seen', g.popup_ended_seen_at IS NOT NULL,
    'still_free_month', EXISTS (
      SELECT 1 FROM public.subscriptions s
      WHERE s.user_id = g.user_id AND s.plan_term = 'instagram'))
  FROM public.instagram_free_months g WHERE g.user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.my_instagram_free_month() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_instagram_free_month() TO authenticated;

-- Marca um popup como visto, uma vez só ('ending' = 3 dias antes, 'ended' = dia do fim).
CREATE OR REPLACE FUNCTION public.mark_instagram_free_month_popup(_which text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _which = 'ending' THEN
    UPDATE public.instagram_free_months SET popup_ending_seen_at = now()
    WHERE user_id = auth.uid() AND popup_ending_seen_at IS NULL;
  ELSIF _which = 'ended' THEN
    UPDATE public.instagram_free_months SET popup_ended_seen_at = now()
    WHERE user_id = auth.uid() AND popup_ended_seen_at IS NULL;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.mark_instagram_free_month_popup(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_instagram_free_month_popup(text) TO authenticated;

-- E-mail de renovação 3 dias antes do fim, uma vez só. Só para quem continua no
-- mês grátis (quem já assinou pago não recebe). Sem e-mail no dia do fim.
CREATE OR REPLACE FUNCTION public.queue_instagram_free_month_ending() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT g.user_id, g.active_until
    FROM public.instagram_free_months g
    JOIN public.subscriptions s ON s.user_id = g.user_id AND s.plan_term = 'instagram'
    WHERE g.email_ending_queued_at IS NULL
      AND g.active_until > now() + interval '2 days'
      AND g.active_until <= now() + interval '3 days'
    FOR UPDATE OF g
  LOOP
    PERFORM public.queue_email(r.user_id, 'instagram_free_month_ending', true,
      jsonb_build_object('ate', to_char(r.active_until AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY')),
      'mes-gratis-fim:' || r.user_id);
    UPDATE public.instagram_free_months SET email_ending_queued_at = now()
    WHERE user_id = r.user_id;
  END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.queue_instagram_free_month_ending() FROM PUBLIC, anon, authenticated;

-- O aviso genérico de "Premium termina em 7 dias" não vale para o mês grátis:
-- ele tem o próprio e-mail 3 dias antes, e só ele.
CREATE OR REPLACE FUNCTION public.queue_premium_ending() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT user_id, active_until, plan_term FROM public.subscriptions
    WHERE plan = 'premium' AND active_until BETWEEN now() + interval '6 days' AND now() + interval '7 days'
      AND plan_term <> 'instagram'
      AND (plan_term = 'annual' OR cancel_requested_at IS NOT NULL)
  LOOP
    PERFORM public.queue_email(r.user_id, 'premium_ending', true,
      jsonb_build_object('ate', to_char(r.active_until AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY'), 'anual', r.plan_term = 'annual'),
      'ending:' || r.user_id || ':' || to_char(r.active_until, 'YYYY-MM-DD'));
  END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.queue_premium_ending() FROM PUBLIC, anon, authenticated;

SELECT cron.schedule('beecos-mes-gratis-fim', '0 13 * * *',
  $$ SELECT public.queue_instagram_free_month_ending() $$);
