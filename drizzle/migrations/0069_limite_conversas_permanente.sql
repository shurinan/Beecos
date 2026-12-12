-- O limite de conversas do plano grátis (5 novas por mês) passa a contar um registro
-- próprio de criação, que não some quando a conversa é excluída de verdade no banco.
-- Antes, enforce_chat_limit contava as linhas ainda existentes em conversations:
-- arquivar ou "excluir" pela tela só esconde a conversa (conversation_prefs) e não
-- devolvia cota, mas apagar a linha da conversa devolveria. Uma vez iniciada, conta.
-- Aplicar antes de publicar o front que lê my_chats_this_month (junto da 0068).
CREATE TABLE IF NOT EXISTS public.conversation_start_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conversation_start_log_user_month
  ON public.conversation_start_log (user_id, created_at);
ALTER TABLE public.conversation_start_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.conversation_start_log FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.conversation_start_log TO service_role;

-- Conversas que já existem entram no registro (uma vez só). Conversas apagadas
-- de verdade antes desta migração não têm como ser recuperadas para a conta.
INSERT INTO public.conversation_start_log (user_id, created_at)
SELECT c.user_a, c.created_at FROM public.conversations c
WHERE NOT EXISTS (SELECT 1 FROM public.conversation_start_log);

CREATE OR REPLACE FUNCTION public.log_conversation_start()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.conversation_start_log (user_id, created_at)
  VALUES (NEW.user_a, NEW.created_at);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS conversations_log_start ON public.conversations;
CREATE TRIGGER conversations_log_start AFTER INSERT ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.log_conversation_start();

CREATE OR REPLACE FUNCTION public.enforce_chat_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_premium(NEW.user_a) THEN
    -- Serializa criações simultâneas da mesma pessoa: sem isso, duas conversas
    -- abertas ao mesmo tempo poderiam passar juntas do limite antes do registro.
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_a::text, 0));
    IF (SELECT count(*) FROM public.conversation_start_log
        WHERE user_id = NEW.user_a AND created_at >= date_trunc('month', now())) >= 5 THEN
      RAISE EXCEPTION 'LIMITE_CHATS';
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- A tela pergunta ao banco quantas conversas novas a pessoa já iniciou no mês
-- (mesma conta do limite: excluir ou arquivar não devolve a cota).
CREATE OR REPLACE FUNCTION public.my_chats_this_month()
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::integer FROM public.conversation_start_log
  WHERE user_id = auth.uid() AND created_at >= date_trunc('month', now())
$$;
REVOKE EXECUTE ON FUNCTION public.my_chats_this_month() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_chats_this_month() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.log_conversation_start() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_chat_limit() FROM PUBLIC, anon, authenticated;
