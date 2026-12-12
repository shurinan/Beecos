import type { PlanLimitKind } from "@/lib/plans";

/**
 * Abrir a tela de venda do Premium quando um limite do plano Grátis é atingido.
 * Quem desenha é o <PremiumLimitHost />, montado no AppShell para quem está logado.
 * A tela que chamou não perde o que a pessoa estava fazendo: o modal só aparece por cima.
 */
let host: ((kind: PlanLimitKind) => void) | null = null;

export function registerPremiumLimitHost(fn: (kind: PlanLimitKind) => void) {
  host = fn;
  return () => {
    if (host === fn) host = null;
  };
}

/** Abre a tela do limite. Devolve false se não houver host montado (ex.: sem login). */
export function openPremiumLimit(kind: PlanLimitKind): boolean {
  if (!host) return false;
  host(kind);
  return true;
}

const RETURN_KEY = "beecos-premium-return";

/** Guarda para onde voltar depois de assinar (a vaga, o publicar, a conversa que a pessoa queria). */
export function rememberPremiumReturn(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return;
  try {
    sessionStorage.setItem(RETURN_KEY, path);
  } catch {
    // sem sessionStorage, o fluxo segue sem o atalho de volta
  }
}

export function peekPremiumReturn(): string | null {
  try {
    const path = sessionStorage.getItem(RETURN_KEY);
    return path && path.startsWith("/") && !path.startsWith("//") ? path : null;
  } catch {
    return null;
  }
}

export function clearPremiumReturn() {
  try {
    sessionStorage.removeItem(RETURN_KEY);
  } catch {
    // nada a limpar
  }
}
