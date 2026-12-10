import { Bike, HardHat, HeartPulse, Scissors, Sparkles, Truck, Wrench, Zap } from "lucide-react";
import { describe, expect, it } from "vitest";
import { AREAS, AREA_BY_KEY, areaClass, resolveArea } from "./area-colors";

describe("resolveArea", () => {
  it("mapeia cada profissão para a sua área", () => {
    expect(resolveArea("Eletricista")?.key).toBe("eletrica");
    expect(resolveArea("eletricista-residencial")?.key).toBe("eletrica");
    expect(resolveArea("Encanador")?.key).toBe("encanamento");
    expect(resolveArea("Diarista")?.key).toBe("limpeza");
    expect(resolveArea("Pedreiro")?.key).toBe("obras");
    expect(resolveArea("Pintor")?.key).toBe("obras");
    expect(resolveArea("Carreteiro")?.key).toBe("mudancas");
    expect(resolveArea("Motoboy")?.key).toBe("entregas");
    expect(resolveArea("Cuidador de idosos")?.key).toBe("saude");
    expect(resolveArea("Cabeleireira")?.key).toBe("beleza");
    expect(resolveArea("Manicure")?.key).toBe("beleza");
  });
  it("não liga para acento nem maiúscula", () => {
    expect(resolveArea("ELÉTRICA")?.key).toBe("eletrica");
    expect(resolveArea("Limpeza pós-obra")?.key).toBe("limpeza");
  });
  it("entrega e mudança são áreas diferentes", () => {
    expect(resolveArea("Entregador")?.key).toBe("entregas");
    expect(resolveArea("Mudanças")?.key).toBe("mudancas");
  });
  it("retorna null quando não conhece a profissão", () => {
    expect(resolveArea("Astronauta")).toBeNull();
    expect(resolveArea(null)).toBeNull();
    expect(resolveArea(undefined)).toBeNull();
  });
});

describe("AREAS", () => {
  it("são 8, com ícone e classe CSS próprios", () => {
    expect(AREAS).toHaveLength(8);
    expect(AREAS.map((a) => a.key)).toEqual([
      "obras",
      "eletrica",
      "encanamento",
      "limpeza",
      "mudancas",
      "saude",
      "beleza",
      "entregas",
    ]);
    expect(areaClass("obras")).toBe("area-obras");
  });
  it("cada área tem o ícone da simulação aprovada", () => {
    expect(AREA_BY_KEY.obras.Icon).toBe(HardHat);
    expect(AREA_BY_KEY.eletrica.Icon).toBe(Zap);
    expect(AREA_BY_KEY.encanamento.Icon).toBe(Wrench);
    expect(AREA_BY_KEY.limpeza.Icon).toBe(Sparkles);
    expect(AREA_BY_KEY.mudancas.Icon).toBe(Truck);
    expect(AREA_BY_KEY.saude.Icon).toBe(HeartPulse);
    expect(AREA_BY_KEY.beleza.Icon).toBe(Scissors);
    expect(AREA_BY_KEY.entregas.Icon).toBe(Bike);
  });
  it("Obras e Saúde são os casos especiais", () => {
    expect(AREA_BY_KEY.obras.stripe).toBe(true);
    expect(AREA_BY_KEY.obras.bigIcon).toBe(true);
    expect(AREA_BY_KEY.saude.band).toBe(true);
    expect(AREA_BY_KEY.saude.bigIcon).toBe(true);
    expect(AREA_BY_KEY.eletrica.stripe).toBeUndefined();
    expect(AREA_BY_KEY.beleza.band).toBeUndefined();
  });
});
