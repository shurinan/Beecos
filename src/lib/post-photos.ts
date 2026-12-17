import { supabase } from "@/integrations/supabase/client";

import { FREE_PHOTOS_PER_POST, PREMIUM_PHOTOS_PER_POST } from "@/lib/plans";
import { optimizeImage } from "@/lib/image-optimize";

/** Teto de fotos de quem é Premium; o plano Grátis tem o seu, menor. */
export const MAX_PHOTOS = PREMIUM_PHOTOS_PER_POST;

export function maxPhotos(premium: boolean): number {
  return premium ? PREMIUM_PHOTOS_PER_POST : FREE_PHOTOS_PER_POST;
}
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_INPUT_BYTES = 15 * 1024 * 1024; // o que a pessoa escolhe; depois reduzimos

export type PostPhoto = { id: string; path: string; sort: number };

export function photoUrl(path: string): string {
  return supabase.storage.from("post-photos").getPublicUrl(path).data.publicUrl;
}

export function sortPhotos(list: PostPhoto[] | null | undefined): PostPhoto[] {
  return [...(list ?? [])].sort((a, b) => a.sort - b.sort);
}

/** Mensagem de erro para um arquivo escolhido, ou null se estiver bom. */
export function photoError(file: { type: string; size: number }): string | null {
  if (!PHOTO_TYPES.includes(file.type)) return "Use uma foto JPG, PNG ou WEBP.";
  if (file.size > MAX_INPUT_BYTES) return "Essa foto é grande demais (máximo 15 MB).";
  return null;
}

/** Quantas fotos novas ainda cabem no limite do plano da pessoa. */
export function photosLeft(kept: number, added: number, premium = false): number {
  return Math.max(0, maxPhotos(premium) - kept - added);
}

/** Compatibilidade: foto de anúncio/blog já sai leve em WebP (ou JPEG). */
export async function shrinkPhoto(file: File) {
  return optimizeImage(file, "post");
}

/** Envia as fotos novas e apaga as removidas. Devolve quantas falharam. */
export async function syncPhotos(opts: {
  userId: string;
  postId: string;
  add: File[];
  remove: PostPhoto[];
  startSort: number;
}): Promise<number> {
  let failed = 0;
  if (opts.remove.length) {
    const del = await supabase
      .from("post_photos")
      .delete()
      .in(
        "id",
        opts.remove.map((p) => p.id),
      );
    if (del.error) failed += opts.remove.length;
    else await supabase.storage.from("post-photos").remove(opts.remove.map((p) => p.path));
  }
  let sort = opts.startSort;
  for (const file of opts.add) {
    try {
      const image = await shrinkPhoto(file);
      const path = `${opts.userId}/${opts.postId}/${crypto.randomUUID()}.${image.extension}`;
      const up = await supabase.storage
        .from("post-photos")
        .upload(path, image.blob, { contentType: image.type, cacheControl: "31536000" });
      if (up.error) throw up.error;
      const row = await supabase.from("post_photos").insert({ post_id: opts.postId, path, sort });
      if (row.error) {
        await supabase.storage.from("post-photos").remove([path]);
        throw row.error;
      }
      sort++;
    } catch {
      failed++;
    }
  }
  return failed;
}

/** Ao excluir a vaga ou a conta: apaga os arquivos das fotos (a lista some junto com a vaga). */
export async function removePostPhotoFiles(paths: string[]) {
  if (paths.length) await supabase.storage.from("post-photos").remove(paths);
}

export async function removeAllMyPhotoFiles(userId: string) {
  const { data: folders } = await supabase.storage
    .from("post-photos")
    .list(userId, { limit: 1000 });
  const paths: string[] = [];
  for (const f of folders ?? []) {
    const { data: files } = await supabase.storage
      .from("post-photos")
      .list(`${userId}/${f.name}`, { limit: 100 });
    for (const x of files ?? []) paths.push(`${userId}/${f.name}/${x.name}`);
  }
  await removePostPhotoFiles(paths);
}
