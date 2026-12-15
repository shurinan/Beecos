/**
 * Redes do Beecos: Instagram para seguir e WhatsApp Business para falar com a gente.
 * Um lugar só para os endereços, para nenhum botão apontar para número/perfil velho.
 */

export const INSTAGRAM_HANDLE = "beecos.com.br";

/** Número comercial do Beecos (WhatsApp Business), só dígitos com código do país. */
export const WHATSAPP_NUMBER = "5511927321659";

export type SocialPlacement =
  "topo" | "rodape" | "flutuante" | "boas-vindas" | "publicou" | "vaga-rapida";

/** Perfil do Instagram, com a origem marcada para medir de onde veio o clique. */
export function instagramUrl(placement: SocialPlacement): string {
  const params = new URLSearchParams({
    utm_source: "beecos_site",
    utm_medium: "social",
    utm_campaign: "seguir_instagram",
    utm_content: placement,
  });
  return `https://www.instagram.com/${INSTAGRAM_HANDLE}/?${params}`;
}

/** Conversa no WhatsApp do Beecos já com uma primeira mensagem pronta. */
export function whatsappBeecosUrl(): string {
  const text = "Oi! Vim pelo site do Beecos e quero falar com vocês.";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/**
 * O convite para seguir no Instagram aparece nos momentos certos (conta nova,
 * acabou de publicar, vaga rápida no ar) — e quem dispensa não vê de novo por
 * um tempo. Quem clica para seguir some por bem mais tempo.
 */
const FOLLOW_KEY = "beecos-instagram-convite-ate";
export const FOLLOW_DISMISS_DAYS = 30;
export const FOLLOW_CLICK_DAYS = 180;

export function followInviteHidden(now = Date.now()): boolean {
  try {
    const until = Number(localStorage.getItem(FOLLOW_KEY));
    return Number.isFinite(until) && until > now;
  } catch {
    return false; // sem armazenamento: mostra, fechar continua funcionando na tela
  }
}

export function hideFollowInvite(days: number, now = Date.now()): void {
  try {
    localStorage.setItem(FOLLOW_KEY, String(now + days * 24 * 60 * 60 * 1000));
  } catch {
    // sem armazenamento: a dispensa vale só para esta tela
  }
}

/**
 * Publicou vaga/anúncio: a tela do anúncio recém-criado mostra o convite uma
 * vez. A marca vive só nesta aba (sessionStorage) e é consumida ao mostrar.
 */
const PUBLISHED_KEY = "beecos-acabou-de-publicar";

export function markJustPublished(): void {
  try {
    sessionStorage.setItem(PUBLISHED_KEY, "1");
  } catch {
    // sem armazenamento: sem convite desta vez, nada quebra
  }
}

export function takeJustPublished(): boolean {
  try {
    const marked = sessionStorage.getItem(PUBLISHED_KEY) === "1";
    if (marked) sessionStorage.removeItem(PUBLISHED_KEY);
    return marked;
  } catch {
    return false;
  }
}
