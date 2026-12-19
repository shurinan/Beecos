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

/**
 * Linha discreta da home: WhatsApp e Instagram em texto pequeno, sem
 * competir com contratar/trabalhar/vaga rápida (retorno do Júnior, 15/12:
 * a faixa grande roubava protagonismo da página). Nada flutuante.
 */
export function SocialStaticBar() {
  return (
    <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-muted-foreground">
      <a
        href={whatsappBeecosUrl()}
        target="_blank"
        rel="noreferrer"
        aria-label="Falar com o Beecos no WhatsApp"
        onClick={() => void reportSocialClick("whatsapp", "home")}
        className="inline-flex min-h-11 items-center gap-1 px-1 py-1 font-medium underline-offset-2 hover:underline"
      >
        <MessageCircle className="h-3.5 w-3.5 text-[#1faa55]" aria-hidden="true" />
        WhatsApp
      </a>
      <span aria-hidden="true">·</span>
      <a
        href={instagramUrl("home")}
        target="_blank"
        rel="noreferrer"
        aria-label={`Seguir o Beecos no Instagram, @${INSTAGRAM_HANDLE}`}
        onClick={() => void reportSocialClick("instagram", "home")}
        className="inline-flex min-h-11 items-center gap-1 px-1 py-1 font-medium underline-offset-2 hover:underline"
      >
        <Instagram className="h-3.5 w-3.5 text-[#d62976]" aria-hidden="true" />
        Instagram @{INSTAGRAM_HANDLE}
      </a>
    </p>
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
