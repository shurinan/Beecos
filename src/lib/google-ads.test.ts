import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const permits = vi.fn<() => Promise<boolean>>();
vi.mock("@/lib/ad-consent", () => ({
  permitsOrdinaryAds: () => permits(),
  updateGoogleAdConsent: vi.fn(),
}));

import {
  CONVERSIONS,
  GOOGLE_ADS_ID,
  META_PIXEL_ID,
  isFreshAccount,
  loadGoogleAds,
  reportConversion,
  reportPageView,
} from "./google-ads";

describe("Google Ads tag", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    window.dataLayer = [];
    window.gtag = vi.fn();
    delete window.fbq;
    delete window._fbq;
    CONVERSIONS.signup = null;
    CONVERSIONS.post = null;
  });
  afterEach(() => vi.clearAllMocks());

  it("uses the tag ID the user gave", () => {
    expect(GOOGLE_ADS_ID).toBe("AW-16550391468");
  });

  it("sends nothing for a result without a conversion", async () => {
    permits.mockResolvedValue(true);
    expect(await reportConversion("chat")).toBe(false);
    expect(window.gtag).not.toHaveBeenCalledWith("event", "conversion", expect.anything());
  });

  it("sends nothing when advertising was refused", async () => {
    CONVERSIONS.signup = { event: "ads_conversion_Inscri_o_1" };
    permits.mockResolvedValue(false);
    expect(await reportConversion("signup")).toBe(false);
    expect(window.gtag).not.toHaveBeenCalled();
    expect(document.querySelector("script[data-google-ads]")).toBeNull();
  });

  it("sends the conversion to the right label when allowed", async () => {
    CONVERSIONS.post = { label: "TESTE" };
    permits.mockResolvedValue(true);
    expect(await reportConversion("post")).toBe(true);
    expect(window.gtag).toHaveBeenCalledWith("event", "conversion", {
      send_to: "AW-16550391468/TESTE",
    });
  });
});

describe("sign-up conversion", () => {
  it("is wired to the Google Ads event the user gave", async () => {
    vi.resetModules();
    const mod = await import("./google-ads");
    expect(mod.CONVERSIONS.signup).toEqual({ event: "ads_conversion_Inscri_o_1" });
  });

  it("fires the sign-up event when advertising is allowed", async () => {
    vi.resetModules();
    const mod = await import("./google-ads");
    document.head.innerHTML = "";
    window.gtag = vi.fn();
    permits.mockResolvedValue(true);
    expect(await mod.reportConversion("signup")).toBe(true);
    expect(window.gtag).toHaveBeenCalledWith("event", "ads_conversion_Inscri_o_1", {});
  });
});

describe("pixel da Meta", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    window.dataLayer = [];
    window.gtag = vi.fn();
    delete window.fbq;
    delete window._fbq;
    CONVERSIONS.signup = null;
    CONVERSIONS.post = null;
  });
  afterEach(() => vi.clearAllMocks());

  function fbqQueue(): unknown[][] {
    return (window.fbq as unknown as { queue: unknown[][] }).queue;
  }

  it("uses the pixel ID from the ad account", () => {
    expect(META_PIXEL_ID).toBe("974774774448469");
  });

  it("does not load when advertising was refused", async () => {
    permits.mockResolvedValue(false);
    expect(await loadGoogleAds()).toBe(false);
    expect(document.querySelector("script[data-meta-pixel]")).toBeNull();
    expect(window.fbq).toBeUndefined();
  });

  it("loads once with init and the first PageView when allowed", async () => {
    permits.mockResolvedValue(true);
    expect(await loadGoogleAds()).toBe(true);
    expect(await loadGoogleAds()).toBe(true);
    expect(document.querySelectorAll("script[data-meta-pixel]")).toHaveLength(1);
    expect(fbqQueue()).toContainEqual(["init", "974774774448469"]);
    expect(fbqQueue().filter((call) => call[0] === "track" && call[1] === "PageView")).toHaveLength(
      1,
    );
  });

  it("sends PageView on route changes", async () => {
    permits.mockResolvedValue(true);
    await reportPageView("/vagas");
    expect(fbqQueue().filter((call) => call[0] === "track" && call[1] === "PageView")).toHaveLength(
      2,
    );
  });

  it("sends CompleteRegistration on sign-up", async () => {
    permits.mockResolvedValue(true);
    expect(await reportConversion("signup")).toBe(true);
    expect(fbqQueue()).toContainEqual(["track", "CompleteRegistration"]);
  });

  it("revokes pixel consent when advertising is refused after loading", async () => {
    permits.mockResolvedValue(true);
    await loadGoogleAds();
    permits.mockResolvedValue(false);
    expect(await loadGoogleAds()).toBe(false);
    expect(fbqQueue()).toContainEqual(["consent", "revoke"]);
  });
});

describe("isFreshAccount", () => {
  const now = Date.parse("2026-11-14T00:00:00Z");
  it("counts an account created less than 10 minutes ago as new", () => {
    expect(isFreshAccount("2026-11-13T23:55:00Z", now)).toBe(true);
  });
  it("does not count an older account (a returning login)", () => {
    expect(isFreshAccount("2026-11-13T23:40:00Z", now)).toBe(false);
    expect(isFreshAccount(undefined, now)).toBe(false);
  });
});
