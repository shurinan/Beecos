import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  from: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: mocks.rpc, from: mocks.from },
}));

async function load() {
  vi.resetModules();
  return import("./public-authors");
}

function tableResult(rows: unknown[] | null, error: unknown = null) {
  return {
    select: () => ({
      in: () => Promise.resolve({ data: rows, error }),
    }),
  };
}

beforeEach(() => {
  mocks.rpc.mockReset();
  mocks.from.mockReset();
});

describe("ratingLabel", () => {
  it("formata média e quantidade em português", async () => {
    const { ratingLabel } = await load();
    expect(ratingLabel(4.9, 12)).toBe("4,9 (12 avaliações)");
    expect(ratingLabel(5, 1)).toBe("5,0 (1 avaliação)");
    expect(ratingLabel(null, 0)).toBeNull();
    expect(ratingLabel(4.5, 0)).toBeNull();
    expect(ratingLabel(null, 3)).toBeNull();
  });
});

describe("mergePublicAuthors", () => {
  it("junta nome, foto e avaliação sem apagar o perfil já trazido", async () => {
    const { mergePublicAuthors } = await load();
    type TestPost = {
      id: string;
      user_id: string | null;
      profiles: {
        full_name: string;
        slug?: string | null;
        avatar_path?: string | null;
        profile_skills?: unknown[];
      } | null;
      author_avg_rating?: number | null;
      author_review_count?: number;
    };
    const posts: TestPost[] = [
      { id: "1", user_id: "a", profiles: null },
      {
        id: "2",
        user_id: "b",
        profiles: { full_name: "Nome Logado", slug: "b", avatar_path: "b.jpg", profile_skills: [] },
      },
      { id: "3", user_id: null, profiles: null },
    ];
    const authors = new Map([
      [
        "a",
        {
          user_id: "a",
          full_name: "Maria Silva",
          slug: "maria",
          avatar_path: "maria.jpg",
          avg_rating: 4.9,
          review_count: 12,
        },
      ],
      [
        "b",
        {
          user_id: "b",
          full_name: "Outro Nome",
          slug: "outro",
          avatar_path: "outro.jpg",
          avg_rating: 5,
          review_count: 1,
        },
      ],
    ]);
    const merged = mergePublicAuthors(posts, authors);
    expect(merged[0]?.profiles?.full_name).toBe("Maria Silva");
    expect(merged[0]?.profiles?.avatar_path).toBe("maria.jpg");
    expect(merged[0]?.author_avg_rating).toBe(4.9);
    expect(merged[0]?.author_review_count).toBe(12);
    expect(merged[1]?.profiles?.full_name).toBe("Nome Logado");
    expect(merged[1]?.author_review_count).toBe(1);
    expect(merged[2]).toBe(posts[2]);
  });
});

describe("fetchPublicAuthors", () => {
  it("usa a função do banco quando ela existe", async () => {
    mocks.rpc.mockResolvedValue({
      data: [
        {
          user_id: "a",
          full_name: "Maria Silva",
          slug: "maria",
          avatar_path: "maria.jpg",
          avg_rating: 4.9,
          review_count: 12,
        },
      ],
      error: null,
    });
    const { fetchPublicAuthors } = await load();
    const authors = await fetchPublicAuthors(["a", "a", null]);
    expect(mocks.rpc).toHaveBeenCalledWith("public_post_authors", { _ids: ["a"] });
    expect(authors.get("a")?.full_name).toBe("Maria Silva");
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("sem a função, tenta as colunas públicas e respeita esconder de visitantes", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "function does not exist" } });
    mocks.from.mockImplementation((table: string) =>
      table === "profiles"
        ? tableResult([
            {
              id: "a",
              full_name: "Maria Silva",
              slug: "maria",
              avatar_path: "maria.jpg",
              hide_from_visitors: true,
            },
          ])
        : tableResult([{ user_id: "a", avg_rating: 4.5, review_count: 3 }]),
    );
    const { fetchPublicAuthors } = await load();
    const authors = await fetchPublicAuthors(["a"]);
    expect(authors.get("a")).toEqual({
      user_id: "a",
      full_name: "Maria",
      slug: null,
      avatar_path: null,
      avg_rating: 4.5,
      review_count: 3,
    });
  });

  it("sem permissão de leitura, devolve vazio sem quebrar a lista", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "function does not exist" } });
    mocks.from.mockImplementation(() => tableResult(null, { message: "permission denied" }));
    const { fetchPublicAuthors, withPublicAuthors } = await load();
    await expect(fetchPublicAuthors(["a"])).resolves.toEqual(new Map());
    const posts = [{ id: "1", user_id: "a", profiles: null }];
    await expect(withPublicAuthors(posts)).resolves.toBe(posts);
  });
});
