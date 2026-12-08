-- Vaga rápida: qualquer visitante publica uma vaga sem criar conta; o cadastro só acontece
-- quando um prestador se interessa e o postador quer conversar. Reaproveita a tabela de posts
-- (autor nulo) e guarda o contato do convidado e o token de resgate numa tabela própria, porque
-- o app lê posts com `select("*")` — se o contato ficasse em posts, ele vazaria para todo visitante.
-- Aplicar em produção ANTES de publicar o código que usa estas funções. O aviso ao postador sai
-- pelo e-mail do app (função send-emails, tipo quick_interest); WhatsApp não tem integração.
-- Depende de 0000 (posts), 0011 (open_conversation), 0030/0044 (report_content), 0047 (email_outbox),
-- 0048 (email_on_conversation_post), 0064 (log_job_post) e 0065 (clean_utm, signup_*).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) A vaga rápida não tem autor: user_id passa a aceitar nulo. O único jeito de criar uma vaga
--    sem autor é a função create_quick_post (o RLS continua exigindo auth.uid() = user_id no insert
--    direto), então nenhuma vaga normal fica sem dono por acidente.
ALTER TABLE public.posts ALTER COLUMN user_id DROP NOT NULL;

-- 2) Contato do convidado, token de resgate e origem da visita. Ninguém lê direto pelo app
--    (só as funções SECURITY DEFINER desta migration): o contato nunca aparece em tela pública.
CREATE TABLE public.quick_post_guests (
  post_id uuid PRIMARY KEY REFERENCES public.posts(id) ON DELETE CASCADE,
  guest_email text,
  guest_phone text,
  claim_token_hash text,
  claim_expires_at timestamptz,
  guest_utm jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT quick_guest_contact CHECK (guest_email IS NOT NULL OR guest_phone IS NOT NULL)
);
CREATE INDEX quick_guest_email_idx ON public.quick_post_guests (guest_email, created_at)
  WHERE guest_email IS NOT NULL;
CREATE INDEX quick_guest_phone_idx ON public.quick_post_guests (guest_phone, created_at)
  WHERE guest_phone IS NOT NULL;
CREATE UNIQUE INDEX quick_guest_token_idx ON public.quick_post_guests (claim_token_hash)
  WHERE claim_token_hash IS NOT NULL;
REVOKE ALL ON public.quick_post_guests FROM anon, authenticated;
GRANT ALL ON public.quick_post_guests TO service_role;
ALTER TABLE public.quick_post_guests ENABLE ROW LEVEL SECURITY;

-- 3) Quem se interessou por uma vaga rápida (ainda não há conversa: o postador não tem conta).
CREATE TABLE public.quick_post_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, user_id)
);
CREATE INDEX quick_interests_post_idx ON public.quick_post_interests (post_id, created_at);
REVOKE ALL ON public.quick_post_interests FROM anon, authenticated;
GRANT ALL ON public.quick_post_interests TO service_role;
ALTER TABLE public.quick_post_interests ENABLE ROW LEVEL SECURITY;

-- 4) O e-mail de aviso ao convidado não tem conta: user_id da fila passa a aceitar nulo.
--    A função send-emails não usa user_id para enviar (só to_email), então nada muda nela.
ALTER TABLE public.email_outbox ALTER COLUMN user_id DROP NOT NULL;

-- 5) E-mail para um endereço qualquer (convidados). Igual ao queue_email, mas sem conta nem
--    preferências: o aviso de interesse é o único canal do convidado, então chega sempre.
CREATE OR REPLACE FUNCTION public.queue_guest_email(_email text, _kind text, _essential boolean, _payload jsonb, _dedupe text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE addr text;
BEGIN
  addr := lower(btrim(coalesce(_email, '')));
  IF addr = '' OR addr !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RETURN; END IF;
  INSERT INTO public.email_outbox (user_id, to_email, kind, essential, payload, dedupe_key)
  VALUES (NULL, addr, _kind, _essential, coalesce(_payload, '{}'::jsonb) || jsonb_build_object('nome', 'você'), _dedupe)
  ON CONFLICT (dedupe_key) DO NOTHING;
EXCEPTION WHEN others THEN
  RAISE WARNING 'queue_guest_email %: %', _kind, SQLERRM;
END $$;
REVOKE EXECUTE ON FUNCTION public.queue_guest_email(text, text, boolean, jsonb, text) FROM PUBLIC, anon, authenticated;

-- 6) O registro de vagas do plano (0064) não aceita user_id nulo: vaga rápida não entra no limite.
CREATE OR REPLACE FUNCTION public.log_job_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.kind = 'job' AND NEW.user_id IS NOT NULL THEN
    INSERT INTO public.job_post_log (user_id, created_at) VALUES (NEW.user_id, NEW.created_at);
  END IF;
  RETURN NEW;
END $$;

