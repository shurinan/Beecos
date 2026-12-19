import { EMPTY_DRAFT, type PostDraft } from "@/lib/post-form";
import type { Deadline } from "@/lib/channels";

/**
 * Rascunho de publicar guardado neste aparelho (localStorage): recarregar a
 * página ou voltar depois não apaga o que a pessoa já preencheu.
 * Fotos não persistem (são arquivos): ao restaurar, a tela avisa para escolher de novo.
 * Limpa ao publicar com sucesso.
 */

export type SavedPublishDraft = {
  draft: PostDraft;
  channelId: string;
  days: Deadline;
  daysTouched: boolean;
  /** tinha foto escolhida quando salvou (ela não volta; a tela avisa) */
  hadPhotos: boolean;
};

const KEY = "beecos-rascunho-publicar";
/** Rascunho velho demais não volta: a pessoa provavelmente já desistiu dele. */
export const PUBLISH_DRAFT_MAX_AGE_MS = 30 * 24 * 3600_000;

type Stored = {
  v: 1;
  userId: string;
  savedAt: number;
  channelId: string;
  days: number;
  daysTouched: boolean;
  hadPhotos: boolean;
  draft: Omit<PostDraft, "photos" | "place">;
};

export function publishDraftKey(userId: string): string {
  return `${KEY}:${userId}`;
}

export function serializePublishDraft(
  userId: string,
  value: SavedPublishDraft,
  now = Date.now(),
): string {
  const { photos, place: _place, ...rest } = value.draft;
  const stored: Stored = {
    v: 1,
    userId,
    savedAt: now,
    channelId: value.channelId,
    days: value.days,
    daysTouched: value.daysTouched,
    hadPhotos: photos.added.length > 0,
    draft: rest,
  };
  return JSON.stringify(stored);
}

const str = (v: unknown, max = 2000): string => (typeof v === "string" ? v.slice(0, max) : "");

export function parsePublishDraft(
  raw: string | null,
  userId: string,
  now = Date.now(),
): SavedPublishDraft | null {
  if (!raw) return null;
  let data: Partial<Stored>;
  try {
    data = JSON.parse(raw) as Partial<Stored>;
  } catch {
    return null;
  }
  if (data.v !== 1 || data.userId !== userId || typeof data.savedAt !== "number") return null;
  if (now - data.savedAt > PUBLISH_DRAFT_MAX_AGE_MS) return null;
  const d = (data.draft ?? {}) as Partial<PostDraft>;
  const pick = (d.pick ?? {}) as Partial<PostDraft["pick"]>;
  const look = (d.look ?? {}) as Partial<PostDraft["look"]>;
  const draft: PostDraft = {
    ...EMPTY_DRAFT,
    kind: d.kind === "available" ? "available" : "job",
    title: str(d.title, 200),
    description: str(d.description, 2000),
    city: str(d.city, 200),
    price: str(d.price, 100),
    vacancies:
      typeof d.vacancies === "number" && Number.isFinite(d.vacancies)
        ? Math.min(20, Math.max(1, Math.floor(d.vacancies)))
        : 1,
    cep: str(d.cep, 20),
    place: null, // o CEP é reconsultado ao publicar
    pick: {
      professionId: typeof pick.professionId === "string" ? pick.professionId : null,
      other: pick.other === true,
      serviceIds: Array.isArray(pick.serviceIds)
        ? pick.serviceIds.filter((x): x is string => typeof x === "string").slice(0, 10)
        : [],
    },
    look: {
      coverColor: typeof look.coverColor === "string" ? look.coverColor : null,
      icon: typeof look.icon === "string" ? look.icon : null,
      urgent: look.urgent === true,
      negotiable: look.negotiable === true,
      highlight: look.highlight === true,
    },
    photos: { kept: [], added: [], removed: [] },
  };
  return {
    draft,
    channelId: str(data.channelId, 100),
    days: ([1, 3, 7, 30] as number[]).includes(data.days ?? 0) ? (data.days as Deadline) : 30,
    daysTouched: data.daysTouched === true,
    hadPhotos: data.hadPhotos === true,
  };
}

/** Rascunho sem nada digitado não precisa voltar nem ser guardado. */
export function isEmptyPublishDraft(d: PostDraft): boolean {
  return (
    !d.title.trim() &&
    !d.description.trim() &&
    !d.price.trim() &&
    !d.pick.professionId &&
    !d.pick.other &&
    d.photos.added.length === 0
  );
}

export function loadPublishDraft(userId: string): SavedPublishDraft | null {
  try {
    return parsePublishDraft(localStorage.getItem(publishDraftKey(userId)), userId);
  } catch {
    return null;
  }
}

export function savePublishDraft(userId: string, value: SavedPublishDraft) {
  try {
    if (isEmptyPublishDraft(value.draft)) {
      localStorage.removeItem(publishDraftKey(userId));
      return;
    }
    localStorage.setItem(publishDraftKey(userId), serializePublishDraft(userId, value));
  } catch {
    /* sem armazenamento: vale o rascunho na memória da aba */
  }
}

export function clearPublishDraft(userId: string) {
  try {
    localStorage.removeItem(publishDraftKey(userId));
  } catch {
    /* idem */
  }
}
