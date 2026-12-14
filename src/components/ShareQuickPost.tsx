import { useState } from "react";
import { Copy, MessageCircle, Share2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { providerInviteShareText, providerInviteShareUrl } from "@/lib/share";

/**
 * "Conhece quem faz bico? Chama pro Beecos": convida um conhecido prestador a divulgar o
 * serviço dele. O link cai direto em publicar disponibilidade; sem conta, a pessoa cria o
 * cadastro como prestador primeiro e volta para anunciar. No celular abre o compartilhar do
 * aparelho; no computador, WhatsApp e copiar link. `content` diz de onde saiu o convite
 * (home, minhas-vagas…) e vai no utm_content para medir.
 */
export function ShareProviderInvite({
  content,
  variant = "card",
}: {
  content: string;
  variant?: "card" | "button";
}) {
  const [open, setOpen] = useState(false);
  const whatsappText = providerInviteShareText("whatsapp", content);
  const copyText = providerInviteShareText("copy", content);
  const copyUrl = providerInviteShareUrl("copy", content);

  async function share() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ text: providerInviteShareText("native", content) });
        return;
      } catch (e) {
        if ((e as { name?: string }).name === "AbortError") return; // a pessoa fechou
      }
    }
    setOpen(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText);
      toast.success("Link e mensagem copiados. É só colar onde quiser.");
      setOpen(false);
    } catch {
      toast.error("Não foi possível copiar. Segure o dedo no link para copiar.");
    }
  }

  return (
    <>
      {variant === "card" ? (
        <div className="block-card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5" aria-hidden="true" /> Conhece quem faz bico?
          </h2>
          <p className="text-sm text-muted-foreground">
            Manda o convite: a pessoa se cadastra grátis, anuncia o que faz e recebe pedidos de
            clientes perto dela, sem comprar moedas para liberar contato.
          </p>
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="w-full px-3 text-sm leading-tight whitespace-normal"
            onClick={share}
          >
            <Share2 className="shrink-0" /> Conhece quem faz bico? Chama pro Beecos
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="w-full px-3 text-sm leading-tight whitespace-normal"
          onClick={share}
        >
          <Share2 className="shrink-0" /> Conhece quem faz bico? Chama pro Beecos
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="block-card w-[calc(100%-2rem)] max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle>Conhece quem faz bico? Chama pro Beecos</DialogTitle>
            <DialogDescription>
              O link cai direto em anunciar o serviço. Quem recebe se cadastra grátis como prestador
              e já divulga o que faz.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Button asChild className="w-full bg-[#25D366] text-[#0b2b16] hover:bg-[#1fbe5b]">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
              >
                <MessageCircle /> Enviar pelo WhatsApp
              </a>
            </Button>
            <Button type="button" variant="outline" className="w-full" onClick={copy}>
              <Copy /> Copiar link e mensagem
            </Button>
            <p className="selectable break-all text-center text-xs text-muted-foreground">
              {copyUrl}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
