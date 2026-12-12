import { describe, expect, it } from "vitest";
import { pickAvailableProfessionals, type HomeProfessional } from "./HomeProfessionals";

const NOW = new Date("2026-12-12T03:00:00.000Z");

const post = (id: string, extra: Partial<HomeProfessional> = {}) =>
  ({
    id,
    kind: "available",
    hidden_at: null,
    closed_at: null,
    expires_at: null,
    ...extra,
  }) as HomeProfessional;

describe("pickAvailableProfessionals", () => {
  it("mantém a ordem da aba e tira anúncio que não é de profissional disponível", () => {
    const posts = [post("a"), post("b", { kind: "job" }), post("c")];
    expect(pickAvailableProfessionals(posts, 6, NOW).map((p) => p.id)).toEqual(["a", "c"]);
  });

  it("tira ocultos, fechados e expirados", () => {
    const posts = [
      post("oculto", { hidden_at: "2026-12-11T00:00:00.000Z" }),
      post("fechado", { closed_at: "2026-12-11T00:00:00.000Z" }),
      post("expirado", { expires_at: "2026-12-11T00:00:00.000Z" }),
      post("aberto", { expires_at: "2026-12-13T00:00:00.000Z" }),
    ];
    expect(pickAvailableProfessionals(posts, 6, NOW).map((p) => p.id)).toEqual(["aberto"]);
  });

  it("fica só com os profissionais da home", () => {
    const posts = Array.from({ length: 10 }, (_, i) => post(String(i)));
    expect(pickAvailableProfessionals(posts, 6, NOW)).toHaveLength(6);
  });
});
