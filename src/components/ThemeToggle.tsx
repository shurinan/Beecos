import { Check, Monitor, Moon, Sun } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme, type ThemePref } from "@/lib/theme";

const OPTIONS: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "Automático (como o aparelho)", icon: Monitor },
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Escuro", icon: Moon },
];

/** Controle discreto no rodapé: escolhe entre seguir o aparelho, claro ou escuro. */
export function ThemeToggle() {
  const { pref, resolved, choose } = useTheme();
  const Icon = resolved === "dark" ? Moon : Sun;
  const label = pref === "system" ? "Automático" : pref === "dark" ? "Escuro" : "Claro";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Tema do app: ${label}`}
        className="inline-flex items-center gap-1.5 py-1 font-medium text-foreground underline-offset-2 hover:underline"
      >
        <Icon className="h-4 w-4" aria-hidden="true" /> Tema: {label}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" side="top">
        {OPTIONS.map(({ value, label, icon: Opt }) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => choose(value)}
            className="min-h-10 gap-2"
            aria-checked={pref === value}
          >
            <Opt className="h-4 w-4" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {pref === value && <Check className="h-4 w-4" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
