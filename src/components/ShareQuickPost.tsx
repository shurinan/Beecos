import { lazy, Suspense, useState } from "react";
import { Share2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inviteShareText, inviteShareUrl } from "@/lib/share";

const ShareInviteDialog = lazy(() =>
  import("@/components/ShareInviteDialog").then((m) => ({ default: m.ShareInviteDialog })),
);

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
  const [open, setOpenState] = useState(false);
  const [dialogMounted, setDialogMounted] = useState(false);
  const setOpen = (v: boolean) => {
    if (v) setDialogMounted(true);
    setOpenState(v);
  };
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
      {dialogMounted && (
        <Suspense fallback={null}>
          <ShareInviteDialog
            open={open}
            onOpenChange={setOpen}
            whatsappText={whatsappText}
            copyText={copyText}
            copyUrl={copyUrl}
          />
        </Suspense>
      )}
    </>
  );
}
