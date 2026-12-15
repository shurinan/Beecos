import { permitsOrdinaryAds, updateGoogleAdConsent } from "@/lib/ad-consent";

/**
 * Todas as tags de anúncio (Google Ads e pixel da Meta) carregam e enviam
 * conversões só por este módulo, atrás do consentimento de publicidade.
 */

/** Tag do Google Ads do Beecos (copiada do trecho que o Google Ads gerou). */
export const GOOGLE_ADS_ID = "AW-16550391468";

/** Pixel da Meta do Beecos (dataset "pixel1" da conta de anúncios; parado desde 29/09/2024). */
export const META_PIXEL_ID = "974774774448469";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

/** Resultados do anúncio que o app informa ao Google Ads. */
export type AdOutcome = "signup" | "post" | "chat";

/**
 * Como cada conversão chega ao Google Ads. Duas formas, conforme o trecho que o Google Ads gerou:
 * - { event: "ads_conversion_..." }: trecho gtag('event', 'ads_conversion_...');
 * - { label: "ROTULO" }: trecho com send_to: "AW-16550391468/ROTULO".
 * Sem nada (null), nada é enviado para aquele resultado.
 */
export type ConversionTarget = { event: string } | { label: string };
export const CONVERSIONS: Record<AdOutcome, ConversionTarget | null> = {
  signup: { event: "ads_conversion_Inscri_o_1" }, // cadastro concluído ("Inscrição" no Google Ads)
  post: null, // publicação criada (vaga ou anúncio de disponível)
  chat: null, // conversa aberta pelo chat
};

/** Evento padrão da Meta para cada resultado. Sem evento (null), nada é enviado para aquele resultado. */
export const META_EVENTS: Record<AdOutcome, string | null> = {
  signup: "CompleteRegistration", // cadastro concluído
  post: null,
  chat: null,
};

function hasPrivacySignal(): boolean {
  return (
    typeof navigator !== "undefined" &&
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  );
}

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

/** Carrega o pixel da Meta uma vez e conta a primeira visita. Só é chamado com publicidade permitida. */
function loadMetaPixel(): void {
  if (document.querySelector("script[data-meta-pixel]")) {
    window.fbq?.("consent", "grant"); // voltou a permitir depois de ter recusado
    return;
  }
  let fbq = window.fbq as Fbq | undefined;
  if (!fbq) {
    fbq = ((...args: unknown[]) => {
      if (fbq?.callMethod) fbq.callMethod(...args);
      else fbq?.queue.push(args);
    }) as Fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    window.fbq = fbq;
    window._fbq = fbq;
  }
  fbq("init", META_PIXEL_ID);
  fbq("track", "PageView");
  const script = document.createElement("script");
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  script.async = true;
  script.dataset["metaPixel"] = "";
  document.head.appendChild(script);
}

/** Carrega as tags uma vez, só quando a publicidade é permitida (aviso aceito ou fora das regiões com aviso). */
export async function loadGoogleAds(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const allowed = !hasPrivacySignal() && (await permitsOrdinaryAds());
  if (!allowed) {
    window.fbq?.("consent", "revoke"); // recusou depois de o pixel já ter carregado
    return false;
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function () {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
  updateGoogleAdConsent("granted");
  loadMetaPixel();
  if (document.querySelector("script[data-google-ads]")) return true;
  window.gtag("set", "developer_id.dZjgwMW", true);
  window.gtag("js", new Date());
  window.gtag("config", GOOGLE_ADS_ID);
  const script = document.createElement("script");
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GOOGLE_ADS_ID);
  script.async = true;
  script.dataset["googleAds"] = "";
  document.head.appendChild(script);
  return true;
}

/** Visita a outra tela do app (o carregamento inicial já conta pela própria tag). */
export async function reportPageView(path: string): Promise<void> {
  if (!(await loadGoogleAds())) return;
  window.gtag?.("event", "page_view", {
    send_to: GOOGLE_ADS_ID,
    page_path: path,
    page_location: window.location.origin + path,
  });
  window.fbq?.("track", "PageView");
}

/** Informa um resultado que acabou de dar certo. Não faz nada sem conversão configurada ou sem permissão. */
export async function reportConversion(outcome: AdOutcome): Promise<boolean> {
  const target = CONVERSIONS[outcome];
  const metaEvent = META_EVENTS[outcome];
  if (!target && !metaEvent) return false;
  if (!(await loadGoogleAds())) return false;
  // confere de novo: a pessoa pode ter recusado enquanto a tag carregava
  if (!(await permitsOrdinaryAds())) return false;
  if (target) {
    if ("event" in target) window.gtag?.("event", target.event, {});
    else window.gtag?.("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${target.label}` });
  }
  if (metaEvent) window.fbq?.("track", metaEvent);
  return true;
}

/** Clique para fora (Instagram/WhatsApp): conta onde a pessoa tocou, atrás do mesmo consentimento. */
export async function reportSocialClick(
  network: "instagram" | "whatsapp",
  placement: string,
): Promise<void> {
  if (!(await loadGoogleAds())) return;
  if (!(await permitsOrdinaryAds())) return;
  window.gtag?.("event", "social_click", {
    send_to: GOOGLE_ADS_ID,
    network,
    placement,
  });
  window.fbq?.("trackCustom", "SocialClick", { network, placement });
}

const SIGNUP_FLAG = "beecos-ads-signup-";

/** Cadastro: conta uma vez por conta neste aparelho. */
export function reportSignupOnce(userId: string): void {
  try {
    if (localStorage.getItem(SIGNUP_FLAG + userId)) return;
    localStorage.setItem(SIGNUP_FLAG + userId, "1");
  } catch {
    // sem armazenamento: segue e informa assim mesmo
  }
  void reportConversion("signup");
}

/** Conta criada agora há pouco (para quem entrou com o Google pela primeira vez). */
export function isFreshAccount(createdAt: string | undefined, now = Date.now()): boolean {
  if (!createdAt) return false;
  const t = Date.parse(createdAt);
  return Number.isFinite(t) && now - t >= 0 && now - t < 10 * 60_000;
}
