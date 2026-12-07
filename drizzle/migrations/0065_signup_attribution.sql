-- Origem e intenção de entrada do cadastro. O app manda `utm_source/medium/campaign/content` e
-- `papel` nos metadados do signUp; o gatilho de novo usuário grava em `profiles`. Quem entra com
-- o Google não passa pelo signUp: o app grava depois, pelo próprio dono (RLS), só o que está
-- vazio. O papel é só a intenção de entrada (o mesmo perfil contrata e oferece serviços) e
-- nunca pode travar função nenhuma. Aplicar em produção ANTES de publicar o código que lê
-- estas colunas.

ALTER TABLE public.profiles
  ADD COLUMN signup_source text,
  ADD COLUMN signup_medium text,
  ADD COLUMN signup_campaign text,
  ADD COLUMN signup_content text,
  ADD COLUMN signup_role text CHECK (signup_role IN ('cliente', 'prestador'));

-- Valor de UTM válido: texto curto, sem caracteres de controle.
CREATE OR REPLACE FUNCTION public.clean_utm(v text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN v IS NULL THEN NULL
    WHEN length(btrim(v)) = 0 OR length(btrim(v)) > 100 THEN NULL
    WHEN btrim(v) ~ '[[:cntrl:]]' THEN NULL
    ELSE btrim(v) END
$$;
REVOKE EXECUTE ON FUNCTION public.clean_utm(text) FROM PUBLIC, anon, authenticated;

-- Versão atual do gatilho (antes na 0023), estendida para ler a origem e o papel dos metadados.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  wanted text := lower(btrim(coalesce(NEW.raw_user_meta_data->>'username', '')));
  fname text := COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '');
  tv text := NEW.raw_user_meta_data->>'terms_version';
  utm_src text := public.clean_utm(NEW.raw_user_meta_data->>'utm_source');
  utm_med text := public.clean_utm(NEW.raw_user_meta_data->>'utm_medium');
  utm_cmp text := public.clean_utm(NEW.raw_user_meta_data->>'utm_campaign');
  utm_cnt text := public.clean_utm(NEW.raw_user_meta_data->>'utm_content');
  role text := CASE WHEN NEW.raw_user_meta_data->>'papel' IN ('cliente', 'prestador')
    THEN NEW.raw_user_meta_data->>'papel' ELSE NULL END;
BEGIN
  IF tv IS NOT DISTINCT FROM public.current_terms_version() THEN
    PERFORM set_config('app.terms_ok', 'on', true);
  ELSE
    tv := NULL;
  END IF;
  IF wanted <> '' AND public.is_valid_username(wanted)
     AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE slug = wanted) THEN
    BEGIN
      INSERT INTO public.profiles (id, full_name, slug, terms_version, terms_accepted_at,
        signup_source, signup_medium, signup_campaign, signup_content, signup_role)
      VALUES (NEW.id, fname, wanted, tv, CASE WHEN tv IS NULL THEN NULL ELSE now() END,
        utm_src, utm_med, utm_cmp, utm_cnt, role)
      ON CONFLICT (id) DO NOTHING;
      PERFORM set_config('app.terms_ok', 'off', true);
      RETURN NEW;
    EXCEPTION WHEN unique_violation THEN
      NULL;
    END;
  END IF;
  INSERT INTO public.profiles (id, full_name, terms_version, terms_accepted_at,
    signup_source, signup_medium, signup_campaign, signup_content, signup_role)
  VALUES (NEW.id, fname, tv, CASE WHEN tv IS NULL THEN NULL ELSE now() END,
    utm_src, utm_med, utm_cmp, utm_cnt, role)
  ON CONFLICT (id) DO NOTHING;
  PERFORM set_config('app.terms_ok', 'off', true);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
