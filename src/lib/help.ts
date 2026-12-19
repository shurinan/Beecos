/** Navegação assistida: textos curtos de ajuda por botão e as perguntas da página de ajuda. */

export const HELP_DELAY_MS = 2000;

export type HelpEntry = { title: string; text: string };

/** Chave = nome do botão (aria-label ou texto), em minúsculas. */
const HELP: Record<string, HelpEntry> = {
  voltar: { title: "Voltar", text: "Volta para a tela em que você estava antes." },
  "tema do app": {
    title: "Tema",
    text: "Troca entre modo claro, escuro ou o do seu celular.",
  },
  "caixa de sugestões": {
    title: "Caixa de sugestões",
    text: "Mande uma ideia ou conte um problema. Só a equipe do Beecos lê.",
  },
  avisos: {
    title: "Avisos",
    text: "Mostra vagas novas da sua área e outros avisos. O número vermelho mostra quantos você ainda não viu.",
  },
  entrar: { title: "Entrar", text: "Entre na sua conta ou crie uma. É rápido e grátis." },
  início: {
    title: "Início",
    text: "A página inicial, com atalhos por assunto e o que está acontecendo.",
  },
  "divulgar meu serviço": {
    title: "Divulgar meu serviço",
    text: "Publique que você está disponível e o que sabe fazer. Quem precisa encontra você e chama no chat.",
  },
  "preciso de um profissional": {
    title: "Preciso de um profissional",
    text: "Publique o serviço que você precisa. Quem trabalha na área vê, conversa com você e você escolhe quem faz.",
  },
  profissionais: {
    title: "Profissionais",
    text: "Veja quem está oferecendo serviço perto de você e as vagas abertas.",
  },
  // nomes antigos, ainda em botões do detalhe da vaga: o texto já usa o nome novo
  "quero contratar": {
    title: "Preciso de um profissional",
    text: "Publique o serviço que você precisa. Quem trabalha na área vê, conversa com você e você escolhe quem faz.",
  },
  publicar: {
    title: "Publicar",
    text: "Abre a tela para publicar uma vaga ou dizer que você está disponível.",
  },
  vagas: { title: "Vagas", text: "Procure vagas e serviços por profissão, cidade ou palavra." },
  comunidade: {
    title: "Comunidade",
    text: "Grupos por profissão, com as vagas da sua área.",
  },
  conversas: {
    title: "Conversas",
    text: "Suas conversas sobre as vagas que você publicou e as que te interessaram.",
  },
  "meu perfil": {
    title: "Meu perfil",
    text: "Seus dados, suas habilidades, suas vagas e seu plano.",
  },
  "+ grupos": {
    title: "Mais grupos",
    text: "Escolha em quais grupos de profissão entrar para ver as vagas deles.",
  },
  todos: { title: "Todos os grupos", text: "Mostra as vagas de todos os grupos em que você está." },
  sair: {
    title: "Sair do grupo",
    text: "Você deixa de ver as vagas desse grupo no feed. Dá para entrar de novo quando quiser.",
  },
  "sair do grupo": {
    title: "Sair do grupo",
    text: "Você deixa de ver as vagas desse grupo no feed. Dá para entrar de novo quando quiser.",
  },
  "tenho interesse": {
    title: "Tenho interesse",
    text: "Abre uma conversa com quem publicou a vaga, para combinar os detalhes. Se a vaga estiver cheia, avisamos se foi preenchida ou se você entrou na fila de espera.",
  },
  "saiba mais": {
    title: "Saiba mais",
    text: "Abre a página completa da vaga, com todos os detalhes.",
  },
  "ver interessados": {
    title: "Ver interessados",
    text: "Mostra quem quer a sua vaga e deixa você escolher.",
  },
  encerrada: {
    title: "Vaga encerrada",
    text: "Todas as vagas já foram preenchidas. Não dá mais para mostrar interesse.",
  },
  denunciar: {
    title: "Denunciar",
    text: "Avise a moderação sobre golpe ou abuso. As duas contas ficam 2 horas em vigilância, sem negociar, enquanto a moderação avalia.",
  },
  planos: { title: "Planos", text: "Compare o plano Grátis com o Premium." },
  termos: { title: "Termos de uso", text: "As regras de uso do Beecos." },
  privacidade: { title: "Privacidade", text: "Como cuidamos dos seus dados, conforme a LGPD." },
  "enviar ideia": { title: "Enviar ideia", text: "Manda a sua sugestão para a equipe." },
  ajuda: { title: "Ajuda", text: "Perguntas frequentes e como usar o Beecos." },
};

