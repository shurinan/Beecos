import type { KeyboardEvent, MouseEvent } from "react";

/**
 * Clique/toque no card inteiro, sem roubar o clique de links e botões internos
 * (perfil, selo, foto, "Ver"/"Editar", interesse etc.). Também não abre quando a
 * pessoa só selecionou um trecho de texto.
 */
export function clickableCardHandlers(activate: () => void) {
  return {
    onClick: (event: MouseEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      const interactive = target.closest(
        "a, button, input, select, textarea, [role='button'], [role='link'], [contenteditable='true']",
      );
      if (interactive && interactive !== event.currentTarget) return;
      if (window.getSelection()?.toString().trim()) return;
      activate();
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate();
    },
  };
}
