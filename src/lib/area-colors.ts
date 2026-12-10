import { Bike, HardHat, HeartPulse, Scissors, Sparkles, Truck, Wrench, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Cor por área da vaga: a cor da capa do card é a identidade da área.
 *
 * A paleta (claro e escuro) é a da simulação aprovada pelo Júnior
 * (simulacao-vaga-cor), com contraste AA 4,5:1 validado para o nome da
 * área, o subtítulo e o selo em cada uma das 8 cores, nos dois temas.
 * Os valores de cor vivem no CSS (classes .area-* em styles.css); aqui
 * ficam só a identidade da área e o mapa profissão → área.
 *
 * Codificação tripla: cor + ícone + nome escrito — nunca só cor.
 */

export type AreaKey =
  "obras" | "eletrica" | "encanamento" | "limpeza" | "mudancas" | "saude" | "beleza" | "entregas";

export type Area = {
  key: AreaKey;
  label: string;
  Icon: LucideIcon;
  /** Capa com faixa listrada (Obras: não confunde o amarelo com o logo). */
  stripe?: boolean;
  /** Faixa vermelha na base da capa (Saúde). */
  band?: boolean;
  /** Ícone maior na capa (Obras e Saúde). */
  bigIcon?: boolean;
};

export const AREAS: Area[] = [
  { key: "obras", label: "Obras e reformas", Icon: HardHat, stripe: true, bigIcon: true },
  { key: "eletrica", label: "Elétrica", Icon: Zap },
  { key: "encanamento", label: "Encanamento", Icon: Wrench },
  { key: "limpeza", label: "Limpeza", Icon: Sparkles },
  { key: "mudancas", label: "Mudanças e fretes", Icon: Truck },
  { key: "saude", label: "Saúde", Icon: HeartPulse, band: true, bigIcon: true },
  { key: "beleza", label: "Beleza", Icon: Scissors },
  { key: "entregas", label: "Entregas", Icon: Bike },
];

export const AREA_BY_KEY: Record<AreaKey, Area> = Object.fromEntries(
  AREAS.map((a) => [a.key, a]),
) as Record<AreaKey, Area>;

/** Classe CSS que carrega os tokens da área (claro e escuro) em styles.css. */
export const areaClass = (key: AreaKey) => `area-${key}`;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Profissão → área, pelos mesmos padrões do post-look; sem correspondência, null.
 *  Profissão fora do catálogo cai na área mais próxima pelo ramo (ex.: veterinário
 *  é Saúde, desenhista CAD é Obras); sem ramo próximo, null (mantém o pastel).
 *  Regras de tecnologia e assistência técnica caem na Elétrica (reparo eletrônico);
 *  eventos/alimentação e automotivo (mecânico, borracheiro) não têm área próxima. */
const AREA_RULES: [RegExp, AreaKey][] = [
  [/eletric|eletron|informatica|computador|celular|eletrodomestico|camera|alarme|dj/, "eletrica"],
  [/encanad|hidraul|bombeir|cano/, "encanamento"],
  [/limpez|limp|faxin|diarista|lavand|lavador|jardin|zelador|piscin/, "limpeza"],
  [
    /\bobra|pedrei|pintor|reform|construc|gesso|azulej|telhad|marceneir|carpint|serralh|solda|ferreiro|vidrac|impermeabil|infiltra|ar-condicionado|climatiz|refriger|piso|revestimento|assoalho|taco|desenhista|projetista/,
    "obras",
  ],
  [/mudanc|frete|carret|transport|motorist|montador|montagem/, "mudancas"],
  [/entrega|motoboy|ciclist|courier/, "entregas"],
  [
    /saude|enferm|optom|cuidador|fisio|medic|dentis|psicol|nutri|massag|massot|personal|educador|baba|veterin|pet/,
    "saude",
  ],
  [/beleza|cabel|barbeir|manicur|maquia|estetic|depila|sobrancelh|cilios/, "beleza"],
];

export function resolveArea(key: string | null | undefined): Area | null {
  const n = norm(key ?? "");
  for (const [re, areaKey] of AREA_RULES) {
    if (re.test(n)) return AREA_BY_KEY[areaKey]!;
  }
  return null;
}
