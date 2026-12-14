-- Vaga rápida do prestador: quem faz bico divulga o serviço sem criar conta
-- (/vaga-rapida?tipo=prestador, botão "Conhece quem faz bico? Chama pro Beecos").
-- É o mesmo desenho da vaga rápida de cliente (0066/0071), só muda o tipo do anúncio:
-- 'available' (disponibilidade) em vez de 'job'. Mesmas proteções: campo isca, 1 por
-- contato/dia, filtro de termos, expiração em 14 dias, contato oculto em
-- quick_post_guests e resgate por token/link mágico — ao assumir, o anúncio passa a
-- ser da conta do prestador e as conversas com interessados abrem.
-- Aplicar em produção ANTES de publicar o código que manda _kind (o código antigo,
-- sem _kind, continua funcionando pelo valor padrão 'job', então a ordem segura é:
-- SQL primeiro, deploy depois). O texto do e-mail de interesse para 'available' está
-- na função send-emails; republicá-la é opcional para funcionar (sem republicar, o
-- aviso sai com o texto de vaga) e pode gastar crédito do Lovable — decidir à parte.

-- A assinatura ganha _kind com padrão: derruba a antiga para não ficar ambígua.
DROP FUNCTION IF EXISTS public.create_quick_post(text, text, text, text, uuid, uuid, text, text, jsonb, text);

