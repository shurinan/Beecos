import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Regra dos limites mensais do plano Grátis: uma vez criada a vaga ou a
 * conversa, já contabiliza. Excluir depois não devolve a cota — por isso os
 * dois limites contam registros de criação (logs), não as linhas que ainda
 * existem em posts/conversations.
 */
describe("contagem permanente dos limites do plano Grátis", () => {
  it("vagas contam o job_post_log, não as vagas existentes", () => {
    const sql = readFileSync("drizzle/migrations/0064_limite_vagas_e_tamanhos.sql", "utf8");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.job_post_log");
    expect(sql).toContain("CREATE TRIGGER posts_log_job AFTER INSERT ON public.posts");
    expect(sql).toContain("SELECT count(*) FROM public.job_post_log");
    expect(sql).toContain("FROM public.job_post_log\n  WHERE user_id = auth.uid()");
  });

  it("conversas contam o conversation_start_log, não as conversas existentes", () => {
    const sql = readFileSync("drizzle/migrations/0069_limite_conversas_permanente.sql", "utf8");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.conversation_start_log");
    expect(sql).toContain(
      "CREATE TRIGGER conversations_log_start AFTER INSERT ON public.conversations",
    );
    expect(sql).toContain("SELECT count(*) FROM public.conversation_start_log");
    expect(sql).toContain("FROM public.conversation_start_log\n  WHERE user_id = auth.uid()");
    // O limite não pode voltar a contar a tabela que some ao excluir.
    expect(sql).not.toContain("count(*) FROM public.conversations");
  });
});
