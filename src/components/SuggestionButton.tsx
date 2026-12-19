import { lazy, Suspense, useEffect, useState } from "react";
import { useTourActive } from "@/lib/tour";
import { useRouterState } from "@tanstack/react-router";
import { Lightbulb, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { shouldShowNudge, markNudgeShown } from "@/lib/suggestions";

const SuggestionDialog = lazy(() =>
  import("@/components/SuggestionDialog").then((m) => ({ default: m.SuggestionDialog })),
);

/**
 * Botão "Ideia?" no topo: abre a caixa de sugestões. As ideias chegam só à equipe.
 * De vez em quando aparece um balão convidando a sugerir (1ª visita e depois a cada 2 semanas).
 */
export function SuggestionButton() {
  const { userId } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpenState] = useState(false);
  const [dialogMounted, setDialogMounted] = useState(false);
  const setOpen = (v: boolean) => {
    if (v) setDialogMounted(true);
    setOpenState(v);
  };
  const [nudge, setNudge] = useState(false);
  const tourOn = useTourActive();

  // o balão nunca aparece no meio de uma conversa nem na hora de pagar
  const quiet = path.startsWith("/conversas/") || path === "/checkout" || path === "/pagamento";
  useEffect(() => {
    if (quiet || !shouldShowNudge()) return;
    const show = setTimeout(() => {
      setNudge(true);
      markNudgeShown();
    }, 8000);
    return () => clearTimeout(show);
  }, [quiet]);
  useEffect(() => {
    if (!nudge) return;
    const hide = setTimeout(() => setNudge(false), 12000);
    return () => clearTimeout(hide);
  }, [nudge]);

  function openBox() {
    setNudge(false);
    setOpen(true);
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Dar uma ideia para o Beecos"
        data-tour="ideia"
        onClick={openBox}
        title="Ideia? Manda uma sugestão"
        className="flex min-h-11 min-w-10 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md px-1.5 py-1.5 text-xs font-bold text-primary-foreground hover:bg-foreground/10 min-[420px]:min-w-11 sm:px-2 sm:text-sm"
      >
        <Lightbulb className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="hidden min-[480px]:inline">Ideia?</span>
      </button>

      {nudge && !open && !tourOn && (
        <div
          role="status"
          className="absolute right-0 top-[calc(100%+12px)] z-30 w-60 rounded-xl border-2 border-[#12151B] bg-[#12151B] p-3 text-sm text-white shadow-lg dark:border-white/20"
        >
          <span
            aria-hidden="true"
            className="absolute -top-2 right-6 h-3 w-3 rotate-45 bg-[#12151B]"
          />
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => setNudge(false)}
            className="float-right -mr-2 -mt-2 ml-1 flex h-11 w-11 items-center justify-center opacity-70"
          >
            <X className="h-4 w-4" />
          </button>
          <button type="button" onClick={openBox} className="text-left">
            <b className="text-[#F2CE4B]">Tem uma ideia?</b> Conta pra gente o que deixaria o Beecos
            melhor. A equipe lê tudo.
          </button>
        </div>
      )}

      {dialogMounted && (
        <Suspense fallback={null}>
          <SuggestionDialog userId={userId} open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </div>
  );
}
