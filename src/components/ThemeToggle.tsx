import { lazy, Suspense, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";

// O menu (Radix) só baixa no primeiro toque: o ícone no topo é leve.
const ThemeMenu = lazy(() =>
  import("@/components/ThemeMenu").then((m) => ({ default: m.ThemeMenu })),
);

/** Ícone de tema no topo, ao lado do sininho: escolhe entre seguir o aparelho, claro ou escuro. */
export function ThemeToggle() {
  const { pref, resolved } = useTheme();
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(false);
  const Icon = resolved === "dark" ? Moon : Sun;
  const label = pref === "system" ? "Automático" : pref === "dark" ? "Escuro" : "Claro";

  if (menu) {
    return (
      <Suspense
        fallback={
          <span
            className="shrink-0 rounded-md p-1 text-primary-foreground sm:p-2"
            aria-hidden="true"
          >
            <Icon className="h-6 w-6" />
          </span>
        }
      >
        <ThemeMenu open={open} onOpenChange={setOpen} />
      </Suspense>
    );
  }

  return (
    <button
      type="button"
      aria-label={`Tema do app: ${label}. Toque para mudar`}
      title={`Tema: ${label}`}
      className="shrink-0 rounded-md p-1 text-primary-foreground hover:bg-foreground/10 sm:p-2"
      onClick={() => {
        setMenu(true);
        setOpen(true);
      }}
    >
      <Icon className="h-6 w-6" aria-hidden="true" />
    </button>
  );
}
