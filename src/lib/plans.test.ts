import { describe, expect, it, vi } from "vitest";

type Result = { data?: unknown; error?: unknown; count?: number | null };
const results: Record<string, Result> = {};

/** Cadeia do cliente do banco: qualquer método devolve a própria cadeia e, ao esperar, entrega o resultado da tabela. */
function chain(table: string): unknown {
  const r = () => results[table] ?? {};
  const proxy: unknown = new Proxy(() => undefined, {
    get(_t, prop) {
      if (prop === "maybeSingle") return () => Promise.resolve(r());
      if (prop === "then") return (ok: (v: Result) => unknown) => Promise.resolve(r()).then(ok);
      return () => proxy;
    },
  });
  return proxy;
}

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (t: string) => chain(t),
    rpc: (name: string) => Promise.resolve(results[`rpc:${name}`] ?? {}),
  },
}));

import { currentMonthName, getPlanUsage, planLimitKind, usagePercent } from "@/lib/plans";

describe("getPlanUsage", () => {
  it("reconhece Premium ativo", async () => {
    results["subscriptions"] = {
      data: { plan: "premium", active_until: "2999-01-01T00:00:00Z", plan_term: "monthly" },
    };
    results["rpc:my_jobs_this_month"] = { data: 1 };
    results["conversations"] = { count: 2 };
    const u = await getPlanUsage("u1");
    expect(u.premium).toBe(true);
    expect(u.jobs).toBe(1);
    expect(u.chats).toBe(2);
  });

  it("sem assinatura é Grátis", async () => {
    results["subscriptions"] = { data: null };
    results["rpc:my_jobs_this_month"] = { data: 0 };
    results["conversations"] = { count: 0 };
    expect((await getPlanUsage("u1")).premium).toBe(false);
  });

  it("se a leitura do plano falhar, não finge que é Grátis", async () => {
    results["subscriptions"] = { data: null, error: new Error("sem conexão") };
    results["rpc:my_jobs_this_month"] = { data: 0 };
    results["conversations"] = { count: 0 };
    await expect(getPlanUsage("u1")).rejects.toThrow("sem conexão");
  });
});

describe("limites do plano Grátis", () => {
  it("reconhece o limite recusado pelo banco", () => {
    expect(planLimitKind({ message: "LIMITE_VAGAS" })).toBe("jobs");
    expect(planLimitKind({ message: "LIMITE_CHATS" })).toBe("chats");
    expect(planLimitKind({ message: "outro erro" })).toBeNull();
  });

  it("nomeia o mês e limita a porcentagem da cota", () => {
    expect(currentMonthName(new Date(2026, 11, 12))).toBe("dezembro");
    expect(usagePercent(1, 2)).toBe(50);
    expect(usagePercent(9, 5)).toBe(100);
    expect(usagePercent(-1, 5)).toBe(0);
  });
});
