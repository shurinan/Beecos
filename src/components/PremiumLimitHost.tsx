import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckoutButton } from "@/components/CheckoutButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DELETE_DOES_NOT_REFUND_QUOTA,
  FREE_CHATS_PER_MONTH,
  FREE_JOBS_PER_MONTH,
  PREMIUM_PRICE,
  currentMonthName,
  type PlanLimitKind,
} from "@/lib/plans";
import { registerPremiumLimitHost, rememberPremiumReturn } from "@/lib/premium-limit";

const COPY: Record<PlanLimitKind, { title: string; body: (month: string) => string }> = {
  chats: {
    title: "Suas conversas grátis acabaram",
    body: (month) =>
      `Você usou suas ${FREE_CHATS_PER_MONTH} conversas grátis de ${month}. Elas voltam dia 1º. Com o Premium, conversa sem limite e aparece primeiro nas buscas — ${PREMIUM_PRICE}, cancele quando quiser.`,
  },
  jobs: {
    title: "Suas vagas grátis acabaram",
    body: (month) =>
      `Você usou suas ${FREE_JOBS_PER_MONTH} vagas grátis de ${month}. Elas voltam dia 1º. Com o Premium, publica vagas sem limite e aparece primeiro nas buscas — ${PREMIUM_PRICE}, cancele quando quiser.`,
  },
};

/**
 * Tela de venda quando o plano Grátis bate no limite de vagas ou conversas.
 * Substitui o erro seco: explica quando renova, oferece o Premium e a alternativa
 * de indicar prestadores, sem apagar o rascunho nem tirar a pessoa de onde estava.
 */
export function PremiumLimitHost() {
  const [kind, setKind] = useState<PlanLimitKind | null>(null);

  useEffect(
    () =>
      registerPremiumLimitHost((next) => {
        rememberPremiumReturn(`${window.location.pathname}${window.location.search}`);
        setKind(next);
      }),
    [],
  );

  const copy = kind ? COPY[kind] : null;
  const close = () => setKind(null);

  return (
    <Dialog open={kind !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        {copy && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-primary text-primary-foreground">
                  <Crown className="h-5 w-5" aria-hidden="true" />
                </span>
                {copy.title}
              </DialogTitle>
              <DialogDescription className="text-left text-base text-foreground">
                {copy.body(currentMonthName())}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <span onClick={close} className="block">
                <CheckoutButton kind="premium" size="lg" className="w-full">
                  Assinar Premium — {PREMIUM_PRICE}
                </CheckoutButton>
              </span>
              <Button asChild variant="outline" size="lg" className="w-full">
                <Link to="/plano" onClick={close}>
                  Ver planos
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="lg" className="w-full" onClick={close}>
                Agora não
              </Button>
            </div>

            <p className="rounded-lg border-2 border-dashed border-foreground/40 bg-muted/50 p-3 text-sm">
              <Users className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
              Não quer assinar?{" "}
              <Link
                to="/perfil"
                search={{ secao: "indique" }}
                onClick={close}
                className="font-bold underline"
              >
                Traga 5 prestadores e ganhe 1 mês de Premium
              </Link>
              .
            </p>
            <p className="text-xs text-muted-foreground">
              {DELETE_DOES_NOT_REFUND_QUOTA} Receber conversa e continuar uma conversa que já existe
              não consome a cota do plano Grátis. Anúncio de disponibilidade também não entra no
              limite de vagas.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
