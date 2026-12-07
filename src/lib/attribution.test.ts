import { afterEach, describe, expect, it } from "vitest";
import {
  clearAttribution,
  isNewAccount,
  peekAttribution,
  resolveSignupRole,
  roleFromDestination,
  roleFromUtmContent,
  saveAttributionFromSearch,
} from "./attribution";

afterEach(() => localStorage.clear());

describe("stored attribution", () => {
  it("keeps the first touch for 30 days", () => {
    saveAttributionFromSearch("?utm_source=instagram&utm_medium=bio&utm_content=contratar", 1000);
    expect(peekAttribution(2000)).toEqual({
      source: "instagram",
      medium: "bio",
      content: "contratar",
    });
    // um segundo UTM não sobrescreve a primeira origem
    saveAttributionFromSearch("?utm_source=google&utm_medium=cpc", 3000);
    expect(peekAttribution(4000)?.source).toBe("instagram");
    expect(peekAttribution(1000 + 31 * 86400_000)).toBeNull();
    clearAttribution();
    expect(peekAttribution(2000)).toBeNull();
  });
  it("ignores invalid values", () => {
    saveAttributionFromSearch("?utm_source=%01invalido&utm_medium=bio");
    expect(peekAttribution()).toEqual({ medium: "bio" });
    clearAttribution();
    saveAttributionFromSearch("?utm_source=" + "x".repeat(101));
    expect(peekAttribution()).toBeNull();
  });
  it("ignores an empty query", () => {
    saveAttributionFromSearch("?q=eletricista");
    expect(peekAttribution()).toBeNull();
  });
});

describe("signup role", () => {
  it("derives from the remembered destination", () => {
    expect(roleFromDestination("/publicar?tipo=contratar")).toBe("cliente");
    expect(roleFromDestination("/publicar?tipo=trabalhar")).toBe("prestador");
    expect(roleFromDestination("/vagas/eletricista/a1b2c3")).toBeNull();
    expect(roleFromDestination(null)).toBeNull();
  });
  it("derives from utm_content", () => {
    expect(roleFromUtmContent("contratar")).toBe("cliente");
    expect(roleFromUtmContent("prestador")).toBe("prestador");
    expect(roleFromUtmContent("outra")).toBeNull();
  });
  it("prefers ?papel=, then destination, then utm_content", () => {
    expect(resolveSignupRole({ papel: "prestador", destination: "/publicar?tipo=contratar" })).toBe(
      "prestador",
    );
    expect(resolveSignupRole({ destination: "/publicar?tipo=contratar" })).toBe("cliente");
    expect(resolveSignupRole({ content: "prestador" })).toBe("prestador");
    expect(resolveSignupRole({})).toBeNull();
  });
});

describe("isNewAccount", () => {
  it("accepts accounts created in the last 3 days", () => {
    const now = Date.now();
    expect(isNewAccount(new Date(now - 60_000).toISOString(), now)).toBe(true);
    expect(isNewAccount(new Date(now - 4 * 86400_000).toISOString(), now)).toBe(false);
    expect(isNewAccount(undefined, now)).toBe(false);
  });
});
