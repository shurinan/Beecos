-- O e-mail "tem interesse" ganha a cidade do anúncio/vaga na caixa de dados do novo
-- modelo visual. A cidade passa por public_city() (mesma regra das páginas públicas):
-- CEP, rua ou qualquer texto de endereço vira '' e a caixa simplesmente não mostra a linha.
CREATE OR REPLACE FUNCTION public.email_on_conversation_post() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record; c record; quem uuid;
BEGIN
  SELECT id, user_id, title, price, kind, city INTO p FROM public.posts WHERE id = NEW.post_id;
  SELECT user_a, user_b INTO c FROM public.conversations WHERE id = NEW.conversation_id;
  IF p.user_id IS NULL OR c.user_a IS NULL THEN RETURN NEW; END IF;
  quem := CASE WHEN c.user_a = p.user_id THEN c.user_b ELSE c.user_a END;
  IF quem IS NULL OR quem = p.user_id THEN RETURN NEW; END IF;
  PERFORM public.queue_email(p.user_id, 'interest', false,
    jsonb_build_object('quem', public.person_name(quem), 'vaga', p.title, 'valor', p.price, 'tipo', p.kind,
      'cidade', public.public_city(p.city)),
    'interest:' || NEW.conversation_id || ':' || NEW.post_id);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.email_on_conversation_post() FROM PUBLIC, anon, authenticated;
