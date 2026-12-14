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
import { inviteShareText, inviteShareUrl } from "@/lib/share";

/**
 * "Conhece quem faz bico? Chama pro Beecos": convida quem faz bico a divulgar o serviço.
 * O link cai direto na versão prestador da vaga rápida: formulário curto, sem conta,
 * só e-mail, que cria o anúncio de disponibilidade — o cadastro
 * só vem depois, se a pessoa quiser acompanhar os interessados. No celular abre o
 * compartilhar do aparelho; no computador, WhatsApp e copiar link. `content` diz de onde
 * saiu o convite (home, minhas-vagas…) e vai no utm_content para medir.
 */
export function ShareProviderInvite({
  content,
  variant = "card",
}: {
  content: string;
  variant?: "card" | "button";
}) {
  const [open, setOpen] = useState(false);
  const whatsappText = inviteShareText("whatsapp", content);
  const copyText = inviteShareText("copy", content);
  const copyUrl = inviteShareUrl("copy", content);

  async function share() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ text: inviteShareText("native", content) });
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
            Manda o convite: a pessoa divulga o serviço grátis sem cadastro, só com o e-mail, e
            recebe o aviso quando um cliente se interessar.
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
              O link cai direto no formulário de divulgar o serviço: sem cadastro, só o e-mail.
              Quando um cliente se interessar, a pessoa recebe o aviso e conversa.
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
