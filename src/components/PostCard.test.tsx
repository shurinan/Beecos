import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  userId: "visitante" as string | null,
  openPostEditor: vi.fn(() => true),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    onClick,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    to?: string;
    params?: unknown;
    search?: unknown;
  }) => {
    const { to, params: _params, search: _search, ...anchorProps } = props;
    return (
      <a
        href={to ?? "#"}
        {...anchorProps}
        onClick={(event) => {
          event.preventDefault();
          onClick?.(event);
        }}
      >
        {children}
      </a>
    );
  },
}));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ userId: mocks.userId }) }));
vi.mock("@/lib/badges", () => ({ useBadge: () => ({ info: null, tier: null }) }));
vi.mock("@/lib/post-editor", () => ({ openPostEditor: mocks.openPostEditor }));
vi.mock("@/lib/data", () => ({
  KIND_LABEL: { job: "Quero contratar", available: "Quero trabalhar" },
  timeAgo: () => "agora",
}));
vi.mock("@/lib/post-photos", () => ({
  photoUrl: (path: string) => `https://example.test/${path}`,
  sortPhotos: (photos: unknown[] | null | undefined) => photos ?? [],
}));
vi.mock("@/components/PhotoGallery", () => ({
  PhotoGallery: ({ premiumInvite }: { premiumInvite?: boolean }) =>
    premiumInvite ? <div>Convite Premium da galeria</div> : <div>Galeria sem convite</div>,
}));
vi.mock("@/components/PostActions", () => ({
  PostActions: () => <div>Ações do detalhe</div>,
}));
vi.mock("@/components/profile-bits", () => ({ Avatar: () => <span>Foto</span> }));
vi.mock("@/components/Seal", () => ({ UserSeal: () => null }));

import { CommunityPostCard } from "./CommunityPostCard";
import { PostCard, type PostWithAuthor } from "./PostCard";

const post: PostWithAuthor = {
  id: "post-1",
  slug: "eletricista-disponivel-a3f9c1",
  kind: "available",
  title: "Eletricista para reparos",
  description: "Troca de disjuntores e tomadas.",
  city: "Mogi das Cruzes",
  price: "A combinar",
  created_at: new Date().toISOString(),
  user_id: "autor",
  professions: { name: "Eletricista", slug: "eletricista" },
  services: null,
  profiles: { full_name: "Maria Silva", slug: "maria-silva", profile_skills: [] },
  post_photos: [{ id: "foto-1", path: "autor/foto.jpg", sort: 0 }],
};

