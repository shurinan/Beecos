import { describe, expect, it } from "vitest";
import {
  postPreview,
  postShareText,
  postShareUrl,
  inviteShareText,
  inviteShareUrl,
  quickPostSearch,
} from "./share";

const job = {
  kind: "job",
  title: "Instalar chuveiro",
  city: "Centro",
  price: "R$ 150",
  slug: "instalar-chuveiro-ab12",
};
const ad = {
  kind: "available",
  title: "Declaração imposto de renda",
  city: "Itaquaquecetuba - SP",
  price: "R$ 95",
  slug: "irpf-cd34",
};

describe("share", () => {
  it("makes a public link", () => {
    expect(postShareUrl("irpf-cd34")).toBe("https://beecos.com.br/v/irpf-cd34");
  });
  it("speaks in first person for the owner", () => {
    expect(postShareText(job, true)).toBe(
      "Estou contratando: Instalar chuveiro em Centro (R$ 150). Veja os detalhes e fale comigo pelo Beecos: https://beecos.com.br/v/instalar-chuveiro-ab12",
    );
    expect(postShareText(ad, true)).toMatch(
      /^Ofereço Declaração imposto de renda em Itaquaquecetuba - SP \(R\$ 95\)\. Veja meu anúncio/,
    );
    expect(postShareText(job, false)).toMatch(/^Olha essa vaga no Beecos/);
  });
  it("invites a provider straight to the quick ad form, with origin marked", () => {
    expect(inviteShareUrl("whatsapp", "home")).toBe(
      "https://beecos.com.br/vaga-rapida?tipo=prestador&utm_source=share&utm_medium=whatsapp&utm_campaign=convite_prestador_rapido&utm_content=home",
    );
    expect(inviteShareText("copy", "minhas-vagas")).toBe(
      "Você faz bico ou presta serviço? Divulga grátis no Beecos, sem cadastro, só o e-mail, sem comprar moedas para liberar contato. Quando um cliente se interessar, você recebe o aviso e conversa: https://beecos.com.br/vaga-rapida?tipo=prestador&utm_source=share&utm_medium=copy&utm_campaign=convite_prestador_rapido&utm_content=minhas-vagas",
    );
  });
  it("lands an old invite link without tipo on the provider form", () => {
    // link compartilhado antes da versão prestador, ainda vivo no WhatsApp
    const old = new URL(
      "https://beecos.com.br/vaga-rapida?utm_source=share&utm_medium=whatsapp&utm_campaign=convite_vaga_rapida&utm_content=home",
    );
    expect(quickPostSearch(Object.fromEntries(old.searchParams))).toEqual({
      tipo: "prestador",
    });
    expect(quickPostSearch({ utm_campaign: "convite_prestador" })).toEqual({
      tipo: "prestador",
    });
    expect(quickPostSearch({ utm_campaign: "convite_prestador_rapido" })).toEqual({
      tipo: "prestador",
    });
  });
  it("makes plain /vaga-rapida the provider form, client only when explicit", () => {
    // o principal é o profissional se divulgar: sem tipo, prestador
    expect(quickPostSearch({})).toEqual({ tipo: "prestador" });
    expect(quickPostSearch({ utm_source: "instagram", utm_campaign: "bio" })).toEqual({
      tipo: "prestador",
    });
    // cliente é o caminho secundário explícito dos botões de contratar
    expect(quickPostSearch({ tipo: "cliente" })).toEqual({ tipo: "cliente" });
    expect(quickPostSearch({ tipo: "cliente", utm_campaign: "convite_vaga_rapida" })).toEqual({
      tipo: "cliente",
    });
  });
  it("lands tipo=prestador on the provider form", () => {
    expect(quickPostSearch({ tipo: "prestador" })).toEqual({ tipo: "prestador" });
    expect(
      quickPostSearch({ tipo: "prestador", utm_campaign: "convite_prestador_rapido" }),
    ).toEqual({ tipo: "prestador" });
  });
  it("builds the link preview", () => {
    expect(postPreview({ ...job, description: "Chuveiro  queimou" })).toEqual({
      title: "Vaga: Instalar chuveiro — Centro",
      description: "R$ 150 · Chuveiro queimou",
    });
    expect(postPreview({ ...ad, description: "x".repeat(200) }).description.length).toBeLessThan(
      170,
    );
  });
});
