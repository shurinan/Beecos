import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ push: "off" as string }));
vi.mock("@/lib/push", () => ({
  getPushState: async () => state.push,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="/x">{children}</a>,
}));

import { ProfileChecklist } from "./ProfileChecklist";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  state.push = "off";
});

const base = {
  userId: "u1",
  hasPhoto: false,
  hasServiceOrPost: false,
  hasArea: false,
  role: "prestador",
};

describe("ProfileChecklist", () => {
  it("mostra progresso e os passos que faltam", async () => {
    render(<ProfileChecklist {...base} hasPhoto />);
    expect(await screen.findByText("1 de 5 feitos. Leva 1 minuto.")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    expect(screen.getByText("Divulgar meu serviço")).toBeInTheDocument();
    expect(screen.getByText("Ligar os avisos")).toBeInTheDocument();
    expect(screen.getByText("Deixar seu WhatsApp")).toBeInTheDocument();
  });

  it("cliente vê o passo de publicar o que precisa", async () => {
    render(<ProfileChecklist {...base} role="cliente" />);
    expect(await screen.findByText("Publicar o que você precisa")).toBeInTheDocument();
    expect(screen.queryByText("Deixar seu WhatsApp")).toBeNull();
  });

  it("some quando está tudo feito e quando a pessoa dispensa", async () => {
    state.push = "on";
    const { rerender } = render(
      <ProfileChecklist {...base} hasPhoto hasServiceOrPost hasWhatsapp hasArea />,
    );
    await vi.waitFor(() => expect(screen.queryByText("Complete seu perfil")).toBeNull());

    state.push = "off";
    rerender(<ProfileChecklist {...base} />);
    fireEvent.click(await screen.findByRole("button", { name: "Dispensar checklist" }));
    expect(screen.queryByText("Complete seu perfil")).toBeNull();
    expect(localStorage.getItem("beecos-checklist-dispensado:u1")).toBe("1");
  });
});
