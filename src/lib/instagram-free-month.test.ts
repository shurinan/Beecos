import { describe, expect, it } from "vitest";
import { freeMonthDaysLeft, freeMonthPopup, type FreeMonthState } from "./instagram-free-month";

const DAY = 86400_000;
const NOW = Date.parse("2027-01-20T12:00:00-03:00");

function state(partial: Partial<FreeMonthState>): FreeMonthState {
  return {
    activeUntil: new Date(NOW + 30 * DAY).toISOString(),
    popupEndingSeen: false,
    popupEndedSeen: false,
    stillFreeMonth: true,
    ...partial,
  };
}

describe("freeMonthDaysLeft", () => {
  it("conta os dias que restam, arredondando para cima", () => {
    expect(freeMonthDaysLeft(new Date(NOW + 30 * DAY).toISOString(), NOW)).toBe(30);
    expect(freeMonthDaysLeft(new Date(NOW + 2.5 * DAY).toISOString(), NOW)).toBe(3);
    expect(freeMonthDaysLeft(new Date(NOW + 3600_000).toISOString(), NOW)).toBe(1);
  });

  it("zero depois do fim e sem data", () => {
    expect(freeMonthDaysLeft(new Date(NOW - DAY).toISOString(), NOW)).toBe(0);
    expect(freeMonthDaysLeft(null, NOW)).toBe(0);
  });
});

describe("freeMonthPopup", () => {
  it("boas-vindas logo depois da ativação, uma vez", () => {
    expect(freeMonthPopup(state({}), false, NOW)).toBe("welcome");
    expect(freeMonthPopup(state({}), true, NOW)).toBeNull();
  });

  it("popup 3 dias antes de acabar, uma vez", () => {
    const ending = state({ activeUntil: new Date(NOW + 3 * DAY).toISOString() });
    expect(freeMonthPopup(ending, true, NOW)).toBe("ending");
    expect(freeMonthPopup({ ...ending, popupEndingSeen: true }, true, NOW)).toBeNull();
    const fourDays = state({ activeUntil: new Date(NOW + 4 * DAY).toISOString() });
    expect(freeMonthPopup(fourDays, true, NOW)).toBeNull();
  });

  it("popup no dia do fim, uma vez, e silêncio depois", () => {
    const ended = state({ activeUntil: new Date(NOW - 3600_000).toISOString() });
    expect(freeMonthPopup(ended, true, NOW)).toBe("ended");
    expect(freeMonthPopup({ ...ended, popupEndedSeen: true }, true, NOW)).toBeNull();
    const longAgo = state({ activeUntil: new Date(NOW - 10 * DAY).toISOString() });
    expect(freeMonthPopup(longAgo, true, NOW)).toBeNull();
  });

  it("quem já assinou pago não vê popup", () => {
    const paid = state({
      activeUntil: new Date(NOW + 2 * DAY).toISOString(),
      stillFreeMonth: false,
    });
    expect(freeMonthPopup(paid, false, NOW)).toBeNull();
    expect(freeMonthPopup(null, false, NOW)).toBeNull();
  });
});
