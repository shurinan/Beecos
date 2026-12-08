import { describe, expect, it } from "vitest";
import {
  isQuickPost,
  isValidQuickEmail,
  isValidQuickPhone,
  normalizeQuickEmail,
  normalizeQuickPhone,
  quickClaimUrl,
  quickPostError,
  quickPostRpcError,
  type QuickPostForm,
} from "./quick-post";

const BASE: QuickPostForm = {
  title: "Preciso de um eletricista",
  description: "",
  city: "Itaquaquecetuba - SP",
  price: "",
  email: "teste@exemplo.com",
  phone: "",
  professionId: "prof-1",
  serviceId: null,
  other: false,
};

describe("quick post validators", () => {
  it("accepts a complete form", () => {
    expect(quickPostError(BASE)).toBeNull();
  });
  it("accepts phone-only contact", () => {
    expect(quickPostError({ ...BASE, email: "", phone: "(11) 98765-4321" })).toBeNull();
  });
  it("requires a title and a city", () => {
    expect(quickPostError({ ...BASE, title: "  " })).toMatch(/precisa/);
    expect(quickPostError({ ...BASE, city: "" })).toMatch(/cidade/);
  });
  it("requires a profession or Outro", () => {
    expect(quickPostError({ ...BASE, professionId: null })).toMatch(/profissão/);
    expect(quickPostError({ ...BASE, professionId: null, other: true })).toBeNull();
  });
  it("requires at least one contact", () => {
    expect(quickPostError({ ...BASE, email: "", phone: "" })).toMatch(/WhatsApp ou e-mail/);
  });
  it("rejects a bad email or phone", () => {
    expect(quickPostError({ ...BASE, email: "nao-e-email" })).toMatch(/e-mail/);
    expect(quickPostError({ ...BASE, email: "", phone: "123" })).toMatch(/WhatsApp/);
  });
  it("enforces the text limits", () => {
    expect(quickPostError({ ...BASE, title: "x".repeat(81) })).toMatch(/80/);
    expect(quickPostError({ ...BASE, description: "x".repeat(601) })).toMatch(/600/);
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
  it("keeps only digits in phones", () => {
    expect(normalizeQuickPhone("(11) 98765-4321")).toBe("11987654321");
    expect(isValidQuickPhone("11987654321")).toBe(true);
    expect(isValidQuickPhone("1187654321")).toBe(true);
    expect(isValidQuickPhone("119876543")).toBe(false);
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
    expect(quickPostRpcError(new Error("VAGA_RAPIDA_SEM_CONTATO"))).toMatch(/WhatsApp ou e-mail/);
    expect(quickPostRpcError(new Error("RESGATE_INVALIDO"))).toMatch(/expirou/);
    expect(quickPostRpcError(new Error("RESGATE_EMAIL_DIFERENTE"))).toMatch(/outro e-mail/);
    expect(quickPostRpcError(new Error("algo estranho"))).toBeNull();
  });
});
