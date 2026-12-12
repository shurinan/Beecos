-- Fotos do anúncio para todos: até 3 no plano Grátis e até 10 no Premium.
-- Antes (0036), só Premium podia enviar, com teto de 5. Aplicar antes de publicar
-- o front que oferece fotos ao plano Grátis e o teto de 10 ao Premium.

DROP POLICY IF EXISTS "photos own insert" ON public.post_photos;
CREATE POLICY "photos own insert" ON public.post_photos FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid())
    AND path LIKE auth.uid()::text || '/' || post_id::text || '/%'
    AND (SELECT count(*) FROM public.post_photos x WHERE x.post_id = post_photos.post_id)
      < CASE WHEN public.is_premium(auth.uid()) THEN 10 ELSE 3 END);

-- Arquivos: só na própria pasta e na pasta de uma publicação própria que ainda
-- esteja abaixo do teto do plano. Sem isso, o plano Grátis continuaria barrado
-- no Storage mesmo com a linha liberada em post_photos.
DROP POLICY IF EXISTS "post photos insert" ON storage.objects;
CREATE POLICY "post photos insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'post-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id::text = (storage.foldername(name))[2]
        AND p.user_id = auth.uid()
        AND (SELECT count(*) FROM public.post_photos x WHERE x.post_id = p.id)
          < CASE WHEN public.is_premium(auth.uid()) THEN 10 ELSE 3 END
    ));