-- 7) Denunciar uma vaga rápida: o dono é nulo, então a denúncia vale sem reported_id e sem
--    vigilância para o denunciado (não há conta). Versão atual da 0044, com esse ajuste.
CREATE OR REPLACE FUNCTION public.report_content(_type text, _target uuid, _reason text, _details text DEFAULT '')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); label text; owner uuid; rid uuid; u uuid; r text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'NAO_AUTENTICADO' USING ERRCODE = '28000'; END IF;
  IF (SELECT count(*) FROM public.reports WHERE reporter_id = me AND bad_faith AND reviewed_at > now() - interval '90 days') >= 2 THEN
    RAISE EXCEPTION 'DENUNCIAS_SUSPENSAS' USING ERRCODE = '42501';
  END IF;
  IF _type = 'post' THEN
    SELECT left(title, 120), user_id INTO label, owner FROM public.posts WHERE id = _target AND hidden_at IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'DENUNCIA_INVALIDA' USING ERRCODE = '22023'; END IF;
  ELSIF _type = 'profile' THEN
    SELECT left(coalesce(nullif(slug, ''), full_name, ''), 120), id INTO label, owner FROM public.profiles WHERE id = _target;
    IF NOT FOUND THEN RAISE EXCEPTION 'DENUNCIA_INVALIDA' USING ERRCODE = '22023'; END IF;
  ELSIF _type = 'channel' THEN
    SELECT left(name, 120), owner_id INTO label, owner FROM public.channels WHERE id = _target AND hidden_at IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'DENUNCIA_INVALIDA' USING ERRCODE = '22023'; END IF;
  ELSE
    RAISE EXCEPTION 'DENUNCIA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  -- vaga rápida não tem dono: a denúncia segue sem reported_id (o dono nulo não é "não achado")
  IF owner IS NULL AND _type <> 'post' THEN RAISE EXCEPTION 'DENUNCIA_INVALIDA' USING ERRCODE = '22023'; END IF;
  IF owner = me THEN RAISE EXCEPTION 'DENUNCIA_PROPRIA' USING ERRCODE = '22023'; END IF;
  IF _reason NOT IN ('golpe', 'ofensivo', 'falso', 'contato_externo', 'outro') THEN
    RAISE EXCEPTION 'DENUNCIA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF (SELECT count(*) FROM public.reports WHERE reporter_id = me AND created_at > now() - interval '1 day') >= 10 THEN
    RAISE EXCEPTION 'DENUNCIAS_DEMAIS' USING ERRCODE = '54000';
  END IF;
  BEGIN
    INSERT INTO public.reports (reporter_id, reported_id, target_type, target_id, target_label, reason, details)
    VALUES (me, owner, _type, _target, coalesce(label, ''), _reason, left(coalesce(_details, ''), 500))
    RETURNING id INTO rid;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'DENUNCIA_REPETIDA' USING ERRCODE = '23505';
  END;
  FOREACH u IN ARRAY ARRAY[me, owner] LOOP
    IF u IS NULL THEN CONTINUE; END IF;
    r := CASE WHEN u = me THEN 'reporter' ELSE 'reported' END;
    IF NOT EXISTS (SELECT 1 FROM public.moderators WHERE user_id = u) AND NOT public.is_on_hold(u) THEN
      INSERT INTO public.account_holds (user_id, report_id, role, ends_at)
      VALUES (u, rid, r, now() + make_interval(hours => public.hold_hours()));
    END IF;
  END LOOP;
  RETURN rid;
END $$;

-- 8) Publicar uma vaga rápida, sem login. Devolve id, slug e o token de resgate (só aqui o token
--    cru sai do banco: quem criou guarda o link; depois só o hash fica guardado).
--    Proteção: 1 vaga por contato por dia, campo isca contra robô e os mesmos limites de texto
--    da publicação normal. Expira em 14 dias (o gatilho de prazo da 0044 mantém o valor).
CREATE OR REPLACE FUNCTION public.create_quick_post(
  _title text, _description text, _city text, _price text,
  _profession_id uuid, _service_id uuid,
  _email text, _phone text, _utm jsonb, _hp text DEFAULT ''
) RETURNS TABLE (id uuid, slug text, token text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t text := btrim(coalesce(_title, ''));
  d text := btrim(coalesce(_description, ''));
  c text := btrim(coalesce(_city, ''));
  p text := btrim(coalesce(_price, ''));
  em text := lower(btrim(coalesce(_email, '')));
  ph text := regexp_replace(coalesce(_phone, ''), '\D', '', 'g');
  utm jsonb;
  tok text; h text; pid uuid; slg text;
BEGIN
  IF _hp IS NOT NULL AND btrim(_hp) <> '' THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF char_length(t) < 3 OR char_length(t) > 80
     OR char_length(d) > 600
     OR char_length(c) < 2 OR char_length(c) > 60
     OR char_length(p) > 60 THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF _profession_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.professions WHERE id = _profession_id) THEN
    RAISE EXCEPTION 'VAGA_RAPIDA_INVALIDA' USING ERRCODE = '22023';
  END IF;
  IF _service_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.services WHERE id = _service_id) THEN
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
  IF public.contains_blocked_term(t) OR public.contains_blocked_term(d) THEN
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
    VALUES ('job', NULL, t, d, c, CASE WHEN p = '' THEN 'A combinar' ELSE p END, 1, _profession_id, _service_id, '', now() + interval '14 days')
    RETURNING posts.id, posts.slug INTO pid, slg;
  INSERT INTO public.quick_post_guests (post_id, guest_email, guest_phone, claim_token_hash, claim_expires_at, guest_utm)
    VALUES (pid, nullif(em, ''), nullif(ph, ''), h, now() + interval '7 days', utm);
  RETURN QUERY SELECT pid, slg, tok;
