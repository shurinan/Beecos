import { Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Janela do convite no computador: WhatsApp ou copiar link. Só carrega ao abrir. */
export function ShareInviteDialog({
  open,
  onOpenChange,
  whatsappText,
  copyText,
  copyUrl,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  whatsappText: string;
  copyText: string;
  copyUrl: string;
}) {
  const setOpen = onOpenChange;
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="block-card w-[calc(100%-2rem)] max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle>Conhece quem faz bico? Chama pro Beecos</DialogTitle>
          <DialogDescription>
            O link cai direto no formulário de divulgar o serviço: sem cadastro, só o e-mail. Quando
            um cliente se interessar, a pessoa recebe o aviso e conversa.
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
  );
}
