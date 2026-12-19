import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Camera, ChevronLeft, ChevronRight, Crown } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FREE_PHOTOS_PER_POST, PREMIUM_PHOTOS_PER_POST, PREMIUM_PRICE } from "@/lib/plans";

/**
 * Fotos do anúncio em grade; tocar numa foto abre ela grande, com setas para passar.
 * O convite Premium depois das fotos é só para o dono do anúncio Grátis
 * (quem chama passa `premiumInvite` apenas nesse caso): visitante não vê
 * upsell alheio nem fica sabendo que o prestador é Grátis.
 */
export function PhotoGallery({
  urls,
  title,
  premiumInvite = false,
}: {
  urls: string[];
  title: string;
  premiumInvite?: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const n = urls.length;
  const go = (d: number) => setOpen((i) => (i === null ? i : (i + d + n) % n));
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const placeholders = premiumInvite ? Math.max(0, FREE_PHOTOS_PER_POST - n) : 0;
  const cells = n + placeholders + (premiumInvite ? 1 : 0);
  if (cells === 0) return null;
  return (
    <>
      <div
        className={
          "grid gap-1.5 " +
          (cells === 1 ? "grid-cols-1" : cells === 2 ? "grid-cols-2" : "grid-cols-3")
        }
      >
        {urls.map((u, i) => (
          <button
            key={u}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={`Ampliar foto ${i + 1} de ${n}`}
            className={
              "overflow-hidden rounded-md border-2 border-foreground bg-muted " +
              (cells === 1 ? "aspect-video" : "aspect-square")
            }
          >
            <img src={u} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
        {Array.from({ length: placeholders }, (_, i) => (
          <span
            key={`placeholder-${i}`}
            aria-hidden="true"
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-foreground/35 bg-muted/60 p-2 text-center text-muted-foreground"
          >
            <Camera className="h-5 w-5" />
            <span className="text-[11px] font-semibold leading-tight">Foto do serviço</span>
          </span>
        ))}
        {premiumInvite && (
          <Link
            to="/plano"
            aria-label={`Seja Premium e mostre até ${PREMIUM_PHOTOS_PER_POST} fotos do seu trabalho`}
            className={
              "flex flex-col items-center justify-center gap-1 rounded-md border-2 border-foreground bg-primary p-2 text-center text-primary-foreground transition-transform active:scale-[0.98] " +
              (cells === 1 ? "aspect-video" : "aspect-square")
            }
          >
            <Crown className="h-6 w-6" aria-hidden="true" />
            <span className="text-xs font-extrabold leading-tight sm:text-sm">
              Seja Premium e mostre mais do seu trabalho
            </span>
            <span className="text-[11px] font-semibold leading-tight">
              Até {PREMIUM_PHOTOS_PER_POST} fotos · {PREMIUM_PRICE}
            </span>
          </Link>
        )}
      </div>
      <Dialog open={open !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-w-3xl gap-2 border-0 bg-black p-2 text-white [&>button]:text-white">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Foto {open !== null ? open + 1 : 0} de {n}
          </DialogDescription>
          {open !== null && (
            <div className="relative">
              <img
                src={urls[open]}
                alt={`Foto ${open + 1} de ${n}: ${title}`}
                className="mx-auto max-h-[80vh] w-auto rounded"
              />
              {n > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto anterior"
                    onClick={() => go(-1)}
                    className="absolute left-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Próxima foto"
                    onClick={() => go(1)}
                    className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60"
                  >
                    <ChevronRight />
                  </button>
                  <p className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-black/60 px-2 text-xs">
                    {open + 1} / {n}
                  </p>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
