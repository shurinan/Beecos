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
 * Convite para quem faz bico divulgar o serviço: o link cai direto na versão
 * prestador da vaga rápida (/vaga-rapida?tipo=prestador), formulário curto sem
 * conta, só e-mail, que cria um anúncio de disponibilidade. O cadastro só acontece
 * depois, se a pessoa quiser acompanhar os interessados e conversar (resgate pelo
 * e-mail ou pelo popup da tela de sucesso). A origem vai marcada (utm) para medir
 * quantos anúncios e cadastros vieram de convite; o anúncio guarda a atribuição e
 * o resgate a leva ao cadastro como prestador.
 */
export function inviteShareUrl(medium: "whatsapp" | "copy" | "native", content: string) {
  const params = new URLSearchParams({
    tipo: "prestador",
    utm_source: "share",
    utm_medium: medium,
    utm_campaign: "convite_prestador_rapido",
    utm_content: content,
  });
  return `${SITE_URL}/vaga-rapida?${params}`;
}

/** A mensagem pronta que acompanha o convite para divulgar o serviço. */
export function inviteShareText(medium: "whatsapp" | "copy" | "native", content: string) {
  return `Você faz bico ou presta serviço? Divulga grátis no Beecos, sem cadastro, só o e-mail, sem comprar moedas para liberar contato. Quando um cliente se interessar, você recebe o aviso e conversa: ${inviteShareUrl(medium, content)}`;
}

/**
 * Campanhas de convite para prestador que podem chegar em /vaga-rapida sem
 * ?tipo=prestador: "convite_vaga_rapida" é o link compartilhado pelo botão
 * "Conhece quem faz bico?" antes da versão prestador existir, e esses links
 * antigos continuam vivos nas conversas de WhatsApp; "convite_prestador" era
 * o convite anterior (para /publicar) e "convite_prestador_rapido" é o atual,
 * que já leva tipo=prestador, mas pode perdê-lo ao ser recopiado/encurtado.
 */
const PROVIDER_INVITE_CAMPAIGNS = new Set([
  "convite_vaga_rapida",
  "convite_prestador",
  "convite_prestador_rapido",
]);

/**
 * Qual lado da vaga rápida a URL pede: ?tipo=prestador é quem divulga o
 * serviço; sem tipo, um convite de prestador (utm_campaign acima) também cai
 * no formulário de prestador, para o link antigo não mostrar o formulário de
 * cliente para quem foi convidado a divulgar. Todo o resto — /vaga-rapida
 * puro, botão do topo e home — continua sendo o formulário de cliente. Os
 * UTMs não são tocados aqui: a atribuição continua lida da URL original.
 */
export function quickPostSearch(q: Record<string, unknown>): { tipo?: "prestador" } {
  if (q["tipo"] === "prestador") return { tipo: "prestador" };
  if (q["tipo"] !== undefined) return {};
  const campaign = q["utm_campaign"];
  return typeof campaign === "string" && PROVIDER_INVITE_CAMPAIGNS.has(campaign.trim())
    ? { tipo: "prestador" }
    : {};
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
