/**
 * API de leitura do painel de participações: métricas mensais AGREGADAS de receita.
 * Só números por mês. Nunca nome, e-mail, telefone, documento ou id de pessoa (os ids de usuário
 * entram aqui só para contar pessoas distintas e saem da função como contagem).
 */

export const PAINEL_PROJETO = "beecos";
export const PAINEL_MAX_MESES = 36;
export const PAINEL_PADRAO_MESES = 12;
/** O fuso de São Paulo está fixo em UTC-3 desde 2019 (fim do horário de verão). */
const SP_OFFSET_MS = 3 * 60 * 60 * 1000;

/** Um pagamento do Asaas já gravado em `payments` (valor em reais, como no banco). */
export type PagamentoRegistro = {
  userId: string;
  kind: string; // premium | annual | urgent
  value: number;
  paidAt: string | null;
  refundedAt: string | null;
};

export type MesMetricas = {
  mes: string;
  receita_bruta_centavos: number;
  estornos_centavos: number;
  taxas_centavos: number;
  receita_liquida_centavos: number;
  assinantes_ativos: number | null;
  novos_assinantes: number | null;
  cancelamentos: number | null;
  transacoes: number;
};

/** "AAAA-MM" do instante, no fuso de São Paulo. */
export function mesSP(instante: Date | string | number): string {
  const t = new Date(instante).getTime();
  return new Date(t - SP_OFFSET_MS).toISOString().slice(0, 7);
}

/** Primeiro instante (UTC) do mês "AAAA-MM" no fuso de São Paulo. */
function inicioDoMes(ym: string): number {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  return Date.UTC(y, m - 1, 1) + SP_OFFSET_MS;
}

function somaMeses(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

const MES_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

export type Intervalo = { de: string; ate: string; meses: string[] };

/** Lê `de` e `ate`. Sem os dois: últimos 12 meses terminando no mês atual. Devolve texto em caso de erro. */
export function lerIntervalo(
  de: string | null,
  ate: string | null,
  agora: Date = new Date(),
): Intervalo | string {
  let d = de;
  let a = ate;
  if (!d && !a) {
    a = mesSP(agora);
    d = somaMeses(a, -(PAINEL_PADRAO_MESES - 1));
  } else if (!d || !a) {
    return "Informe 'de' e 'ate' juntos (AAAA-MM).";
  }
  if (!MES_RE.test(d) || !MES_RE.test(a)) return "Use o formato AAAA-MM.";
  if (d > a) return "'de' não pode ser depois de 'ate'.";
  const meses: string[] = [];
  for (let m = d; m <= a; m = somaMeses(m, 1)) {
    meses.push(m);
    if (meses.length > PAINEL_MAX_MESES)
      return `O intervalo pode ter no máximo ${PAINEL_MAX_MESES} meses.`;
  }
  return { de: d, ate: a, meses };
}

const centavos = (reais: number) => Math.round(reais * 100);

/** Fim da cobertura de uma assinatura paga: mensal = 1 mês, anual = 12; um estorno encerra na hora. */
function coberturaAte(p: PagamentoRegistro): number {
  const inicio = new Date(p.paidAt as string);
  const fim = new Date(inicio);
  fim.setUTCMonth(fim.getUTCMonth() + (p.kind === "annual" ? 12 : 1));
  const ate = fim.getTime();
  return p.refundedAt ? Math.min(ate, new Date(p.refundedAt).getTime()) : ate;
}

const ehAssinatura = (p: PagamentoRegistro) => p.kind === "premium" || p.kind === "annual";

/**
 * Agrega os pagamentos por mês (fuso de São Paulo). Função pura.
 * - bruta: pagamentos confirmados no mês (`paidAt`); estornos: no mês em que ocorreram (`refundedAt`);
 * - taxas: o Beecos não registra a taxa do Asaas, então 0;
 * - assinantes_ativos: pessoas distintas com Premium pago cobrindo algum momento do mês;
 * - novos_assinantes: pessoas cujo primeiro Premium pago caiu no mês;
 * - cancelamentos: null (o banco só guarda o pedido de cancelamento mais recente, sem histórico).
 */
export function agregarMeses(pagamentos: PagamentoRegistro[], meses: string[]): MesMetricas[] {
  const pagos = pagamentos.filter((p) => p.paidAt);
  const primeiroPremium = new Map<string, number>();
  for (const p of pagos) {
    if (!ehAssinatura(p)) continue;
    const t = new Date(p.paidAt as string).getTime();
    const atual = primeiroPremium.get(p.userId);
    if (atual === undefined || t < atual) primeiroPremium.set(p.userId, t);
  }

  return meses.map((mes) => {
    const ini = inicioDoMes(mes);
    const fim = inicioDoMes(somaMeses(mes, 1));
    let bruta = 0;
    let estornos = 0;
    let transacoes = 0;
    const ativos = new Set<string>();
    for (const p of pagamentos) {
      if (p.paidAt && mesSP(p.paidAt) === mes) {
        bruta += centavos(p.value);
        transacoes += 1;
      }
      if (p.refundedAt && mesSP(p.refundedAt) === mes) estornos += centavos(p.value);
    }
    for (const p of pagos) {
      if (!ehAssinatura(p)) continue;
      const comeco = new Date(p.paidAt as string).getTime();
      if (comeco < fim && coberturaAte(p) > ini) ativos.add(p.userId);
    }
    let novos = 0;
    for (const t of primeiroPremium.values()) if (t >= ini && t < fim) novos += 1;
    const taxas = 0;
    return {
      mes,
      receita_bruta_centavos: bruta,
      estornos_centavos: estornos,
      taxas_centavos: taxas,
      receita_liquida_centavos: bruta - estornos - taxas,
      assinantes_ativos: ativos.size,
      novos_assinantes: novos,
      cancelamentos: null,
      transacoes,
    };
  });
}

/** Compara a chave em tempo constante (compara os hashes SHA-256, que têm sempre o mesmo tamanho). */
export async function chaveConfere(recebida: string, esperada: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(recebida)),
    crypto.subtle.digest("SHA-256", enc.encode(esperada)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= (x[i] as number) ^ (y[i] as number);
  return diff === 0;
}

const CABECALHOS = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
};
const resposta = (corpo: unknown, status: number) =>
  new Response(JSON.stringify(corpo), { status, headers: CABECALHOS });

/** Trata a requisição inteira. `carregar` e `segredo` entram de fora para poder testar. */
export async function responderPainel(
  request: Request,
  opts: {
    segredo: string | undefined;
    carregar: () => Promise<PagamentoRegistro[]>;
    agora?: Date;
  },
): Promise<Response> {
  if (!opts.segredo) return resposta({ erro: "indisponivel" }, 503);
  const auth = request.headers.get("authorization") ?? "";
  const m = /^Bearer (.+)$/i.exec(auth);
  if (!m || !(await chaveConfere(m[1] as string, opts.segredo))) {
    return resposta({ erro: "nao_autorizado" }, 401);
  }
  const url = new URL(request.url);
  const agora = opts.agora ?? new Date();
  const intervalo = lerIntervalo(url.searchParams.get("de"), url.searchParams.get("ate"), agora);
  if (typeof intervalo === "string") return resposta({ erro: intervalo }, 400);
  const pagamentos = await opts.carregar();
  return resposta(
    {
      versao: 1,
      projeto: PAINEL_PROJETO,
      gerado_em: agora.toISOString().replace(/\.\d{3}Z$/, "Z"),
      moeda: "BRL",
      fuso: "America/Sao_Paulo",
      meses: agregarMeses(pagamentos, intervalo.meses),
    },
    200,
  );
}
