import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="/plano">{children}</a>,
}));

import { PlanUsageCard } from "./PlanUsageCard";
import type { PlanUsage } from "@/lib/plans";

const base: PlanUsage = {
  premium: false,
  activeUntil: null,
  cancelRequestedAt: null,
  annual: false,
  referral: false,
  instagramFreeMonth: false,
  firstPaidAt: null,
  jobs: 1,
  chats: 4,
};

afterEach(cleanup);

describe("PlanUsageCard", () => {
  it("mostra o uso do Grátis em uma linha e avisa quando resta uma de cada", () => {
    render(<PlanUsageCard usage={base} />);
    expect(screen.getByText(/Plano grátis: 1 de 2 vagas/)).toBeInTheDocument();
    expect(screen.getByText(/4 de 5 conversas neste mês/)).toBeInTheDocument();
    expect(screen.getByText("Resta 1 vaga e 1 conversa grátis neste mês.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver planos" })).toBeInTheDocument();
    // simplificação: sem medidor/barra disputando a tela
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("mostra Premium em uma linha, sem limite", () => {
    render(<PlanUsageCard usage={{ ...base, premium: true, jobs: 9, chats: 20 }} />);
    expect(screen.getByText(/Plano Premium: vagas e conversas sem limite/)).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("mostra o contador do mês grátis, sem cartão cadastrado", () => {
    const activeUntil = new Date(Date.now() + 12 * 86400_000).toISOString();
    render(
      <PlanUsageCard
        usage={{ ...base, premium: true, referral: true, instagramFreeMonth: true, activeUntil }}
      />,
    );
    expect(
      screen.getByText(/Mês grátis: restam 12 dias, sem cartão cadastrado/),
    ).toBeInTheDocument();
  });
});
