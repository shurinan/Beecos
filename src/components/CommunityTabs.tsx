import { Link } from "@tanstack/react-router";
import { Megaphone, Users } from "lucide-react";

/**
 * Entrada única para os dois vizinhos: Grupos (Comunidade) e Canais,
 * com a diferença explicada em uma linha, sem a pessoa precisar adivinhar.
 */
export function CommunityTabs({ active }: { active: "grupos" | "canais" }) {
  const tab = (on: boolean) =>
    "flex min-h-11 flex-1 items-center justify-center gap-1.5 px-2 py-2 text-center font-bold leading-tight " +
    (on ? "bg-foreground text-primary dark:text-background" : "hover:bg-foreground/[0.07]");
  return (
    <div className="space-y-2">
      <nav
        aria-label="Comunidade e canais"
        className="flex overflow-hidden rounded-xl border-2 border-foreground bg-card"
      >
        <Link
          to="/comunidade"
          search={{ grupo: undefined, ordem: undefined }}
          aria-current={active === "grupos" ? "page" : undefined}
          className={tab(active === "grupos")}
        >
          <Users className="h-4 w-4" aria-hidden="true" /> Grupos
        </Link>
        <Link
          to="/canais"
          aria-current={active === "canais" ? "page" : undefined}
          className={tab(active === "canais")}
        >
          <Megaphone className="h-4 w-4" aria-hidden="true" /> Canais
        </Link>
      </nav>
      <p className="text-sm text-muted-foreground">
        {active === "grupos"
          ? "Grupos: vagas da sua profissão, com gente da mesma área. Canais são de empresas."
          : "Canais: empresas que reúnem as vagas delas num lugar só. Siga para receber avisos."}
      </p>
    </div>
  );
}
