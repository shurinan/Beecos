import { createFileRoute } from "@tanstack/react-router";
import { responderPainel, type PagamentoRegistro } from "@/lib/painel-metricas";

/** Lê, de 1000 em 1000, todos os pagamentos confirmados ou devolvidos (só colunas de valor e data). */
async function carregarPagamentos(): Promise<PagamentoRegistro[]> {
  // o cliente de servidor só pode ser carregado dentro do handler (este arquivo também vai ao navegador)
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const saida: PagamentoRegistro[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabaseAdmin
      .from("payments")
      .select("user_id, kind, value, paid_at, refunded_at")
      .in("status", ["paid", "refunded"])
      .not("paid_at", "is", null)
      .order("paid_at", { ascending: true })
      .range(de, de + 999);
    if (error) throw error;
    for (const r of data ?? []) {
      saida.push({
        userId: r.user_id,
        kind: r.kind,
        value: Number(r.value),
        paidAt: r.paid_at,
        refundedAt: r.refunded_at,
      });
    }
    if ((data?.length ?? 0) < 1000) break;
  }
  return saida;
}

export const Route = createFileRoute("/api/public/painel/metricas")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: ({ request }) =>
        responderPainel(request, {
          segredo: process.env["PAINEL_API_KEY"],
          carregar: carregarPagamentos,
        }),
    },
  },
});
