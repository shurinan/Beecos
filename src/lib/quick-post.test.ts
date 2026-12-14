import { describe, expect, it } from "vitest";
import {
  isQuickPost,
  isValidQuickEmail,
  normalizeQuickEmail,
  quickClaimUrl,
  quickPostError,
  quickPostRpcError,
  type QuickPostForm,
} from "./quick-post";

const BASE: QuickPostForm = {
  title: "Preciso de um eletricista",
  city: "Itaquaquecetuba - SP",
  email: "teste@exemplo.com",
  professionId: "prof-1",
  serviceId: null,
  other: false,
};

describe("quick post validators", () => {
  it("accepts a complete form", () => {
    expect(quickPostError(BASE)).toBeNull();
  });
  it("requires a title and a city", () => {
    expect(quickPostError({ ...BASE, title: "  " })).toMatch(/precisa/);
    expect(quickPostError({ ...BASE, title: "  " }, "available")).toMatch(/oferece/);
    expect(quickPostError({ ...BASE, city: "" })).toMatch(/cidade/);
  });
  it("requires a profession or Outro", () => {
    expect(quickPostError({ ...BASE, professionId: null })).toMatch(/profissão/);
    expect(quickPostError({ ...BASE, professionId: null, other: true })).toBeNull();
  });
  it("requires a valid email — the only contact", () => {
    expect(quickPostError({ ...BASE, email: "" })).toMatch(/e-mail/);
    expect(quickPostError({ ...BASE, email: "nao-e-email" })).toMatch(/e-mail/);
  });
  it("enforces the text limits", () => {
    expect(quickPostError({ ...BASE, title: "x".repeat(81) })).toMatch(/80/);
    expect(quickPostError({ ...BASE, city: "x".repeat(61) })).toMatch(/60/);
  });
});

describe("quick post contact normalization", () => {
  it("lowercases and trims emails", () => {
    expect(normalizeQuickEmail("  Teste@Exemplo.COM ")).toBe("teste@exemplo.com");
    expect(isValidQuickEmail("a@b.co")).toBe(true);
    expect(isValidQuickEmail("a@b")).toBe(false);
    expect(isValidQuickEmail("a b@c.d")).toBe(false);
  });
});

describe("quick post helpers", () => {
  it("detects a quick post by the missing author", () => {
    expect(isQuickPost({ user_id: null })).toBe(true);
    expect(isQuickPost({ user_id: undefined })).toBe(true);
    expect(isQuickPost({ user_id: "abc" })).toBe(false);
  });
  it("builds the claim link", () => {
    expect(quickClaimUrl("abc123")).toBe("/resgatar?token=abc123");
  });
  it("translates database errors to plain words", () => {
    expect(quickPostRpcError(new Error("LIMITE_VAGA_RAPIDA"))).toMatch(/hoje/);
    expect(quickPostRpcError(new Error("VAGA_RAPIDA_SEM_CONTATO"))).toMatch(/e-mail/);
    expect(quickPostRpcError(new Error("RESGATE_INVALIDO"))).toMatch(/expirou/);
    expect(quickPostRpcError(new Error("RESGATE_EMAIL_DIFERENTE"))).toMatch(/outro e-mail/);
    expect(quickPostRpcError(new Error("algo estranho"))).toBeNull();
  });
});
