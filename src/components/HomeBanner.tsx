import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BANNER_SIZES, SLIDES, webpBase } from "@/lib/home-banner";

/**
 * Banner principal da home — carrossel de identificação, trocável num lugar só.
 * Prestadores brasileiros em fotos grandes (1200px, WebP leve). Troca
 * sozinho a cada 7,5s (tempo de ler e decidir), pausa ao tocar/mouse/foco, aceita setas, bolinhas e
 * arrastar. Para divulgar um empreendimento depois, troque os slides em
 * src/lib/home-banner.ts ou preencha `promo`.
 */
const HOME_BANNER = {
  slogan: "Precisou? Achou. Combinou? Fechou.",
  promo: null as null | {
    label: string;
    title: string;
    text: string;
    ctaLabel: string;
    href: string;
  },
};

const AUTOPLAY_MS = 7500;

export function HomeBanner() {
  const { slogan, promo } = HOME_BANNER;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const go = useCallback((next: number) => {
    setIndex(((next % SLIDES.length) + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  const slide = SLIDES[index] ?? SLIDES[0];

  return (
    <section
      aria-label="Destaque"
      aria-roledescription="carrossel"
      className="block-card overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => {
        setPaused(true);
        touchX.current = e.touches[0]!.clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0]!.clientX - touchX.current;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <div className="relative">
        {SLIDES.map((s, i) => (
          <picture
            key={s.image}
            aria-hidden={i !== index}
            className={`transition-opacity duration-700 ${
              i === index
                ? "relative opacity-100"
                : "pointer-events-none absolute inset-0 opacity-0"
            }`}
          >
            <source
              type="image/webp"
              srcSet={`${webpBase(s.image)}-640.webp 640w, ${webpBase(s.image)}.webp 1200w`}
              sizes={BANNER_SIZES}
            />
            <img
              src={s.image}
              alt={i === index ? s.alt : ""}
              width={1200}
              height={600}
              fetchPriority={i === 0 ? "high" : "low"}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              className="block aspect-[2/1] w-full select-none object-cover object-[center_30%]"
            />
          </picture>
        ))}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent px-12 pb-8 pt-10 text-white sm:px-5">
          <p className="mb-1.5 inline-block rounded bg-[#ffc81f] px-2 py-0.5 text-[11px] font-black uppercase tracking-wide text-[#1B1D23]">
            {slogan}
          </p>
          <h1 className="text-2xl leading-tight drop-shadow sm:text-4xl">{slide.title}</h1>
          <p className="mt-0.5 text-sm font-semibold drop-shadow sm:text-base">{slide.text}</p>
        </div>
        <button
          type="button"
          aria-label="Foto anterior"
          onClick={() => go(index - 1)}
          className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Próxima foto"
          onClick={() => go(index + 1)}
          className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 active:scale-95"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2">
          {SLIDES.map((s, i) => (
            <button
              key={s.image}
              type="button"
              aria-label={`Ir para a foto ${i + 1}: ${s.kicker}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => go(i)}
              className="flex h-11 min-w-11 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className={`block h-2 rounded-full transition-all duration-300 ${
                  i === index ? "w-6 bg-white" : "w-2 bg-white/70"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
      {promo && (
        <a
          href={promo.href}
          className="flex items-center justify-between gap-3 border-t-2 border-foreground bg-accent px-4 py-3 sm:px-5"
        >
          <span className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {promo.label}
            </span>
            <span className="block font-display text-base leading-tight sm:text-lg">
              {promo.title}
            </span>
            <span className="block text-sm text-muted-foreground">{promo.text}</span>
          </span>
          <span className="shrink-0 rounded-full border border-foreground bg-primary px-4 py-1.5 text-sm font-bold text-primary-foreground">
            {promo.ctaLabel}
          </span>
        </a>
      )}
    </section>
  );
}