/** Texto de ajuda para o nome de um botão; null se não houver. */
export function helpFor(label: string | null | undefined): HelpEntry | null {
  const key = (label ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!key || key.length > 40) return null;
  if (HELP[key]) return HELP[key];
  // "Avisos, 3 não lidos", "Conversas, 2 não lidas"…
  const head = key.split(",")[0]?.trim() ?? "";
  return HELP[head] ?? null;
}

export const FAQ: { q: string; a: string; id?: string }[] = [
  {
    q: "O que é o Beecos?",
    a: "Um lugar para achar quem faz o serviço que você precisa, e para quem trabalha encontrar vagas perto de casa.",
  },
  {
    q: "Como divulgo meu serviço ou publico uma vaga?",
    a: "Para divulgar o seu serviço, toque em Divulgar meu serviço na tela inicial — dá para começar sem cadastro, só com o e-mail. Para contratar, toque em Preciso de um profissional e diga a profissão e o que você precisa. Com a conta criada, o botão Publicar faz os dois lados.",
  },
  {
    id: "avaliacoes",
    q: "Como funcionam as avaliações?",
    a: "Só dá para avaliar depois que o serviço é marcado como concluído no chat. Aí as duas pessoas podem se avaliar com estrelas e um comentário, e a nota aparece no perfil de cada uma.",
  },
  {
    q: "Meu endereço fica público?",
    a: "Não. Quem vê a vaga só vê a distância. O local combinado aparece apenas na conversa.",
  },
  {
    q: "Como funciona a Comunidade?",
    a: "Cada profissão é um grupo. Quando você cadastra uma habilidade, entra no grupo dela. As vagas desses grupos aparecem no seu feed, você recebe um aviso quando surge vaga nova neles, e pode entrar e sair dos grupos quando quiser.",
  },
  {
    q: "O que é o Premium?",
    a: "No plano Grátis você publica 2 vagas e inicia 5 conversas novas por mês, com até 3 fotos por anúncio. O Premium (R$ 14,90/mês ou R$ 149/ano) tira esses limites, mostra você primeiro nas buscas e avisa de vagas até 50 km. Veja o comparativo na página de Planos.",
  },
  {
    id: "blog",
    q: "Como escrevo no blog?",
    a: "Escrever no blog é do Premium. Vá em Meu perfil › Meus artigos › Escrever artigo. O editor funciona como um bloco de notas: use os botões para títulos, listas, fotos e a caixa de destaque (quem sabe HTML pode usar a aba HTML). O rascunho é salvo sozinho. Quando terminar, toque em Enviar para revisão: a equipe lê antes de publicar e pode aprovar, fazer pequenos ajustes (você recebe um aviso) ou pedir correções. Se quiser, assine o artigo: no fim aparece o seu perfil profissional com o botão Chamar no Beecos.",
  },
  {
    q: "Como denuncio algo?",
    a: "Use o botão Denunciar na vaga ou no perfil. Quem denunciou e quem foi denunciado ficam 2 horas sem negociar, publicar vagas nem receber propostas, e a moderação avalia o caso. Se a denúncia for descartada, a vigilância acaba na hora.",
  },
  {
    q: "Como apago a minha conta e os meus dados?",
    a: "Em Meu perfil, na área de Privacidade, você baixa seus dados ou exclui a conta.",
  },
  {
    q: "Tenho uma ideia ou encontrei um problema.",
    a: "Toque na lâmpada no topo da tela e escreva. A equipe lê todas as sugestões.",
  },
];
