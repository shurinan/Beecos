import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
    <a href="/plano" onClick={onClick}>
      {children}
    </a>
  ),
}));

import { PremiumLimitHost } from "./PremiumLimitHost";
import { openPremiumLimit } from "@/lib/premium-limit";

afterEach(cleanup);

describe("PremiumLimitHost", () => {
  it("transforma o limite de conversas em tela de venda com alternativa de indicação", () => {
    render(<PremiumLimitHost />);
    act(() => {
      expect(openPremiumLimit("chats")).toBe(true);
    });

    expect(screen.getByText("Suas conversas grátis acabaram")).toBeInTheDocument();
    expect(screen.getByText(/Você usou suas 5 conversas grátis de/)).toBeInTheDocument();
    expect(
      screen.getByText(/Excluir uma vaga ou conversa não devolve o limite do mês/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Assinar Premium/)).toBeInTheDocument();
    expect(screen.getByText("Ver planos")).toBeInTheDocument();
    expect(screen.getByText(/Traga 5 prestadores e ganhe 1 mês de Premium/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Agora não" }));
    expect(screen.queryByText("Suas conversas grátis acabaram")).toBeNull();
  });
});
