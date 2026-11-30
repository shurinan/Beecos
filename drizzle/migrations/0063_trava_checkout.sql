-- Trava curta de checkout: impede que duas abas (ou dois toques) criem duas assinaturas ou
-- cobranças ao mesmo tempo para a mesma pessoa. A função asaas-checkout pede a trava antes de
-- falar com o Asaas e solta no fim; se algo travar, ela vence sozinha em 60 segundos.
CREATE TABLE IF NOT EXISTS public.checkout_claims (
  user_id uuid NOT NULL,
  kind text NOT NULL,
  ref text NOT NULL DEFAULT '',
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (user_id, kind, ref)
);
ALTER TABLE public.checkout_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.checkout_claims FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.checkout_claims TO service_role;

-- true = a trava é sua; false = outra requisição está criando a mesma cobrança agora
CREATE OR REPLACE FUNCTION public.claim_checkout(_user uuid, _kind text, _ref text DEFAULT '', _seconds integer DEFAULT 60)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE got boolean;
BEGIN
  INSERT INTO public.checkout_claims AS c (user_id, kind, ref, expires_at)
  VALUES (_user, _kind, coalesce(_ref, ''), now() + make_interval(secs => least(greatest(_seconds, 5), 120)))
  ON CONFLICT (user_id, kind, ref)
  DO UPDATE SET expires_at = excluded.expires_at WHERE c.expires_at < now()
  RETURNING true INTO got;
  RETURN coalesce(got, false);
END $$;

CREATE OR REPLACE FUNCTION public.release_checkout(_user uuid, _kind text, _ref text DEFAULT '')
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.checkout_claims WHERE user_id = _user AND kind = _kind AND ref = coalesce(_ref, '')
$$;

REVOKE EXECUTE ON FUNCTION public.claim_checkout(uuid, text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.release_checkout(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_checkout(uuid, text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_checkout(uuid, text, text) TO service_role;
