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

/** Menu do tema: só carrega no primeiro toque no ícone (fora da primeira carga). */
export function ThemeMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { pref, resolved, choose } = useTheme();
  const Icon = resolved === "dark" ? Moon : Sun;
  const label = pref === "system" ? "Automático" : pref === "dark" ? "Escuro" : "Claro";
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        aria-label={`Tema do app: ${label}. Toque para mudar`}
        title={`Tema: ${label}`}
        className="flex h-11 w-10 shrink-0 items-center justify-center rounded-md text-primary-foreground hover:bg-foreground/10 min-[420px]:w-11"
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="bottom">
        {OPTIONS.map(({ value, label: optLabel, icon: Opt }) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => choose(value)}
            className="min-h-11 gap-2"
            aria-checked={pref === value}
          >
            <Opt className="h-4 w-4" aria-hidden="true" />
            <span className="flex-1">{optLabel}</span>
            {pref === value && <Check className="h-4 w-4" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
