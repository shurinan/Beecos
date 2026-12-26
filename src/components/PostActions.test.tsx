// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { PostWithAuthor } from "@/components/PostCard";

const auth = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
  useNavigate: () => () => undefined,
}));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ ...auth, ready: true, session: null }) }));
vi.mock("@/lib/plans", async (original) => ({
  ...(await original<typeof import("@/lib/plans")>()),
  getPlanUsage: async () => null,
}));
vi.mock("@/lib/quick-post", async (original) => ({
  ...(await original<typeof import("@/lib/quick-post")>()),
  myQuickPostInterest: async () => false,
}));

import { PostActions } from "@/components/PostActions";

function show(viewer: string | null, author: string | null) {
  auth.userId = viewer;
  const post = {
    id: "p1",
    user_id: author,
    kind: "job",
    slug: "trocar-disjuntor-a3f9c1",
    title: "Trocar disjuntor",
    professions: { slug: "eletricista", name: "Eletricista" },
  } as unknown as PostWithAuthor;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PostActions post={post} />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("PostActions: quem é o dono", () => {
  it("visitante na vaga rápida (sem autor) vê o interesse, não os botões do dono", () => {
    show(null, null);
    expect(screen.getByText("Tenho interesse")).toBeTruthy();
    expect(screen.queryByText("Editar vaga")).toBeNull();
    expect(screen.queryByText("Ver interessados")).toBeNull();
  });

  it("pessoa logada na vaga rápida também vê o interesse", () => {
    show("ana", null);
    expect(screen.getByText("Tenho interesse")).toBeTruthy();
    expect(screen.queryByText("Editar vaga")).toBeNull();
  });

  it("o dono continua com editar e ver interessados", () => {
    show("ana", "ana");
    expect(screen.getByText("Editar vaga")).toBeTruthy();
    expect(screen.getByText("Ver interessados")).toBeTruthy();
    expect(screen.queryByText("Tenho interesse")).toBeNull();
  });
});
