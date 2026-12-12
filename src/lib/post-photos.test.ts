import { describe, expect, it } from "vitest";
import { maxPhotos, photoError, photosLeft, sortPhotos } from "./post-photos";

describe("fotos da vaga", () => {
  it("aceita só imagem e não aceita arquivo enorme", () => {
    expect(photoError({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(photoError({ type: "application/pdf", size: 1000 })).toMatch(/JPG/);
    expect(photoError({ type: "image/png", size: 20 * 1024 * 1024 })).toMatch(/grande/);
  });
  it("grátis cabem 3 e Premium cabem 10", () => {
    expect(maxPhotos(false)).toBe(3);
    expect(maxPhotos(true)).toBe(10);
    expect(photosLeft(2, 0)).toBe(1);
    expect(photosLeft(3, 0)).toBe(0);
    expect(photosLeft(8, 1, true)).toBe(1);
    expect(photosLeft(10, 1, true)).toBe(0);
  });
  it("ordena pela posição", () => {
    expect(
      sortPhotos([
        { id: "b", path: "b", sort: 2 },
        { id: "a", path: "a", sort: 0 },
      ]).map((p) => p.id),
    ).toEqual(["a", "b"]);
    expect(sortPhotos(null)).toEqual([]);
  });
});
