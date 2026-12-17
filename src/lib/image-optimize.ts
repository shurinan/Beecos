export type ImagePreset = "post" | "blog" | "avatar" | "chat";

export const IMAGE_RULES: Record<
  ImagePreset,
  { maxSide: number; targetBytes: number; quality: number }
> = {
  // Artes com preço/texto continuam legíveis em tela cheia no celular.
  post: { maxSide: 1600, targetBytes: 350 * 1024, quality: 0.8 },
  blog: { maxSide: 1600, targetBytes: 350 * 1024, quality: 0.8 },
  avatar: { maxSide: 512, targetBytes: 80 * 1024, quality: 0.8 },
  chat: { maxSide: 1600, targetBytes: 400 * 1024, quality: 0.8 },
};

export type OptimizedImage = {
  blob: Blob;
  type: "image/webp" | "image/jpeg";
  extension: "webp" | "jpg";
  width: number;
  height: number;
};

export function scaledSize(width: number, height: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Recodifica no aparelho antes de subir: limita o lado maior, prefere WebP,
 * cai para JPEG onde WebP não existe e remove EXIF/metadados do original.
 * Se passar da meta, baixa a qualidade em degraus sem encolher mais a imagem,
 * para não sacrificar a leitura de artes com texto e preço.
 */
export async function optimizeImage(file: File, preset: ImagePreset): Promise<OptimizedImage> {
  const rule = IMAGE_RULES[preset];
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = scaledSize(bitmap.width, bitmap.height, rule.maxSide);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("imagem");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);

    let best: OptimizedImage | null = null;
    for (const quality of [rule.quality, 0.72, 0.64, 0.56]) {
      const webp = await encode(canvas, "image/webp", quality);
      const candidate: OptimizedImage | null =
        webp && webp.type === "image/webp"
          ? { blob: webp, type: "image/webp", extension: "webp", width, height }
          : null;
      if (candidate && (!best || candidate.blob.size < best.blob.size)) best = candidate;
      if (best && best.blob.size <= rule.targetBytes) return best;
      if (candidate) continue;

      // Safari antigo pode ignorar WebP e devolver PNG: JPEG com fundo branco.
      const jpegCanvas = document.createElement("canvas");
      jpegCanvas.width = width;
      jpegCanvas.height = height;
      const jpegCtx = jpegCanvas.getContext("2d");
      if (!jpegCtx) break;
      jpegCtx.fillStyle = "#fff";
      jpegCtx.fillRect(0, 0, width, height);
      jpegCtx.drawImage(canvas, 0, 0);
      const jpeg = await encode(jpegCanvas, "image/jpeg", quality + 0.02);
      if (jpeg) {
        const fallback: OptimizedImage = {
          blob: jpeg,
          type: "image/jpeg",
          extension: "jpg",
          width,
          height,
        };
        if (!best || fallback.blob.size < best.blob.size) best = fallback;
        if (best.blob.size <= rule.targetBytes) return best;
      }
    }
    if (!best) throw new Error("imagem");
    return best;
  } finally {
    bitmap.close();
  }
}
