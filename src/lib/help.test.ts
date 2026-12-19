import { describe, expect, it } from "vitest";
import { FAQ, helpFor } from "./help";

describe("helpFor", () => {
  it("acha pelo nome, sem ligar para caixa e espaços", () => {
    expect(helpFor("  Meu   Perfil ")?.title).toBe("Meu perfil");
  });
  it("aceita rótulos com contador", () => {
    expect(helpFor("Avisos, 3 não lidos")?.title).toBe("Avisos");
  });
  it("ignora o que não conhece", () => {
    expect(helpFor("Qualquer coisa")).toBeNull();
    expect(helpFor("")).toBeNull();
    expect(helpFor(null)).toBeNull();
  });
});

describe("ajuda com os nomes atuais", () => {
  it("conhece os botões novos da tela inicial", () => {
    expect(helpFor("Divulgar meu serviço")?.title).toBe("Divulgar meu serviço");
    expect(helpFor("Preciso de um profissional")?.title).toBe("Preciso de um profissional");
    expect(helpFor("Profissionais")?.title).toBe("Profissionais");
  });
  it("a FAQ não manda tocar em botão que não existe mais", () => {
    const text = FAQ.map((f) => `${f.q} ${f.a}`).join(" ");
    expect(text).not.toMatch(/Quero contratar|Quero trabalhar/);
    expect(text).toMatch(/Divulgar meu serviço/);
  });
});
