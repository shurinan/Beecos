import { SITE_URL } from "@/lib/urls";
import { publicCity } from "@/lib/location";

/**
 * Link público de uma vaga ou anúncio (beecos.com.br/v/codigo). Abre para qualquer pessoa, com
 * prévia no WhatsApp (título, cidade, valor e foto); para falar com quem publicou, a pessoa entra.
 */
export function postShareUrl(slug: string) {
  return `${SITE_URL}/v/${slug}`;
}

type SharePost = { kind: string; title: string; city?: string | null; price?: string | null };

/**
 * Convite para um conhecido publicar uma vaga: o link cai direto na vaga rápida
 * (/vaga-rapida), formulário curto sem conta, só e-mail. O cadastro só acontece depois,
 * se a pessoa quiser acompanhar os interessados e conversar (resgate pelo e-mail ou pelo
 * popup da tela de sucesso). A origem vai marcada (utm) para medir quantas vagas e
 * cadastros vieram de convite; a vaga guarda a atribuição e o resgate a leva ao cadastro.
 */
export function inviteShareUrl(medium: "whatsapp" | "copy" | "native", content: string) {
  const params = new URLSearchParams({
    utm_source: "share",
    utm_medium: medium,
    utm_campaign: "convite_vaga_rapida",
    utm_content: content,
  });
  return `${SITE_URL}/vaga-rapida?${params}`;
}

/** A mensagem pronta que acompanha o convite para publicar a vaga rápida. */
export function inviteShareText(medium: "whatsapp" | "copy" | "native", content: string) {
  return `Precisa de um profissional? Publica a vaga grátis no Beecos, sem cadastro, só o e-mail. Quando alguém se interessar, você recebe o aviso e conversa: ${inviteShareUrl(medium, content)}`;
}

/** A mensagem que vai junto com o link. Quem publicou fala em primeira pessoa. */
export function postShareText(p: SharePost & { slug: string }, mine: boolean) {
  const city = publicCity(p.city);
  const where = city ? ` em ${city}` : "";
  const price = p.price ? ` (${p.price})` : "";
  const url = postShareUrl(p.slug);
  if (p.kind === "job") {
    return mine
      ? `Estou contratando: ${p.title}${where}${price}. Veja os detalhes e fale comigo pelo Beecos: ${url}`
      : `Olha essa vaga no Beecos: ${p.title}${where}${price}. ${url}`;
  }
  return mine
    ? `Ofereço ${p.title}${where}${price}. Veja meu anúncio e fale comigo pelo Beecos: ${url}`
    : `Olha esse profissional no Beecos: ${p.title}${where}${price}. ${url}`;
}

/** Título e descrição da prévia do link (WhatsApp, Facebook, status). */
export function postPreview(p: SharePost & { description?: string | null }) {
  const city = publicCity(p.city);
  const where = city ? ` — ${city}` : "";
  const title = p.kind === "job" ? `Vaga: ${p.title}${where}` : `${p.title}${where}`;
  const desc = (p.description ?? "").replace(/\s+/g, " ").trim();
  const short = desc.length > 150 ? `${desc.slice(0, 147)}…` : desc;
  const description =
    [p.price, short].filter(Boolean).join(" · ") || "Veja no Beecos e converse direto.";
  return { title, description };
}
