-- 1) O limite de vagas do plano grátis (2 por mês) passa a contar um registro próprio, que não some
--    quando a pessoa apaga a vaga. Antes, apagar e publicar de novo burlava o limite.
CREATE TABLE IF NOT EXISTS public.job_post_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS job_post_log_user_month ON public.job_post_log (user_id, created_at);
ALTER TABLE public.job_post_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.job_post_log FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.job_post_log TO service_role;

-- vagas que já existem entram no registro (uma vez só)
INSERT INTO public.job_post_log (user_id, created_at)
SELECT p.user_id, p.created_at FROM public.posts p
WHERE p.kind = 'job' AND NOT EXISTS (SELECT 1 FROM public.job_post_log);

CREATE OR REPLACE FUNCTION public.log_job_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.kind = 'job' THEN
    INSERT INTO public.job_post_log (user_id, created_at) VALUES (NEW.user_id, NEW.created_at);
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS posts_log_job ON public.posts;
CREATE TRIGGER posts_log_job AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.log_job_post();

CREATE OR REPLACE FUNCTION public.enforce_job_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.kind = 'job' AND NOT public.is_premium(NEW.user_id) THEN
    IF (SELECT count(*) FROM public.job_post_log
        WHERE user_id = NEW.user_id AND created_at >= date_trunc('month', now())) >= 2 THEN
      RAISE EXCEPTION 'LIMITE_VAGAS';
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- a tela pergunta ao banco quantas vagas a pessoa já publicou no mês (mesma conta do limite)
CREATE OR REPLACE FUNCTION public.my_jobs_this_month()
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::integer FROM public.job_post_log
  WHERE user_id = auth.uid() AND created_at >= date_trunc('month', now())
$$;
REVOKE EXECUTE ON FUNCTION public.my_jobs_this_month() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_jobs_this_month() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.log_job_post() FROM PUBLIC, anon, authenticated;

-- 2) Limites de tamanho no banco para textos que aparecem para todos (a tela já limita; agora o banco também)
ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_title_len;
ALTER TABLE public.posts ADD CONSTRAINT posts_title_len CHECK (char_length(title) <= 80);
ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_description_len;
ALTER TABLE public.posts ADD CONSTRAINT posts_description_len CHECK (char_length(description) <= 600);
ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_city_len;
ALTER TABLE public.posts ADD CONSTRAINT posts_city_len CHECK (char_length(city) <= 60);
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_full_name_len;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_full_name_len CHECK (char_length(full_name) <= 200);
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_bio_len;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_bio_len CHECK (char_length(bio) <= 1000);
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_city_len;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_city_len CHECK (char_length(city) <= 60);