beforeEach(() => {
  mocks.userId = "visitante";
  mocks.openPostEditor.mockClear();
  mocks.openPostEditor.mockReturnValue(true);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("PostCard clicável", () => {
  it("abre o detalhe ao clicar no corpo do card", async () => {
    render(<PostCard post={post} />);
    fireEvent.click(screen.getByText("Troca de disjuntores e tomadas."));
    expect(await screen.findByText("Ações do detalhe")).toBeInTheDocument();
  });

  it("abre o detalhe com Enter e Espaço quando o card está focado", async () => {
    render(<PostCard post={post} />);
    const card = screen.getByRole("button", {
      name: "Ver profissional: Eletricista para reparos",
    });
    card.focus();
    fireEvent.keyDown(card, { key: "Enter" });
    expect(await screen.findByText("Ações do detalhe")).toBeInTheDocument();

    cleanup();
    render(<PostCard post={post} />);
    const cardAgain = screen.getByRole("button", {
      name: "Ver profissional: Eletricista para reparos",
    });
    cardAgain.focus();
    fireEvent.keyDown(cardAgain, { key: " " });
    expect(await screen.findByText("Ações do detalhe")).toBeInTheDocument();
  });

  it("não abre o detalhe ao clicar no link interno do perfil", () => {
    render(<PostCard post={post} />);
    fireEvent.click(screen.getByText("Ver perfil"));
    expect(screen.queryByText("Ações do detalhe")).toBeNull();
  });

  it("não abre o detalhe quando há texto selecionado", () => {
    vi.spyOn(window, "getSelection").mockReturnValue({
      toString: () => "disjuntores",
    } as Selection);
    render(<PostCard post={post} />);
    fireEvent.click(screen.getByText("Troca de disjuntores e tomadas."));
    expect(screen.queryByText("Ações do detalhe")).toBeNull();
  });

  it("no próprio card, clicar no corpo abre o editor como o botão Editar", () => {
    mocks.userId = "autor";
    render(<PostCard post={post} />);
    fireEvent.click(screen.getByText("Troca de disjuntores e tomadas."));
    expect(mocks.openPostEditor).toHaveBeenCalledWith("post-1");
    expect(screen.queryByText("Ações do detalhe")).toBeNull();
  });
});

describe("selo Premium", () => {
  it("aparece uma vez, como carimbo no canto da capa", () => {
    render(<PostCard post={{ ...post, premium: true }} />);
    const stamp = screen.getByText("Premium");
    expect(stamp).toHaveClass("absolute", "right-3", "top-3.5", "-rotate-6", "bg-[#ffc81f]");
    expect(screen.getAllByText("Premium")).toHaveLength(1);
  });

  it("não aparece para quem não é Premium", () => {
    render(<PostCard post={post} />);
    expect(screen.queryByText("Premium")).toBeNull();
  });
});

describe("CommunityPostCard clicável", () => {
  it("abre pelo corpo e preserva o botão Tenho interesse", async () => {
    const onApply = vi.fn();
    render(
      <CommunityPostCard
        post={{ ...post, kind: "job", title: "Preciso de eletricista" }}
        slots={undefined}
        distance={undefined}
        mine={false}
        onApply={onApply}
        busy={false}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Tenho interesse" }));
    expect(onApply).toHaveBeenCalledOnce();
    expect(screen.queryByText("Ações do detalhe")).toBeNull();

    fireEvent.click(screen.getByText("Preciso de eletricista"));
    expect(await screen.findByText("Ações do detalhe")).toBeInTheDocument();
  });
});

describe("prova social deslogado", () => {
  it("mostra nome, foto e avaliação sem pedir login para ver quem publicou", () => {
    mocks.userId = null;
    render(<PostCard post={{ ...post, author_avg_rating: 4.9, author_review_count: 12 }} />);
    expect(screen.getByText("Maria Silva")).toBeInTheDocument();
    expect(screen.getByText("Foto")).toBeInTheDocument();
    expect(screen.getByText("4,9 (12 avaliações)")).toBeInTheDocument();
    expect(screen.getByText("Entrar para conversar")).toBeInTheDocument();
    expect(screen.queryByText(/Entre para ver quem publicou/)).toBeNull();
  });

  it("sem leitura pública do autor, cai no convite antigo", () => {
    mocks.userId = null;
    render(<PostCard post={{ ...post, profiles: null }} />);
    expect(screen.getByText(/Entre para ver quem publicou/)).toBeInTheDocument();
  });
});

describe("card leve", () => {
  it("foto do trabalho em 68px e no máximo 2 selos na capa", () => {
    render(<PostCard post={{ ...post, user_id: null, profiles: null, urgent: true }} light />);
    const photoButton = screen.getByRole("button", { name: "1 foto: ver" });
    expect(photoButton).toHaveClass("h-[68px]", "w-[68px]");
    expect(screen.getByText("Urgente")).toBeInTheDocument();
    expect(screen.getByText("Anúncio rápido")).toBeInTheDocument();
    expect(screen.queryByText("Disponível")).toBeNull();
  });

  it("lista longa sem sombra dura; destaque mantém o block-card", () => {
    const { container, rerender } = render(<PostCard post={post} light />);
    expect(container.querySelector("article")).toHaveClass("shadow-none");
    expect(container.querySelector("article")).not.toHaveClass("block-card");
    rerender(<PostCard post={post} />);
    expect(container.querySelector("article")).toHaveClass("block-card");
  });
});

describe("convite Premium da galeria", () => {
  it("só aparece para o dono Grátis, nunca para visitante", () => {
    mocks.userId = "autor";
    const { rerender } = render(<PostCard post={{ ...post, premium: false }} full />);
    expect(screen.getByText("Convite Premium da galeria")).toBeInTheDocument();

    mocks.userId = "visitante";
    rerender(<PostCard post={{ ...post, premium: false }} full />);
    expect(screen.getByText("Galeria sem convite")).toBeInTheDocument();
    expect(screen.queryByText("Convite Premium da galeria")).toBeNull();

    mocks.userId = null;
    rerender(<PostCard post={{ ...post, premium: false }} full />);
    expect(screen.queryByText("Convite Premium da galeria")).toBeNull();
  });
});
