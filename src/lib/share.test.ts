import { describe, expect, it } from "vitest";
import {
  postPreview,
  postShareText,
  postShareUrl,
  quickPostShareText,
  quickPostShareUrl,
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
  it("links straight to creating a quick vaga, with origin marked", () => {
    expect(quickPostShareUrl("whatsapp", "home")).toBe(
      "https://beecos.com.br/vaga-rapida?utm_source=share&utm_medium=whatsapp&utm_campaign=vaga_rapida&utm_content=home",
    );
    expect(quickPostShareText("copy", "vaga-rapida-sucesso")).toBe(
      "Precisa de um profissional? Publica a vaga grátis no Beecos, sem cadastro, só o e-mail: https://beecos.com.br/vaga-rapida?utm_source=share&utm_medium=copy&utm_campaign=vaga_rapida&utm_content=vaga-rapida-sucesso",
    );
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
