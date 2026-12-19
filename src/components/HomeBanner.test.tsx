import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeBanner } from "./HomeBanner";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("HomeBanner", () => {
  it("slogan visível na primeira dobra, não só para leitor de tela", () => {
    render(<HomeBanner />);
    const slogan = screen.getByText("Precisou? Achou. Combinou? Fechou.");
    expect(slogan).toBeInTheDocument();
    expect(slogan).not.toHaveClass("sr-only");
  });

  it("bolinhas do carrossel têm alvo de toque de 44px", () => {
    render(<HomeBanner />);
    for (const dot of screen.getAllByRole("button", { name: /Ir para a foto/ })) {
      expect(dot).toHaveClass("h-11");
      expect(dot).toHaveClass("min-w-11");
    }
  });

  it("primeiro slide fala de profissionais em geral, não só de obra", () => {
    render(<HomeBanner />);
    expect(
      screen.getByRole("heading", { name: "Profissionais de confiança perto de você" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Pedreiro, diarista, eletricista e mais/)).toBeInTheDocument();
  });
});
