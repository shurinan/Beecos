import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckoutButton } from "@/components/CheckoutButton";
import { useAuth } from "@/lib/auth";
import { PREMIUM_MONTHLY } from "@/lib/plans";
import {
  claimInstagramFreeMonth,
  freeMonthPopup,
  getInstagramFreeMonth,
  markFreeMonthPopup,
  type FreeMonthPopup,
  type FreeMonthState,
} from "@/lib/instagram-free-month";

const WELCOME_KEY = "beecos:mes-gratis-boas-vindas:";

function welcomeSeen(userId: string): boolean {
  try {
    return localStorage.getItem(WELCOME_KEY + userId) === "1";
  } catch {
    return true;
  }
}

function markWelcomeSeen(userId: string) {
  try {
    localStorage.setItem(WELCOME_KEY + userId, "1");
  } catch {
    /* sem armazenamento: a confirmação fica no perfil e no aviso */
  }
}

/**
 * Mês grátis pelo Instagram: confirma a ativação e, no fim, convida a renovar
 * sem insistir (popup 3 dias antes, popup no dia do fim, depois silêncio).
 */
export function InstagramFreeMonthHost({ userId }: { userId: string }) {
  const { session } = useAuth();
  const [state, setState] = useState<FreeMonthState | null>(null);
  const [popup, setPopup] = useState<FreeMonthPopup>(null);
  const createdAt = session?.user.created_at;

  useEffect(() => {
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      let found = await getInstagramFreeMonth();
      // Conta nova: a origem pode ter acabado de ser registrada (Google).
      const isNew = !!createdAt && Date.now() - Date.parse(createdAt) < 8 * 86400_000;
      if (!found && isNew) {
        await claimInstagramFreeMonth();
        found = await getInstagramFreeMonth();
      }
      if (!alive) return;
      setState(found);
      setPopup(freeMonthPopup(found, welcomeSeen(userId)));
      if (!found && isNew) retry = setTimeout(() => void load(), 4000);
    }
    void load();
    return () => {
      alive = false;
      if (retry) clearTimeout(retry);
    };
  }, [userId, createdAt]);

  function close() {
    if (popup === "welcome") markWelcomeSeen(userId);
    if (popup === "ending" || popup === "ended") void markFreeMonthPopup(popup);
    setPopup(null);
  }

  if (!popup || !state) return null;

  const until = new Date(state.activeUntil).toLocaleDateString("pt-BR");

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent>
        {popup === "welcome" && (
          <>
            <DialogHeader>
              <DialogTitle>Seu mês de Premium grátis está ativo</DialogTitle>
              <DialogDescription>
                1 mês de Premium grátis, sem cadastrar cartão. Vagas e conversas sem limite,
                primeiro nas buscas e 10 fotos por anúncio, até {until}. Quando acabar, sua conta
                volta para o plano Grátis sozinha, sem cobrança.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={close}>Começar a usar</Button>
            </DialogFooter>
          </>
        )}
        {popup === "ending" && (
          <>
            <DialogHeader>
              <DialogTitle>Seu mês grátis acaba em 3 dias</DialogTitle>
              <DialogDescription>
                Você usou o Premium sem cadastrar cartão, como prometido. Quer continuar com vagas e
                conversas sem limite e primeiro nas buscas?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                Agora não
              </Button>
              <span onClick={close}>
                <CheckoutButton kind="premium">
                  Continuar Premium por {PREMIUM_MONTHLY}/mês
                </CheckoutButton>
              </span>
            </DialogFooter>
          </>
        )}
        {popup === "ended" && (
          <>
            <DialogHeader>
              <DialogTitle>Seu mês grátis acabou hoje</DialogTitle>
              <DialogDescription>
                Sua conta voltou para o plano Grátis, sem cobrança e sem apagar nada. Quer voltar
                para o Premium?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                Continuar no Grátis
              </Button>
              <span onClick={close}>
                <CheckoutButton kind="premium">Assinar Premium</CheckoutButton>
              </span>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
