import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { claimAttribution } from "@/lib/attribution";
import { rememberDestination } from "@/lib/after-login";
import {
  CLAIM_DAYS,
  claimQuickPost,
  lookupQuickPostClaim,
  quickPostRpcError,
  type QuickClaim,
} from "@/lib/quick-post";
import { profileParam } from "@/lib/urls";

export const Route = createFileRoute("/resgatar")({
  staticData: { sitemap: false },
  validateSearch: (q: Record<string, unknown>): { token?: string } => {
    const out: { token?: string } = {};
    if (typeof q["token"] === "string") out.token = q["token"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "Assumir minha vaga — Beecos" },
      // o endereço carrega o link secreto da vaga: fora do Google e sem repassar o endereço a outros sites
      { name: "robots", content: "noindex,nofollow" },
      { name: "referrer", content: "no-referrer" },
      {
        name: "description",
        content: "Crie sua conta e converse com quem se interessou pela sua vaga.",
      },
    ],
  }),
  component: ResgatarPage,
});

/** Link de resgate da vaga rápida: cria a conta e cai direto no chat com o interessado. */
function ResgatarPage() {
  const { token } = Route.useSearch();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<QuickClaim | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  // o resgate automático roda uma só vez por abertura do link
  const autoTried = useRef(false);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    lookupQuickPostClaim(token)
      .then((c) => {
        if (alive) setClaim(c);
      })
      .catch(() => {
        if (alive) setClaim(null);
      });
    return () => {
      alive = false;
    };
  }, [token]);

  // quem chega logado (ex.: pelo link mágico do e-mail) assume a vaga na hora,
  // sem outro clique, e cai direto no chat. Se falhar, o botão aparece.
  useEffect(() => {
    if (!token || !userId || !claim || autoTried.current) return;
    autoTried.current = true;
    void assume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, userId, claim]);

  const prestador = claim?.kind === "available";
  function goAuth() {
    if (!token) return;
    // depois de entrar, volta para cá para assumir a vaga
    rememberDestination(`/resgatar?token=${token}`);
    navigate({
      to: "/auth",
      search: {
        papel: prestador ? "prestador" : "cliente",
        ...(claim?.guest_email ? { email: claim.guest_email } : {}),
      },
    });
  }

  async function assume() {
    if (!token || !userId) return;
    setBusy(true);
    try {
      const result = await claimQuickPost(token);
      // a origem guardada no anúncio (e a intenção de entrada) vira a origem do cadastro
      if (claim?.utm) {
        await claimAttribution(userId, {
          ...claim.utm,
          role: prestador ? "prestador" : "cliente",
        }).catch(() => {});
      }
      toast.success(
        prestador
          ? "Anúncio assumido! Agora é só conversar."
          : "Vaga assumida! Agora é só conversar.",
      );
      if (result.other_user_id) {
        navigate({
          to: "/conversas/$slug",
          params: {
            slug: profileParam({ id: result.other_user_id, slug: result.other_user_slug }),
          },
        });
      } else {
        navigate({ to: "/v/$codigo", params: { codigo: result.post_slug } });
      }
    } catch (e) {
      toast.error(quickPostRpcError(e) ?? "Não foi possível assumir.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="block-card mx-auto max-w-md space-y-3 p-6 text-center">
        <h1 className="text-2xl">Link inválido</h1>
        <p className="text-sm text-muted-foreground">
          Este link não tem o código da vaga. Confira o link que chegou por e-mail.
        </p>
        <Button asChild size="lg" className="w-full">
          <Link to="/vagas" search={{ q: undefined, tipo: "trabalhadores" }}>
            Ver profissionais
          </Link>
        </Button>
      </div>
    );
  }

  if (claim === undefined) {
    return <p className="text-center text-muted-foreground">Carregando…</p>;
  }

  if (claim === null) {
    return (
      <div className="block-card mx-auto max-w-md space-y-3 p-6 text-center">
        <h1 className="text-2xl">Link expirado ou já usado</h1>
        <p className="text-sm text-muted-foreground">
          O link de resgate vale {CLAIM_DAYS} dias e só pode ser usado uma vez. Se alguém se
          interessou de novo, você recebe um e-mail com um link novo.
        </p>
        <Button asChild size="lg" className="w-full">
          <Link to="/vagas" search={{ q: undefined, tipo: "trabalhadores" }}>
            Ver profissionais
          </Link>
        </Button>
      </div>
    );
  }

  const names = claim.interested_names.filter((n) => n && n !== "Alguém");
  return (
    <div className="block-card mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl">
        {prestador ? "Seu serviço chamou atenção!" : "Sua vaga chamou atenção!"}
      </h1>
      <p className="text-sm text-muted-foreground">
        {names.length > 0 ? (
          <>
            <b>{names.join(", ")}</b> se interessou{" "}
            {prestador ? "pelo seu anúncio" : "pela sua vaga"}{" "}
          </>
        ) : (
          <>Alguém se interessou {prestador ? "pelo seu anúncio" : "pela sua vaga"} </>
        )}
        <b>“{claim.title}”</b>. Crie sua conta para conversar e combinar valor e horário.
      </p>
      {!userId ? (
        <>
          <Button size="lg" className="w-full" onClick={goAuth}>
            {claim.has_account ? "Entrar para conversar" : "Criar conta e conversar"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            {claim.guest_email
              ? `Use o e-mail ${claim.guest_email} — é o mesmo do anúncio.`
              : "A sua conta fica com a vaga, e a conversa abre direto."}
          </p>
        </>
      ) : autoTried.current && busy ? (
        <p className="text-center text-muted-foreground">
          Assumindo {prestador ? "seu anúncio" : "sua vaga"} e abrindo a conversa…
        </p>
      ) : (
        <>
          <Button size="lg" className="w-full" onClick={assume} loading={busy}>
            {prestador
              ? "Assumir o anúncio e abrir a conversa"
              : "Assumir a vaga e abrir a conversa"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            {prestador ? "O anúncio" : "A vaga"} passa a ser da sua conta, e a conversa com quem se
            interessou abre direto.
          </p>
        </>
      )}
    </div>
  );
}
