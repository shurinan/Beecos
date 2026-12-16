import { describe, expect, it } from "vitest";
import {
  agregarMeses,
  chaveConfere,
  lerIntervalo,
  mesSP,
  responderPainel,
  type PagamentoRegistro,
} from "./painel-metricas";

const pg = (over: Partial<PagamentoRegistro>): PagamentoRegistro => ({
  userId: "u1",
  kind: "premium",
  value: 14.9,
  paidAt: "2026-12-10T15:00:00Z",
  refundedAt: null,
  ...over,
});

const AGORA = new Date("2026-12-16T12:00:00Z");
const req = (qs = "", auth?: string) =>
  new Request(`https://x.test/api/public/painel/metricas${qs}`, {
    headers: auth ? { authorization: auth } : {},
  });

describe("mesSP", () => {
  it("pagamento de 01/12 01:00 UTC cai em novembro (fuso de São Paulo)", () => {
    expect(mesSP("2026-12-01T01:00:00Z")).toBe("2026-11");
    expect(mesSP("2026-12-01T03:00:00Z")).toBe("2026-12");
  });
});

describe("lerIntervalo", () => {
  it("sem de e ate: últimos 12 meses terminando no mês atual", () => {
    const r = lerIntervalo(null, null, AGORA);
    expect(typeof r).toBe("object");
    if (typeof r === "string") return;
    expect(r.meses).toHaveLength(12);
    expect(r.meses[0]).toBe("2026-01");
    expect(r.meses[11]).toBe("2026-12");
  });
  it("aceita exatamente 36 meses e recusa 37", () => {
    expect(typeof lerIntervalo("2024-01", "2026-12")).toBe("object");
    expect(typeof lerIntervalo("2023-12", "2026-12")).toBe("string");
  });
  it("recusa formato ruim, ordem invertida e só um dos dois", () => {
    expect(typeof lerIntervalo("2026-13", "2026-12")).toBe("string");
    expect(typeof lerIntervalo("2026-12", "2026-01")).toBe("string");
    expect(typeof lerIntervalo("2026-01", null)).toBe("string");
    expect(typeof lerIntervalo("26-01", "2026-12")).toBe("string");
  });
});

