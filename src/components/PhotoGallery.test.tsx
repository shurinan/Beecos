import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href="/plano" {...props}>
      {children}
    </a>
  ),
}));

import { PhotoGallery } from "./PhotoGallery";

afterEach(cleanup);

describe("PhotoGallery", () => {
  it("mostra o convite Premium depois das 3 fotos do plano Grátis", () => {
    render(
      <PhotoGallery urls={["/1.jpg", "/2.jpg", "/3.jpg"]} title="Pintura de sala" premiumInvite />,
    );
    expect(screen.getByText("Seja Premium e mostre mais do seu trabalho")).toBeInTheDocument();
    expect(screen.getByText(/Até 10 fotos/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Ampliar foto/ })).toHaveLength(3);
  });

  it("não mostra convite para anúncio Premium", () => {
    render(<PhotoGallery urls={["/1.jpg"]} title="Pintura de sala" />);
    expect(screen.queryByText(/Seja Premium/)).toBeNull();
  });
});
