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
  | "obras"
  | "eletrica"
  | "encanamento"
  | "limpeza"
  | "mudancas"
  | "saude"
  | "beleza"
  | "entregas"
  | "projetos"
  | "administracao"
  | "educacao"
  | "outros";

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
  { key: "projetos", label: "Projetos", Icon: DraftingCompass },
  { key: "administracao", label: "Administração", Icon: Briefcase },
  { key: "educacao", label: "Educação", Icon: GraduationCap },
  { key: "outros", label: "Outros", Icon: Shapes },
];

export const AREA_BY_KEY: Record<AreaKey, Area> = Object.fromEntries(
  AREAS.map((a) => [a.key, a]),
) as Record<AreaKey, Area>;

/** Classe CSS que carrega os tokens da área (claro e escuro) em styles.css. */
export const areaClass = (key: AreaKey) => `area-${key}`;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Profissão → área, pelos mesmos padrões do post-look.
 *  Profissão fora do catálogo cai na área mais próxima pelo ramo (ex.: veterinário
 *  é Saúde, desenhista CAD é Projetos); sem ramo próximo, cai em Outros — nenhuma
 *  vaga fica sem cor. Regras de tecnologia e assistência técnica caem na Elétrica
 *  (reparo eletrônico); eventos/alimentação e automotivo (mecânico, borracheiro)
 *  não têm área própria e caem em Outros. */
const AREA_RULES: [RegExp, AreaKey][] = [
  [/eletric|eletron|informatica|computador|celular|eletrodomestico|camera|alarme|dj/, "eletrica"],
  [/encanad|hidraul|bombeir|cano/, "encanamento"],
  [/limpez|limp|faxin|diarista|lavand|lavador|jardin|zelador|piscin/, "limpeza"],
  [/desenhista|projetista|arquitet|engenheir|\bcad\b|topograf|maquete|desenho/, "projetos"],
  [
    /\bobra|pedrei|pintor|reform|construc|gesso|azulej|telhad|marceneir|carpint|serralh|solda|ferreiro|vidrac|impermeabil|infiltra|ar-condicionado|climatiz|refriger|piso|revestimento|assoalho|taco/,
    "obras",
  ],
  [/mudanc|frete|carret|transport|motorist|montador|montagem/, "mudancas"],
  [/entrega|motoboy|ciclist|courier/, "entregas"],
  [
    /professor|professora|aula particular|aulas particulares|reforco escolar|reforço escolar|tutoria|educacao|educação/,
    "educacao",
  ],
  [
    /saude|enferm|optom|cuidador|fisio|medic|dentis|psicol|nutri|massag|massot|personal|educador|baba|veterin|pet/,
    "saude",
  ],
  [/beleza|cabel|barbeir|manicur|maquia|estetic|depila|sobrancelh|cilios/, "beleza"],
  [
    /administr|contabil|contador|imposto|declaracao|fiscal|financeiro|secretari|recursos-humanos|\brh\b|folha|tesouraria/,
    "administracao",
  ],
];

export function resolveArea(key: string | null | undefined): Area {
  const n = norm(key ?? "");
  for (const [re, areaKey] of AREA_RULES) {
    if (re.test(n)) return AREA_BY_KEY[areaKey]!;
  }
  return AREA_BY_KEY.outros;
}