describe("agregarMeses", () => {
  it("meses sem movimento saem com zeros e nenhum mês some", () => {
    const r = agregarMeses([], ["2026-10", "2026-11", "2026-12"]);
    expect(r.map((m) => m.mes)).toEqual(["2026-10", "2026-11", "2026-12"]);
    for (const m of r) {
      expect(m.receita_bruta_centavos).toBe(0);
      expect(m.receita_liquida_centavos).toBe(0);
      expect(m.transacoes).toBe(0);
      expect(m.assinantes_ativos).toBe(0);
    }
  });
  it("limite de mês no fuso de São Paulo", () => {
    const r = agregarMeses([pg({ paidAt: "2026-12-01T01:00:00Z" })], ["2026-11", "2026-12"]);
    expect(r[0]!.receita_bruta_centavos).toBe(1490);
    expect(r[1]!.receita_bruta_centavos).toBe(0);
  });
  it("estorno entra no mês do estorno; líquida = bruta - estornos - taxas", () => {
    const r = agregarMeses(
      [pg({ paidAt: "2026-11-10T15:00:00Z", refundedAt: "2026-12-05T15:00:00Z" })],
      ["2026-11", "2026-12"],
    );
    expect(r[0]!.receita_bruta_centavos).toBe(1490);
    expect(r[0]!.estornos_centavos).toBe(0);
    expect(r[1]!.receita_bruta_centavos).toBe(0);
    expect(r[1]!.estornos_centavos).toBe(1490);
    expect(r[1]!.receita_liquida_centavos).toBe(-1490);
    expect(r[0]!.taxas_centavos).toBe(0);
  });
  it("centavos inteiros, sem perda de arredondamento", () => {
    const r = agregarMeses(
      [pg({ value: 0.1 }), pg({ userId: "u2", value: 0.2 }), pg({ userId: "u3", value: 149 })],
      ["2026-12"],
    );
    expect(r[0]!.receita_bruta_centavos).toBe(10 + 20 + 14900);
    expect(Number.isInteger(r[0]!.receita_bruta_centavos)).toBe(true);
    expect(r[0]!.transacoes).toBe(3);
  });
  it("assinantes: ativos (mensal cobre ~1 mês, anual 12), novos e cancelamentos nulos", () => {
    const r = agregarMeses(
      [
        pg({ userId: "a", paidAt: "2026-11-20T15:00:00Z" }), // cobre até 20/12
        pg({ userId: "b", kind: "annual", value: 149, paidAt: "2026-06-15T15:00:00Z" }), // cobre até 15/06/2027
        pg({ userId: "c", kind: "urgent", value: 2, paidAt: "2026-12-02T15:00:00Z" }), // avulso, não é assinante
      ],
      ["2026-11", "2026-12", "2027-01"],
    );
    expect(r[0]!.assinantes_ativos).toBe(2);
    expect(r[1]!.assinantes_ativos).toBe(2);
    expect(r[2]!.assinantes_ativos).toBe(1);
    expect(r[0]!.novos_assinantes).toBe(1); // a (b entrou em junho)
    expect(r[1]!.novos_assinantes).toBe(0);
    expect(r[1]!.cancelamentos).toBeNull();
    expect(r[1]!.receita_bruta_centavos).toBe(200);
  });
  it("estorno encerra a cobertura do assinante", () => {
    const r = agregarMeses(
      [pg({ paidAt: "2026-10-10T15:00:00Z", refundedAt: "2026-10-12T15:00:00Z" })],
      ["2026-10", "2026-11"],
    );
    expect(r[0]!.assinantes_ativos).toBe(1);
    expect(r[1]!.assinantes_ativos).toBe(0);
  });
  it("renovação do mesmo assinante não conta como novo nem duplica", () => {
    const r = agregarMeses(
      [pg({ paidAt: "2026-10-10T15:00:00Z" }), pg({ paidAt: "2026-11-10T15:00:00Z" })],
      ["2026-10", "2026-11"],
    );
    expect(r[0]!.novos_assinantes).toBe(1);
    expect(r[1]!.novos_assinantes).toBe(0);
    expect(r[1]!.assinantes_ativos).toBe(1);
  });
});

describe("chaveConfere", () => {
  it("confere só a chave igual", async () => {
    expect(await chaveConfere("abc", "abc")).toBe(true);
    expect(await chaveConfere("abd", "abc")).toBe(false);
    expect(await chaveConfere("", "abc")).toBe(false);
  });
});

describe("responderPainel", () => {
  const carregar = async () => [pg({})];
  it("sem segredo configurado: 503", async () => {
    const r = await responderPainel(req("", "Bearer x"), { segredo: undefined, carregar });
    expect(r.status).toBe(503);
  });
  it("sem chave ou com chave errada: 401 sem detalhes", async () => {
    const a = await responderPainel(req(), { segredo: "s3", carregar });
    const b = await responderPainel(req("", "Bearer errada"), { segredo: "s3", carregar });
    const c = await responderPainel(req("", "Basic s3"), { segredo: "s3", carregar });
    expect([a.status, b.status, c.status]).toEqual([401, 401, 401]);
    expect(await b.json()).toEqual({ erro: "nao_autorizado" });
  });
  it("chave certa: 200, no-store e contrato v1 sem dado de pessoa", async () => {
    const r = await responderPainel(req("?de=2026-11&ate=2026-12", "Bearer s3"), {
      segredo: "s3",
      carregar,
      agora: AGORA,
    });
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    const j = await r.json();
    expect(j).toMatchObject({
      versao: 1,
      projeto: "beecos",
      gerado_em: "2026-12-16T12:00:00Z",
      moeda: "BRL",
      fuso: "America/Sao_Paulo",
    });
    expect(j.meses).toHaveLength(2);
    expect(JSON.stringify(j)).not.toMatch(/u1|user|email|nome/i);
  });
  it("intervalo inválido ou acima de 36 meses: 400 (e não lê o banco)", async () => {
    let leu = false;
    const c = async () => {
      leu = true;
      return [];
    };
    const r = await responderPainel(req("?de=2020-01&ate=2026-12", "Bearer s3"), {
      segredo: "s3",
      carregar: c,
    });
    expect(r.status).toBe(400);
    expect(leu).toBe(false);
  });
});
