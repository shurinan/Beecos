import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Destaque opcional do WhatsApp do prestador.
 * Cópia honesta: hoje o Beecos avisa por e-mail e notificação do app, não por
 * WhatsApp — então o texto promete resposta mais rápida, não aviso no WhatsApp.
 * O número nunca aparece no perfil público nem no anúncio.
 */
export function WhatsappHighlight({ onAdd }: { onAdd: () => void }) {
  return (
    <section
      aria-label="Deixe seu WhatsApp"
      className="space-y-3 rounded-xl border-2 border-foreground bg-primary p-5 text-primary-foreground shadow-[4px_4px_0_var(--foreground)]"
    >
      <h2 className="flex items-center gap-2 text-xl font-extrabold leading-tight">
        <MessageCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
        Deixe seu WhatsApp e responda mais rápido
      </h2>
      <p className="text-sm font-medium leading-relaxed">
        Quando um cliente te chamar, quem responde rápido costuma fechar o serviço. Deixe seu
        WhatsApp para facilitar o contato depois da primeira conversa no chat.
      </p>
      <p className="text-sm leading-relaxed opacity-80">
        Opcional e privado: o número não aparece no seu perfil público nem no seu anúncio. Hoje os
        avisos do Beecos chegam por e-mail e pela notificação do app.
      </p>
      <Button
        type="button"
        size="lg"
        className="w-full border-2 border-foreground bg-background text-foreground hover:bg-background/90 sm:w-auto"
        onClick={onAdd}
      >
        <MessageCircle /> Adicionar meu WhatsApp
      </Button>
    </section>
  );
}
