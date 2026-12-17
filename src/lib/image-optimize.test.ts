import { describe, expect, it } from "vitest";
import { IMAGE_RULES, scaledSize } from "./image-optimize";

describe("otimização de imagens", () => {
  it("limita o lado maior sem ampliar imagem pequena", () => {
    expect(scaledSize(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(scaledSize(854, 1281, 1600)).toEqual({ width: 854, height: 1281 });
    expect(scaledSize(2000, 1000, 512)).toEqual({ width: 512, height: 256 });
  });

  it("mantém metas leves por uso", () => {
    expect(IMAGE_RULES.post.targetBytes).toBeLessThanOrEqual(350 * 1024);
    expect(IMAGE_RULES.avatar.maxSide).toBe(512);
    expect(IMAGE_RULES.chat.targetBytes).toBeLessThanOrEqual(400 * 1024);
  });
});
