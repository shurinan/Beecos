/**
 * Banner da home. As fotos ficam em public/banners/banner-N.jpg (1200x600, proporção 2:1).
 * Cada JPG tem duas versões WebP ao lado (banner-N.webp com 1200 e banner-N-640.webp para celular).
 * Para trocar uma foto, substitua as três mantendo o nome e a proporção.
 */
export const SLIDES = [
  {
    image: "/banners/banner-1.jpg",
    alt: "Pedreiro, pintor e eletricista sorrindo dentro de uma obra",
    kicker: "Perto de você",
    title: "Profissionais de confiança perto de você",
    text: "Pedreiro, diarista, eletricista e mais. Veja fotos e avaliações.",
  },
  {
    image: "/banners/banner-2.jpg",
    alt: "Encanador consertando o sifão de uma pia de cozinha",
    kicker: "Serviço feito",
    title: "Encanador ou eletricista? É só chamar",
    text: "Fale direto pelo chat, sem intermediário.",
  },
  {
    image: "/banners/banner-3.jpg",
    alt: "Cuidadora e senhora sorrindo uma para a outra, de braços dados",
    kicker: "Dentro de casa",
    title: "Cuidadores e diaristas de confiança",
    text: "Veja perfil, fotos e avaliações antes de chamar.",
  },
] as const;

/** Versões leves (WebP) ao lado de cada JPG: banner-N.webp (1200) e banner-N-640.webp (celular). */
export const webpBase = (jpg: string) => jpg.replace(/\.jpg$/, "");
/** Largura que o banner ocupa na tela, para o navegador escolher a foto certa. */
export const BANNER_SIZES = "(min-width: 1024px) 624px, 100vw";
export const FIRST_BANNER = SLIDES[0].image;
