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
  firstPaidAt: null,
  jobs: 1,
  chats: 4,
};

afterEach(cleanup);

describe("PlanUsageCard", () => {
  it("mostra as cotas e avisa quando resta uma de cada", () => {
    render(<PlanUsageCard usage={base} />);
    expect(screen.getByText("Plano Grátis")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText("4/5")).toBeInTheDocument();
    expect(screen.getByText("Resta 1 vaga e 1 conversa grátis neste mês.")).toBeInTheDocument();
    expect(
      screen.getByText("Excluir uma vaga ou conversa não devolve o limite do mês."),
    ).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: /Conversas novas/ })).toHaveAttribute(
      "aria-valuenow",
      "4",
    );
  });

  it("mostra Premium sem medidor de limite", () => {
    render(<PlanUsageCard usage={{ ...base, premium: true, jobs: 9, chats: 20 }} />);
    expect(screen.getByText("Plano Premium")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});
