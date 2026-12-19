/** Convite de avisos dispensado neste aparelho: não insistir. */
const KEY = "beecos-convite-avisos-dispensado";

export function pushInviteDismissed(userId: string): boolean {
  try {
    return localStorage.getItem(`${KEY}:${userId}`) === "1";
  } catch {
    return false;
  }
}

export function dismissPushInvite(userId: string) {
  try {
    localStorage.setItem(`${KEY}:${userId}`, "1");
  } catch {
    /* sem armazenamento: o convite pode voltar, sem travar nada */
  }
}
