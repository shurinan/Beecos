import { supabase } from "@/integrations/supabase/client";

/**
 * Origem do cadastro. Na chegada ao site, guardamos o UTM neste aparelho; ao criar a conta
 * (ou entrar com o Google), registramos a origem e a intenção de entrada no perfil.
 * A origem é first-touch: o primeiro UTM válido guardado vale, e não é sobrescrito.
 * O papel é só a intenção de entrada (contratar ou trabalhar) — o mesmo perfil pode fazer os
 * dois lados, então ele nunca trava nem esconde nenhuma função.
 */
const KEY = "beecos:atribuicao";
const MAX_AGE_MS = 30 * 86400_000;

export type SignupRole = "cliente" | "prestador";

export type Attribution = {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
};

export type SignupAttribution = Attribution & {
  role?: SignupRole | null;
};

function cleanValue(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  if (t.length === 0 || t.length > 100) return undefined;
  for (const ch of t) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) return undefined; // sem caracteres de controle
  }
  return t;
}

function cleanAttribution(v: {
  source?: unknown;
  medium?: unknown;
  campaign?: unknown;
  content?: unknown;
}): Attribution | null {
  const out: Attribution = {};
  const source = cleanValue(v.source);
  if (source) out.source = source;
  const medium = cleanValue(v.medium);
  if (medium) out.medium = medium;
  const campaign = cleanValue(v.campaign);
  if (campaign) out.campaign = campaign;
  const content = cleanValue(v.content);
  if (content) out.content = content;
  return out.source || out.medium || out.campaign || out.content ? out : null;
}

/** Guarda o UTM da chegada, sem sobrescrever uma origem válida já guardada. */
export function saveAttributionFromSearch(search: string, now = Date.now()) {
  const params = new URLSearchParams(search);
  const next = cleanAttribution({
    source: params.get("utm_source"),
    medium: params.get("utm_medium"),
    campaign: params.get("utm_campaign"),
    content: params.get("utm_content"),
  });
  if (!next) return;
  if (peekAttribution(now)) return; // first-touch: a primeira origem vale
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...next, at: now }));
  } catch {
    /* sem armazenamento: a origem vai pelos dados do cadastro */
  }
}

/** A origem guardada neste aparelho (sem apagar). */
export function peekAttribution(now = Date.now()): Attribution | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { at, ...rest } = JSON.parse(raw) as { at?: unknown } & Record<string, unknown>;
    if (typeof at !== "number" || now - at > MAX_AGE_MS) return null;
    return cleanAttribution(rest);
  } catch {
    return null;
  }
}

export function clearAttribution() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nada a fazer */
  }
}

/** Já tentamos registrar a origem desta conta neste aparelho? (evita repetir a cada visita) */
export function attributionHandled(userId: string): boolean {
  try {
    return localStorage.getItem(`${KEY}:feito:${userId}`) === "1";
  } catch {
    return false;
  }
}

export function markAttributionHandled(userId: string) {
  try {
    localStorage.setItem(`${KEY}:feito:${userId}`, "1");
  } catch {
    /* nada a fazer */
  }
}

/** Conta nova (até 3 dias): só vale registrar a origem de quem acabou de criar a conta. */
export function isNewAccount(createdAt: string | undefined, now = Date.now()): boolean {
  if (!createdAt) return false;
  const t = Date.parse(createdAt);
  return Number.isFinite(t) && now - t >= 0 && now - t < 3 * 86400_000;
}

/** Intenção de entrada a partir do destino lembrado (ex.: /publicar?tipo=contratar). */
export function roleFromDestination(dest: string | null | undefined): SignupRole | null {
  if (!dest) return null;
  const q = dest.split("?")[1];
  if (!q) return null;
  const tipo = new URLSearchParams(q).get("tipo");
  if (tipo === "contratar") return "cliente";
  if (tipo === "trabalhar") return "prestador";
  return null;
}

/** Intenção de entrada a partir do utm_content (ex.: links da bio: contratar/prestador). */
export function roleFromUtmContent(content: string | null | undefined): SignupRole | null {
  if (content === "contratar") return "cliente";
  if (content === "prestador") return "prestador";
  return null;
}

/** Resolve o papel: ?papel= explícito, depois o destino lembrado, depois o utm_content. */
export function resolveSignupRole(v: {
  papel?: string | null | undefined;
  destination?: string | null | undefined;
  content?: string | null | undefined;
}): SignupRole | null {
  if (v.papel === "cliente" || v.papel === "prestador") return v.papel;
  return roleFromDestination(v.destination) ?? roleFromUtmContent(v.content);
}

/**
 * Grava a origem e o papel do cadastro, uma vez: só preenche o que ainda está vazio
 * (first-write-wins). O próprio dono pode atualizar o próprio perfil (RLS), então não
 * precisa de função no banco.
 */
export async function claimAttribution(userId: string, values: SignupAttribution): Promise<void> {
  const { data, error } = await supabase
    .from("profiles")
    .select("signup_source, signup_medium, signup_campaign, signup_content, signup_role")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  const current = (data ?? {}) as Record<string, string | null>;
  const patch: {
    signup_source?: string;
    signup_medium?: string;
    signup_campaign?: string;
    signup_content?: string;
    signup_role?: string;
  } = {};
  const map: [keyof SignupAttribution, keyof typeof patch][] = [
    ["source", "signup_source"],
    ["medium", "signup_medium"],
    ["campaign", "signup_campaign"],
    ["content", "signup_content"],
    ["role", "signup_role"],
  ];
  for (const [from, to] of map) {
    const v = values[from];
    if (typeof v === "string" && v !== "" && (current[to] ?? null) === null) patch[to] = v;
  }
  if (Object.keys(patch).length === 0) return;
  const { error: updateError } = await supabase.from("profiles").update(patch).eq("id", userId);
  if (updateError) throw updateError;
}
