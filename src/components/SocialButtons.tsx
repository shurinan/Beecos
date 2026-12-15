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
 * Faixa estática da home: WhatsApp e Instagram lado a lado, com rótulo,
 * sem flutuar sobre o conteúdo (pedido do Júnior, 15/12).
 */
export function SocialStaticBar() {
  return (
    <div className="mt-4 border-t-2 border-dashed border-foreground/20 pt-4">
      <p className="mb-2 text-center text-sm font-bold">Fala com a gente</p>
      <div className="grid grid-cols-2 gap-2">
        <a
          href={whatsappBeecosUrl()}
          target="_blank"
          rel="noreferrer"
          aria-label="Falar com o Beecos no WhatsApp"
          onClick={() => void reportSocialClick("whatsapp", "home")}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-foreground bg-[#25d366] px-2 font-bold text-white shadow-block transition-transform active:translate-x-0.5 active:translate-y-0.5"
        >
          <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
          WhatsApp
        </a>
        <a
          href={instagramUrl("home")}
          target="_blank"
          rel="noreferrer"
          aria-label={`Seguir o Beecos no Instagram, @${INSTAGRAM_HANDLE}`}
          onClick={() => void reportSocialClick("instagram", "home")}
          className="flex h-12 items-center justify-center gap-1.5 rounded-xl border-2 border-foreground bg-card px-1 font-bold text-foreground shadow-block transition-transform active:translate-x-0.5 active:translate-y-0.5"
        >
          <Instagram className="h-5 w-5 shrink-0 text-[#d62976]" aria-hidden="true" />
          <span className="whitespace-nowrap text-[13px]">@{INSTAGRAM_HANDLE}</span>
        </a>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Dúvida no WhatsApp, bastidores e dicas no Instagram.
      </p>
    </div>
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
