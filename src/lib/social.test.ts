import { describe, expect, it } from "vitest";
import {
  FOLLOW_DISMISS_DAYS,
  followInviteHidden,
  hideFollowInvite,
  instagramUrl,
  markJustPublished,
  takeJustPublished,
  whatsappBeecosUrl,
} from "./social";

describe("social", () => {
  it("monta o perfil do Instagram com a origem marcada", () => {
    expect(instagramUrl("rodape")).toBe(
      "https://www.instagram.com/beecos.com.br/?utm_source=beecos_site&utm_medium=social&utm_campaign=seguir_instagram&utm_content=rodape",
    );
  });

  it("monta o WhatsApp do Beecos com mensagem pronta", () => {
    expect(whatsappBeecosUrl()).toBe(
      "https://wa.me/5511927321659?text=Oi!%20Vim%20pelo%20site%20do%20Beecos%20e%20quero%20falar%20com%20voc%C3%AAs.",
    );
  });

  it("lembra a dispensa do convite pelo prazo combinado", () => {
    const now = 1_000_000;
    hideFollowInvite(FOLLOW_DISMISS_DAYS, now);
    expect(followInviteHidden(now + 29 * 24 * 60 * 60 * 1000)).toBe(true);
    expect(followInviteHidden(now + 31 * 24 * 60 * 60 * 1000)).toBe(false);
  });

  it("marca de acabou de publicar é consumida uma vez só", () => {
    markJustPublished();
    expect(takeJustPublished()).toBe(true);
    expect(takeJustPublished()).toBe(false);
  });
});
