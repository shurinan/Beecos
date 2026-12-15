import { useState } from "react";
import { Instagram, MessageCircle, X } from "lucide-react";
import {
  FOLLOW_CLICK_DAYS,
  FOLLOW_DISMISS_DAYS,
  INSTAGRAM_HANDLE,
  followInviteHidden,
  hideFollowInvite,
  instagramUrl,
  whatsappBeecosUrl,
  type SocialPlacement,
} from "@/lib/social";
import { reportSocialClick } from "@/lib/google-ads";

/** Ícone do Instagram no topo: fácil de achar, sem ocupar a tela. */
export function InstagramHeaderLink() {
  return (
    <a
      href={instagramUrl("topo")}
      target="_blank"
      rel="noreferrer"
      aria-label={`Instagram do Beecos, @${INSTAGRAM_HANDLE}`}
      onClick={() => void reportSocialClick("instagram", "topo")}
      className="shrink-0 rounded-md p-1.5 text-primary-foreground transition-transform hover:bg-foreground/10 active:scale-95 sm:p-2"
    >
      <Instagram className="h-6 w-6" aria-hidden="true" />
    </a>
  );
}

/**
 * WhatsApp do Beecos sempre à mão, no canto esquerdo (o "+" de publicar fica à
 * direita). Some nas telas em que atrapalharia: quem chama decide pelo caminho.
 */
export function WhatsAppFab() {
  return (
    <a
      href={whatsappBeecosUrl()}
      target="_blank"
      rel="noreferrer"
      aria-label="Falar com o Beecos no WhatsApp"
      onClick={() => void reportSocialClick("whatsapp", "flutuante")}
      className="fixed bottom-[5.75rem] left-4 z-20 flex h-12 w-12 items-center justify-center rounded-full border-2 border-foreground bg-[#25d366] text-white shadow-block transition-transform duration-200 active:scale-95 lg:bottom-6 lg:left-6"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <MessageCircle className="h-6 w-6" strokeWidth={2.25} aria-hidden="true" />
    </a>
  );
}

/**
 * Convite para seguir o Beecos no Instagram, nos momentos de sucesso.
 * Fechável e com a dispensa lembrada: não volta toda hora.
 */
export function InstagramFollowCard({ placement }: { placement: SocialPlacement }) {
  const [hidden, setHidden] = useState(() => followInviteHidden());
  if (hidden) return null;
  const dismiss = () => {
    hideFollowInvite(FOLLOW_DISMISS_DAYS);
    setHidden(true);
  };
  return (
    <div className="block-card relative space-y-2 p-5">
      <button
        type="button"
        aria-label="Agora não"
        onClick={dismiss}
        className="absolute right-2 top-2 rounded-md p-1.5 text-muted-foreground transition-transform hover:bg-foreground/[0.07] active:scale-95"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
      <h2 className="flex items-center gap-2 pr-8 text-lg">
        <Instagram className="h-5 w-5 shrink-0" aria-hidden="true" /> Segue o Beecos no Instagram
      </h2>
      <p className="text-sm text-muted-foreground">
        Dicas para contratar e trabalhar, profissionais novos da região e os bastidores do Beecos,
        em <b>@{INSTAGRAM_HANDLE}</b>.
      </p>
      <a
        href={instagramUrl(placement)}
        target="_blank"
        rel="noreferrer"
        onClick={() => {
          hideFollowInvite(FOLLOW_CLICK_DAYS);
          void reportSocialClick("instagram", placement);
        }}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-foreground bg-primary font-bold text-primary-foreground shadow-block transition-transform active:translate-x-0.5 active:translate-y-0.5"
      >
        <Instagram className="h-5 w-5" aria-hidden="true" /> Seguir @{INSTAGRAM_HANDLE}
      </a>
    </div>
  );
}
