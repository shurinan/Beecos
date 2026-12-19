import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/styles.css"), "utf8");

describe("foco visível global (item 20 / problema 32)", () => {
  it("contorno escuro além do anel amarelo, para teclado", () => {
    expect(css).toContain("--focus-ink: oklch(0.16 0.01 260)");
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline: 2px solid var\(--focus-ink\)/);
    expect(css).toMatch(/:focus-visible\s*\{[^}]*box-shadow: 0 0 0 4px var\(--primary\)/);
  });
  it("o contorno escuro vale nos dois temas (não é sobrescrito no .dark)", () => {
    const dark = css.slice(css.indexOf(".dark {"), css.indexOf("/* No escuro"));
    expect(dark).not.toContain("--focus-ink");
    // amarelo continua o mesmo nos dois temas
    expect(css.match(/--primary: oklch\(0\.86 0\.17 92\);/g)).toHaveLength(2);
  });
  it("não mexe nas cores das áreas (contraste AA dos cards intacto)", () => {
    expect(css).toContain(".area-obras {\n  --area: #ffc81f;");
    expect(css).toContain(".dark .area-educacao {");
  });
});
