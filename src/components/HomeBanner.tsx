import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BANNER_SIZES, SLIDES, webpBase } from "@/lib/home-banner";

export function HomeBanner() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % SLIDES.length), 5000);
    return () => window.clearInterval(t);
  }, [paused]);

  const slide = SLIDES[i]!;
  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques"
      className="block-card relative overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <picture key={slide.image}>
        <source
          type="image/webp"
          srcSet={`${webpBase(slide.image)}-640.webp 640w, ${webpBase(slide.image)}.webp 1200w`}
          sizes={BANNER_SIZES}
        />
        <img
          src={slide.image}
          alt={slide.alt}
          width={1200}
          height={600}
          // a primeira foto é a maior da tela: pede já, antes das demais
          fetchPriority={i === 0 ? "high" : "auto"}
          decoding="async"
          className="block aspect-[2/1] w-full object-cover"
        />
      </picture>
      <div className="flex items-center justify-between gap-3 border-t-2 border-foreground bg-card p-3 sm:p-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {slide.kicker}
          </p>
          <h2 className="font-display text-base leading-tight sm:text-xl">{slide.title}</h2>
          <p className="hidden text-sm text-muted-foreground sm:block">{slide.text}</p>
        </div>
        <Link
          to="/vagas"
          search={{ q: undefined, tipo: "trabalhadores" }}
          className="inline-flex shrink-0 items-center rounded-full border-2 border-foreground bg-primary px-4 py-1.5 text-sm font-bold text-primary-foreground"
        >
          Ver profissionais
        </Link>
      </div>
      <div className="absolute right-[5px] top-[5px] flex">
        {SLIDES.map((s, n) => (
          <button
            key={s.image}
            type="button"
            aria-label={`Destaque ${n + 1}`}
            aria-current={n === i}
            onClick={() => setI(n)}
            className="grid size-6 place-items-center"
          >
            <span
              className={`size-2.5 rounded-full border-2 border-foreground ${n === i ? "bg-foreground" : "bg-white/80"}`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
