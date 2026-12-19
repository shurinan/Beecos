import { describe, expect, it } from "vitest";
import { EMPTY_DRAFT } from "./post-form";
import {
  isEmptyPublishDraft,
  parsePublishDraft,
  serializePublishDraft,
  type SavedPublishDraft,
} from "./publish-draft";

const value: SavedPublishDraft = {
  draft: {
    ...EMPTY_DRAFT,
    kind: "available",
    title: "Pintor disponível",
    description: "Pinto casa e apartamento.",
    cep: "08500-000",
    pick: { professionId: "p1", other: false, serviceIds: ["s1"] },
  },
  channelId: "",
  days: 7,
  daysTouched: true,
  hadPhotos: false,
};

describe("rascunho de publicar (localStorage)", () => {
  it("guarda e restaura sem fotos nem lugar do CEP", () => {
    const raw = serializePublishDraft("u1", value, 1000);
    const back = parsePublishDraft(raw, "u1", 2000);
    expect(back?.draft.title).toBe("Pintor disponível");
    expect(back?.draft.kind).toBe("available");
    expect(back?.draft.pick.professionId).toBe("p1");
    expect(back?.draft.photos.added).toEqual([]);
    expect(back?.draft.place).toBeNull();
    expect(back?.days).toBe(7);
  });

  it("não restaura rascunho de outra pessoa, velho ou quebrado", () => {
    const raw = serializePublishDraft("u1", value, 1000);
    expect(parsePublishDraft(raw, "u2", 2000)).toBeNull();
    expect(parsePublishDraft(raw, "u1", 1000 + 31 * 24 * 3600_000)).toBeNull();
    expect(parsePublishDraft("{quebrado", "u1")).toBeNull();
    expect(parsePublishDraft(null, "u1")).toBeNull();
  });

  it("rascunho vazio não é guardado", () => {
    expect(isEmptyPublishDraft(EMPTY_DRAFT)).toBe(true);
    expect(isEmptyPublishDraft(value.draft)).toBe(false);
  });
});
