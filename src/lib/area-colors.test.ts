import {
  Bike,
  Briefcase,
  DraftingCompass,
  GraduationCap,
  HardHat,
  HeartPulse,
  Scissors,
  Shapes,
  Sparkles,
  Truck,
  Wrench,
  Zap,
} from "lucide-react";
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
    expect(resolveArea("Professor particular")?.key).toBe("educacao");
    expect(resolveArea("professor-particular")?.key).toBe("educacao");
  });
  it("joga a profissão fora do catálogo na área mais próxima pelo ramo", () => {
    expect(resolveArea("Veterinário")?.key).toBe("saude");
    expect(resolveArea("Serralheiro")?.key).toBe("obras");
    expect(resolveArea("Vidraceiro")?.key).toBe("obras");
    expect(resolveArea("Impermeabilizador")?.key).toBe("obras");
    expect(resolveArea("Instalador de ar-condicionado")?.key).toBe("obras");
    expect(resolveArea("Instalador de piso")?.key).toBe("obras");
    expect(resolveArea("Limpador de estofados")?.key).toBe("limpeza");
    expect(resolveArea("Zelador")?.key).toBe("limpeza");
    expect(resolveArea("Piscineiro")?.key).toBe("limpeza");
    expect(resolveArea("Lavador de carros")?.key).toBe("limpeza");
    expect(resolveArea("Designer de sobrancelhas")?.key).toBe("beleza");
    expect(resolveArea("Massoterapeuta")?.key).toBe("saude");
    expect(resolveArea("Personal trainer")?.key).toBe("saude");
    expect(resolveArea("Educador físico")?.key).toBe("saude");
    expect(resolveArea("Aulas particulares de matemática")?.key).toBe("educacao");
    expect(resolveArea("Reforço escolar")?.key).toBe("educacao");
    expect(resolveArea("Babá")?.key).toBe("saude");
    expect(resolveArea("Passeador de pets")?.key).toBe("saude");
    expect(resolveArea("Montador de móveis")?.key).toBe("mudancas");
    expect(resolveArea("Técnico de informática")?.key).toBe("eletrica");
    expect(resolveArea("Técnico de celular")?.key).toBe("eletrica");
    expect(resolveArea("Instalador de câmeras e alarmes")?.key).toBe("eletrica");
  });
  it("usa o título quando não há profissão vinculada", () => {
    expect(resolveArea("Médico Veterinário")?.key).toBe("saude");
    expect(resolveArea("Desenhista CAD")?.key).toBe("projetos");
    expect(resolveArea("DECLARAÇÃO IMPOSTO DE RENDA")?.key).toBe("administracao");
  });
  it("mapeia Projetos e Administração", () => {
    expect(resolveArea("Arquiteto")?.key).toBe("projetos");
    expect(resolveArea("Engenheiro civil")?.key).toBe("projetos");
    expect(resolveArea("Projetista")?.key).toBe("projetos");
    expect(resolveArea("Contador")?.key).toBe("administracao");
    expect(resolveArea("Auxiliar administrativo")?.key).toBe("administracao");
    expect(resolveArea("Analista de RH")?.key).toBe("administracao");
    expect(resolveArea("Declaração de imposto de renda")?.key).toBe("administracao");
  });
  it("cai em Outros quando não há área próxima", () => {
    expect(resolveArea("Garçom")?.key).toBe("outros");
    expect(resolveArea("Cozinheiro")?.key).toBe("outros");
    expect(resolveArea("Mecânico")?.key).toBe("outros");
    expect(resolveArea("Borracheiro")?.key).toBe("outros");
    expect(resolveArea("Fotógrafo")?.key).toBe("outros");
    expect(resolveArea("Astronauta")?.key).toBe("outros");
    expect(resolveArea(null)?.key).toBe("outros");
    expect(resolveArea(undefined)?.key).toBe("outros");
  });
  it("não liga para acento nem maiúscula", () => {
    expect(resolveArea("ELÉTRICA")?.key).toBe("eletrica");
    expect(resolveArea("Limpeza pós-obra")?.key).toBe("limpeza");
  });
  it("entrega e mudança são áreas diferentes", () => {
    expect(resolveArea("Entregador")?.key).toBe("entregas");
    expect(resolveArea("Mudanças")?.key).toBe("mudancas");
  });
  it("nunca retorna null: sem área conhecida, cai em Outros", () => {
    expect(resolveArea("Astronauta")?.key).toBe("outros");
    expect(resolveArea(null)?.key).toBe("outros");
    expect(resolveArea(undefined)?.key).toBe("outros");
  });
});

describe("AREAS", () => {
  it("são 12, com ícone e classe CSS próprios", () => {
    expect(AREAS).toHaveLength(12);
    expect(AREAS.map((a) => a.key)).toEqual([
      "obras",
      "eletrica",
      "encanamento",
      "limpeza",
      "mudancas",
      "saude",
      "beleza",
      "entregas",
      "projetos",
      "administracao",
      "educacao",
      "outros",
    ]);
    expect(areaClass("obras")).toBe("area-obras");
    expect(areaClass("projetos")).toBe("area-projetos");
    expect(areaClass("administracao")).toBe("area-administracao");
    expect(areaClass("educacao")).toBe("area-educacao");
    expect(areaClass("outros")).toBe("area-outros");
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
    expect(AREA_BY_KEY.projetos.Icon).toBe(DraftingCompass);
    expect(AREA_BY_KEY.administracao.Icon).toBe(Briefcase);
    expect(AREA_BY_KEY.educacao.Icon).toBe(GraduationCap);
    expect(AREA_BY_KEY.outros.Icon).toBe(Shapes);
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