CREATE FUNCTION public.create_quick_post(
  _title text, _description text, _city text, _price text,
  _profession_id uuid, _service_id uuid,
  _email text, _phone text, _utm jsonb, _hp text DEFAULT '',
  _kind text DEFAULT 'job'
) RETURNS TABLE (id uuid, slug text, token text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  t text := btrim(coalesce(_title, ''));
  d text := btrim(coalesce(_description, ''));
  c text := btrim(coalesce(_city, ''));
  p text := btrim(coalesce(_price, ''));
  em text := lower(btrim(coalesce(_email, '')));
  ph text := regexp_replace(coalesce(_phone, ''), '\D', '', 'g');
  utm jsonb;
  tok text; h text; pid uuid; slg text;
  k text := coalesce(nullif(btrim(coalesce(_kind, '')), ''), 'job');
BEGIN
  IF _hp IS NOT NULL AND btrim(_hp) <> '' THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF k NOT IN ('job', 'available') THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF char_length(t) < 3 OR char_length(t) > 80
     OR char_length(d) > 600
     OR char_length(c) < 2 OR char_length(c) > 60
     OR char_length(p) > 60 THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF _profession_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.professions p WHERE p.id = _profession_id) THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF _service_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.services s WHERE s.id = _service_id) THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF em <> '' AND (char_length(em) > 100 OR em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF ph <> '' AND char_length(ph) NOT IN (10, 11) THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF em = '' AND ph = '' THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_SEM_CONTATO' USING ERRCODE = '22023';
  END IF;
  -- o gatilho de moderação não filtra sem usuário logado (o visitante não tem conta),
  -- então a função confere aqui: golpe e ofensa não entram nem pela vaga rápida
  IF public.contains_blocked_term(t) OR public.contains_blocked_term(d)
     OR public.contains_blocked_term(c) OR public.contains_blocked_term(p) THEN
    RAISE EXCEPTION 'TEXTO_BLOQUEADO' USING ERRCODE = 'P0001';
  END IF;
  IF em <> '' AND EXISTS (
    SELECT 1 FROM public.posts po JOIN public.quick_post_guests g ON g.post_id = po.id
    WHERE g.guest_email = em AND po.created_at >= now() - interval '24 hours') THEN
    RAISE EXCEPTION 'LIMITE_VAGA_RAPIDA' USING ERRCODE = '54000';
  END IF;
  IF ph <> '' AND EXISTS (
    SELECT 1 FROM public.posts po JOIN public.quick_post_guests g ON g.post_id = po.id
    WHERE g.guest_phone = ph AND po.created_at >= now() - interval '24 hours') THEN
    RAISE EXCEPTION 'LIMITE_VAGA_RAPIDA' USING ERRCODE = '54000';
  END IF;
  utm := jsonb_build_object(
    'source', public.clean_utm(_utm ->> 'source'),
    'medium', public.clean_utm(_utm ->> 'medium'),
    'campaign', public.clean_utm(_utm ->> 'campaign'),
    'content', public.clean_utm(_utm ->> 'content'));
  IF (utm ->> 'source') IS NULL AND (utm ->> 'medium') IS NULL
     AND (utm ->> 'campaign') IS NULL AND (utm ->> 'content') IS NULL THEN
    utm := NULL;
  END IF;
  tok := encode(gen_random_bytes(32), 'hex');
  h := encode(digest(tok, 'sha256'), 'hex');
  INSERT INTO public.posts (kind, user_id, title, description, city, price, vacancies,
      profession_id, service_id, slug, expires_at)
    VALUES (k, NULL, t, d, c, CASE WHEN p = '' THEN 'A combinar' ELSE p END, 1, _profession_id, _service_id, '', now() + interval '14 days')
    RETURNING posts.id, posts.slug INTO pid, slg;
  INSERT INTO public.quick_post_guests (post_id, guest_email, guest_phone, claim_token_hash, claim_expires_at, guest_utm)
    VALUES (pid, nullif(em, ''), nullif(ph, ''), h, now() + interval '14 days', utm);
  RETURN QUERY SELECT pid, slg, tok;
END $$;

REVOKE ALL ON FUNCTION public.create_quick_post(text, text, text, text, uuid, uuid, text, text, jsonb, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_quick_post(text, text, text, text, uuid, uuid, text, text, jsonb, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.express_quick_post_interest(_post uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  me uuid := auth.uid();
  p record; g_email text;
  tok text; h text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'NAO_AUTENTICADO' USING ERRCODE = '28000'; END IF;
  SELECT id, title, price, kind INTO p FROM public.posts
    WHERE id = _post AND user_id IS NULL
      AND hidden_at IS NULL AND closed_at IS NULL
      AND (expires_at IS NULL OR expires_at > now());
  IF NOT FOUND THEN RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023'; END IF;
  INSERT INTO public.quick_post_interests (post_id, user_id) VALUES (_post, me)
    ON CONFLICT (post_id, user_id) DO NOTHING;
  IF NOT FOUND THEN RETURN 'already'; END IF;
  SELECT guest_email INTO g_email FROM public.quick_post_guests WHERE post_id = _post;
  IF g_email IS NOT NULL AND g_email <> '' THEN
    tok := encode(gen_random_bytes(32), 'hex');
    h := encode(digest(tok, 'sha256'), 'hex');
    UPDATE public.quick_post_guests
      SET claim_old_hashes = (array_append(claim_old_hashes, claim_token_hash))[greatest(1, cardinality(claim_old_hashes) - 18):],
          claim_token_hash = h, claim_expires_at = now() + interval '14 days'
      WHERE post_id = _post;
    PERFORM public.queue_guest_email(g_email, 'quick_interest', true,
      jsonb_build_object(
        'quem', public.person_name(me),
        'vaga', p.title, 'valor', p.price, 'tipo', p.kind,
        'link', '/resgatar?token=' || tok),
      'quick_interest:' || _post::text || ':' || me::text);
  END IF;
  RETURN 'ok';
END $$;

DROP FUNCTION IF EXISTS public.lookup_quick_post_claim(text);
CREATE FUNCTION public.lookup_quick_post_claim(_token text)
RETURNS TABLE (post_id uuid, post_slug text, title text, guest_email text, has_account boolean, utm jsonb, interested_names text[], kind text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE h text;
BEGIN
  IF _token IS NULL OR btrim(_token) = '' THEN RETURN; END IF;
  h := encode(digest(btrim(_token), 'sha256'), 'hex');
  RETURN QUERY
  SELECT p.id, p.slug, p.title, g.guest_email,
         EXISTS (SELECT 1 FROM auth.users u WHERE u.email = g.guest_email),
         g.guest_utm,
         (SELECT coalesce(array_agg(public.person_name(q.user_id) ORDER BY q.created_at), '{}'::text[])
          FROM public.quick_post_interests q WHERE q.post_id = p.id),
         p.kind
  FROM public.posts p JOIN public.quick_post_guests g ON g.post_id = p.id
  WHERE (g.claim_token_hash = h OR h = ANY (g.claim_old_hashes))
    AND g.claim_expires_at > now()
    AND p.user_id IS NULL
    AND p.hidden_at IS NULL AND p.closed_at IS NULL
    AND (p.expires_at IS NULL OR p.expires_at > now());
END $$;
REVOKE ALL ON FUNCTION public.lookup_quick_post_claim(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_quick_post_claim(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_quick_post(_token text)
RETURNS TABLE (post_slug text, other_user_id uuid, other_user_slug text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  me uuid := auth.uid();
  h text; pid uuid; pslug text; g_email text; my_email text;
  r record; cid uuid; first_other uuid; first_slug text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'NAO_AUTENTICADO' USING ERRCODE = '28000'; END IF;
  IF _token IS NULL OR btrim(_token) = '' THEN RAISE EXCEPTION 'RESGATE_INVALIDO' USING ERRCODE = '22023'; END IF;
  h := encode(digest(btrim(_token), 'sha256'), 'hex');
  SELECT p.id, p.slug, g.guest_email INTO pid, pslug, g_email
  FROM public.posts p JOIN public.quick_post_guests g ON g.post_id = p.id
  WHERE (g.claim_token_hash = h OR h = ANY (g.claim_old_hashes)) AND g.claim_expires_at > now()
    AND p.user_id IS NULL
    AND p.hidden_at IS NULL AND p.closed_at IS NULL
    AND (p.expires_at IS NULL OR p.expires_at > now());
  IF NOT FOUND THEN RAISE EXCEPTION 'RESGATE_INVALIDO' USING ERRCODE = '22023'; END IF;
  IF g_email IS NOT NULL AND g_email <> '' THEN
    SELECT lower(btrim(email)) INTO my_email FROM auth.users WHERE id = me;
    IF my_email IS DISTINCT FROM g_email THEN
      RAISE EXCEPTION 'RESGATE_EMAIL_DIFERENTE' USING ERRCODE = '22023';
    END IF;
  END IF;
  UPDATE public.posts SET user_id = me WHERE id = pid;
  DELETE FROM public.quick_post_guests WHERE post_id = pid;
  FOR r IN SELECT user_id FROM public.quick_post_interests WHERE post_id = pid ORDER BY created_at LOOP
    BEGIN
      cid := public.open_conversation(r.user_id, pid);
      DELETE FROM public.quick_post_interests WHERE post_id = pid AND user_id = r.user_id;
      IF first_other IS NULL THEN
        first_other := r.user_id;
        SELECT slug INTO first_slug FROM public.profiles WHERE id = r.user_id;
      END IF;
    EXCEPTION WHEN others THEN
      -- o limite de chats do plano grátis pode barrar um interessado; a conversa fica para
      -- depois, pela vaga, que agora é uma vaga normal (o interesse continua registrado)
      NULL;
    END;
  END LOOP;
  RETURN QUERY SELECT pslug, first_other, first_slug;
END $$;
