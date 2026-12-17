import { describe, expect, it } from "vitest";
import { IMAGE_RULES, scaledSize } from "./image-optimize";

describe("otimização de imagens", () => {
  it("limita o lado maior sem ampliar imagem pequena", () => {
    expect(scaledSize(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
    expect(scaledSize(854, 1281, 1280)).toEqual({ width: 853, height: 1280 });
    expect(scaledSize(2000, 1000, 384)).toEqual({ width: 384, height: 192 });
  });

  it("mantém metas leves por uso", () => {
    expect(IMAGE_RULES.post.targetBytes).toBeLessThanOrEqual(180 * 1024);
    expect(IMAGE_RULES.blog.targetBytes).toBeLessThanOrEqual(180 * 1024);
    expect(IMAGE_RULES.avatar.maxSide).toBe(384);
    expect(IMAGE_RULES.avatar.targetBytes).toBeLessThanOrEqual(40 * 1024);
    expect(IMAGE_RULES.chat.targetBytes).toBeLessThanOrEqual(200 * 1024);
  });
});
