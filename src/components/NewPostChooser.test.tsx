import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
}));

import { NewPostChooser } from "./NewPostChooser";

afterEach(() => {
  cleanup();
  navigate.mockClear();
});

describe("NewPostChooser", () => {
  it("mostra os dois lados em primeira pessoa, com exemplo", () => {
    render(<NewPostChooser open onOpenChange={() => {}} />);
    expect(screen.getByText("O que você quer fazer?")).toBeInTheDocument();
    expect(screen.getByText("Preciso de um profissional")).toBeInTheDocument();
    expect(screen.getByText("Ex.: preciso de um eletricista em casa")).toBeInTheDocument();
    expect(screen.getByText("Quero divulgar meu serviço")).toBeInTheDocument();
    expect(screen.getByText("Ex.: sou eletricista e quero clientes")).toBeInTheDocument();
    expect(screen.getByText("Você pode fazer os dois com a mesma conta.")).toBeInTheDocument();
  });

  it("cliente cai em contratar e prestador em trabalhar", () => {
    render(<NewPostChooser open onOpenChange={() => {}} />);
    fireEvent.click(screen.getByText("Preciso de um profissional"));
    expect(navigate).toHaveBeenCalledWith({ to: "/publicar", search: { tipo: "contratar" } });
    fireEvent.click(screen.getByText("Quero divulgar meu serviço"));
    expect(navigate).toHaveBeenCalledWith({ to: "/publicar", search: { tipo: "trabalhar" } });
  });
});
