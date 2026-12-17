-- Fotos do anúncio: a contagem dentro da própria policy de INSERT em
-- post_photos (e na policy do Storage) disparava "infinite recursion
-- detected in policy for relation post_photos" e nenhum upload passava.
-- A contagem vira função SECURITY DEFINER, que lê sem reentrar na RLS.

CREATE OR REPLACE FUNCTION public.post_photo_count(_post_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT count(*) FROM public.post_photos WHERE post_id = _post_id
$$;
REVOKE ALL ON FUNCTION public.post_photo_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.post_photo_count(uuid) TO authenticated;

DROP POLICY IF EXISTS "photos own insert" ON public.post_photos;
CREATE POLICY "photos own insert" ON public.post_photos FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid())
    AND path LIKE auth.uid()::text || '/' || post_id::text || '/%'
    AND public.post_photo_count(post_id)
      < CASE WHEN public.is_premium(auth.uid()) THEN 10 ELSE 3 END);

DROP POLICY IF EXISTS "post photos insert" ON storage.objects;
CREATE POLICY "post photos insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'post-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id::text = (storage.foldername(name))[2]
        AND p.user_id = auth.uid()
        AND public.post_photo_count(p.id)
          < CASE WHEN public.is_premium(auth.uid()) THEN 10 ELSE 3 END
    ));
