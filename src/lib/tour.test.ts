import { describe, expect, it } from "vitest";
import {
  DESKTOP_STEPS,
  MOBILE_STEPS,
  finalTourStep,
  placeTip,
  shouldAutoStart,
  tourSteps,
} from "./tour";

describe("tutorial", () => {
  it("abre sozinho só para conta nova que ainda não viu", () => {
    expect(shouldAutoStart({ id: "a", created_at: "2026-11-08T10:00:00Z" })).toBe(true);
    expect(shouldAutoStart({ id: "b", created_at: "2026-10-01T10:00:00Z" })).toBe(false);
    expect(
      shouldAutoStart({
        id: "c",
        created_at: "2026-11-08T10:00:00Z",
        user_metadata: { tour_visto: true },
      }),
    ).toBe(false);
    expect(shouldAutoStart(null)).toBe(false);
  });

  it("roteiros apontam só para itens do menu atual e terminam no Pronto", () => {
    expect(MOBILE_STEPS).toHaveLength(8);
    expect(DESKTOP_STEPS).toHaveLength(8);
    const targets = [...MOBILE_STEPS, ...DESKTOP_STEPS].map((s) => s.target);
    // "Comunidade" e "Minhas vagas" saíram do menu: o tour não pode destacá-los
    expect(targets).not.toContain("m-comunidade");
    expect(targets).not.toContain("m-minhas");
    expect(targets).not.toContain("d-comunidade");
    expect(targets).not.toContain("d-minhas");
    expect(MOBILE_STEPS.map((s) => s.title)).toContain("Profissionais");
    expect(MOBILE_STEPS[0]?.target).toBe("m-inicio");
    expect(MOBILE_STEPS.at(-1)?.target).toBeUndefined();
    expect(DESKTOP_STEPS.at(-1)?.target).toBeUndefined();
  });

  it("passo final conforme a intenção de entrada", () => {
    expect(finalTourStep("cliente").cta).toBe("Ver profissionais");
    expect(finalTourStep("cliente").ctaAction).toBe("profissionais");
    expect(finalTourStep("prestador").cta).toBe("Cadastrar minha habilidade");
    expect(finalTourStep("prestador").ctaAction).toBe("habilidade");
    expect(tourSteps(false, "cliente").at(-1)?.cta).toBe("Ver profissionais");
    expect(tourSteps(true, "prestador").at(-1)?.cta).toBe("Cadastrar minha habilidade");
  });

  it("balão embaixo de botão no topo e em cima de botão embaixo, sem sair da tela", () => {
    const view = { width: 360, height: 740 };
    const top = placeTip({ top: 8, bottom: 44, left: 310, width: 36 }, view, 336);
    expect(top.top).toBe(60);
    expect(top.left).toBe(12);
    const bottom = placeTip({ top: 680, bottom: 730, left: 10, width: 60 }, view, 336);
    expect(bottom.bottom).toBe(740 - 680 + 16);
    expect(bottom.top).toBeUndefined();
  });
});
