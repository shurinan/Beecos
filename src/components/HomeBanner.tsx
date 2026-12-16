import { BANNER_SIZES, SLIDES, webpBase } from "@/lib/home-banner";

/**
 * Banner principal da home — o espaço de destaque, trocável num lugar só.
 *
 * Hoje ele mostra quem faz o Beecos acontecer: prestadores de verdade, com o
 * slogan curto. Para divulgar um empreendimento (ou outra campanha) depois,
 * basta mexer aqui: troque `image`/`alt`/`slogan`/`sub`, ou preencha `promo`
 * para ganhar uma faixa clicável logo abaixo da foto — sem tocar no resto
 * da home. A foto fica em public/banners/ (1200x600, com os WebP ao lado).
 */
const HOME_BANNER = {
  image: SLIDES[0].image,
  alt: SLIDES[0].alt,
  slogan: "Precisou? Achou. Combinou? Fechou.",
  sub: "Profissional perto de você. Converse direto.",
  // Divulgação futura (ex.: um empreendimento parceiro). Enquanto for null,
  // nenhuma faixa aparece. Para usar: { label, title, text, ctaLabel, href }.
  promo: null as null | {
    label: string;
    title: string;
    text: string;
    ctaLabel: string;
    href: string;
  },
};

export function HomeBanner() {
  const { image, alt, slogan, sub, promo } = HOME_BANNER;
  return (
    <section aria-label="Destaque" className="block-card overflow-hidden">
      <div className="relative">
        <picture>
          <source
            type="image/webp"
            srcSet={`${webpBase(image)}-640.webp 640w, ${webpBase(image)}.webp 1200w`}
            sizes={BANNER_SIZES}
          />
          <img
            src={image}
            alt={alt}
            width={1200}
            height={600}
            // a foto principal é o maior item da primeira tela: pede já
            fetchPriority="high"
            decoding="async"
            className="block aspect-[2/1] w-full object-cover object-[center_30%]"
          />
        </picture>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 pb-3 pt-10 text-white sm:px-5 sm:pb-4">
          <h1 className="text-2xl leading-tight drop-shadow sm:text-4xl">{slogan}</h1>
          <p className="mt-0.5 text-sm font-semibold drop-shadow sm:text-base">{sub}</p>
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