END $$;
REVOKE ALL ON FUNCTION public.create_quick_post(text, text, text, text, uuid, uuid, text, text, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_quick_post(text, text, text, text, uuid, uuid, text, text, jsonb, text) TO anon, authenticated;

-- 9) "Tenho interesse" numa vaga rápida: registra o interesse e avisa o postador por e-mail
--    (só se ele informou e-mail; sem e-mail não há como avisar). Cada interesse gera um token
--    de resgate novo, válido por 7 dias, e o link vai no e-mail. Sem WhatsApp: não há integração.
CREATE OR REPLACE FUNCTION public.express_quick_post_interest(_post uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  p record; g_email text;
  tok text; h text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'NAO_AUTENTICADO' USING ERRCODE = '28000'; END IF;
  SELECT id, title, price INTO p FROM public.posts
    WHERE id = _post AND kind = 'job' AND user_id IS NULL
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
      SET claim_token_hash = h, claim_expires_at = now() + interval '7 days'
      WHERE post_id = _post;
    PERFORM public.queue_guest_email(g_email, 'quick_interest', true,
      jsonb_build_object(
        'quem', public.person_name(me),
        'vaga', p.title, 'valor', p.price, 'tipo', 'job',
        'link', '/resgatar?token=' || tok),
      'quick_interest:' || _post::text || ':' || me::text);
  END IF;
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.express_quick_post_interest(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.express_quick_post_interest(uuid) TO authenticated;

-- 10) Já demonstrou interesse nesta vaga rápida? (para o botão ficar marcado)
CREATE OR REPLACE FUNCTION public.my_quick_post_interest(_post uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.quick_post_interests WHERE post_id = _post AND user_id = auth.uid())
$$;
REVOKE ALL ON FUNCTION public.my_quick_post_interest(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_quick_post_interest(uuid) TO authenticated;

-- 11) Ler um link de resgate: devolve a vaga, o e-mail do convidado (para pré-preencher o
--     cadastro), se esse e-mail já tem conta, a origem guardada na vaga e quem já se interessou.
CREATE OR REPLACE FUNCTION public.lookup_quick_post_claim(_token text)
RETURNS TABLE (post_id uuid, post_slug text, title text, guest_email text, has_account boolean, utm jsonb, interested_names text[])
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h text;
BEGIN
  IF _token IS NULL OR btrim(_token) = '' THEN RETURN; END IF;
  h := encode(digest(btrim(_token), 'sha256'), 'hex');
  RETURN QUERY
  SELECT p.id, p.slug, p.title, g.guest_email,
         EXISTS (SELECT 1 FROM auth.users u WHERE u.email = g.guest_email),
         g.guest_utm,
         (SELECT coalesce(array_agg(public.person_name(q.user_id) ORDER BY q.created_at), '{}'::text[])
          FROM public.quick_post_interests q WHERE q.post_id = p.id)
  FROM public.posts p JOIN public.quick_post_guests g ON g.post_id = p.id
  WHERE g.claim_token_hash = h
    AND g.claim_expires_at > now()
    AND p.user_id IS NULL AND p.kind = 'job'
    AND p.hidden_at IS NULL AND p.closed_at IS NULL
    AND (p.expires_at IS NULL OR p.expires_at > now());
END $$;
REVOKE ALL ON FUNCTION public.lookup_quick_post_claim(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_quick_post_claim(text) TO anon, authenticated;

-- 12) Resgatar: a vaga passa a ser da conta de quem chama (só se o e-mail da conta for o mesmo
--     do contato, quando há e-mail), e abre a conversa com cada interessado. O token é de uso
--     único. Devolve o slug da vaga e a primeira pessoa para conversar (para cair direto no chat).
CREATE OR REPLACE FUNCTION public.claim_quick_post(_token text)
RETURNS TABLE (post_slug text, other_user_id uuid, other_user_slug text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  WHERE g.claim_token_hash = h AND g.claim_expires_at > now()
    AND p.user_id IS NULL AND p.kind = 'job'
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
REVOKE ALL ON FUNCTION public.claim_quick_post(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_quick_post(text) TO authenticated;
