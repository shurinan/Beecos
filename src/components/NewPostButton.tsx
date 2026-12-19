import { lazy, Suspense, useState } from "react";
import { Plus } from "lucide-react";

// a janela de escolha só carrega quando alguém toca em publicar
const LazyNewPostChooser = lazy(() =>
  import("@/components/NewPostChooser").then((m) => ({ default: m.NewPostChooser })),
);

export function NewPostChooser({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [mounted, setMounted] = useState(false);
  if (open && !mounted) setMounted(true);
  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <LazyNewPostChooser open={open} onOpenChange={onOpenChange} />
    </Suspense>
  );
}

/** O "+" redondo e amarelo, preso acima do menu de baixo (celular). */
export function NewPostFab({ hidden }: { hidden: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Publicar: contratar ou oferecer serviço"
        data-ajuda="Publicar"
        data-tour="publicar-fab"
        onClick={() => setOpen(true)}
        className={`fixed bottom-[5.75rem] right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full border-2 border-foreground bg-primary text-primary-foreground shadow-block transition-transform duration-200 active:scale-95 lg:hidden ${hidden ? "translate-y-[10rem]" : ""}`}
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <Plus className="h-8 w-8" strokeWidth={2.75} aria-hidden="true" />
      </button>
      <NewPostChooser open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Botão "+ Publicar" do menu de cima (computador). */
export function NewPostHeaderButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-tour="d-publicar"
        className="ml-2 hidden min-h-11 items-center gap-1 rounded-lg border-2 border-foreground bg-card px-3 py-1 text-sm font-bold text-foreground shadow-block lg:flex"
      >
        <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> Publicar
      </button>
      <NewPostChooser open={open} onOpenChange={setOpen} />
    </>
  );
}
