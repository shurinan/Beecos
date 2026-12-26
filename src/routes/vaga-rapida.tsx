import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Copy, Link2, MessageCircle, PlusCircle, Sparkles, Users, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CatalogPicker } from "@/components/CatalogPicker";
import { useCatalog } from "@/lib/catalog";
import { useAuth } from "@/lib/auth";
import { peekAttribution, saveAttributionFromSearch } from "@/lib/attribution";
import { rememberDestination } from "@/lib/after-login";
import {
  CLAIM_DAYS,
  QUICK_POST_DAYS,
  QUICK_POST_FIELD_ORDER,
  MAX_QUICK_CITY,
  MAX_QUICK_TITLE,
  createQuickPost,
  normalizeQuickEmail,
  quickClaimUrl,
  quickPostFieldErrors,
  quickPostRpcError,
  type QuickPostCreated,
  type QuickPostField,
  type QuickPostForm,
  type QuickPostKind,
} from "@/lib/quick-post";
import { postParams } from "@/lib/urls";
import { quickPostSearch } from "@/lib/share";
import { InstagramFollowCard } from "@/components/SocialButtons";

export const Route = createFileRoute("/vaga-rapida")({
  staticData: { sitemap: false },
  // O principal é o profissional divulgar o serviço: /vaga-rapida puro e
  // ?tipo=prestador abrem esse formulário; o de cliente é secundário e só
  // aparece com ?tipo=cliente (botões de contratar e link discreto na tela).
  // Convite antigo sem tipo continua caindo no prestador (quickPostSearch).
  validateSearch: quickPostSearch,
  head: ({ match }) => {
    const cliente = match.search.tipo === "cliente";
    return {
      meta: [
        { title: cliente ? "Publique uma vaga rápida — Beecos" : "Divulgue seu serviço — Beecos" },
        {
          name: "description",
          content: cliente
            ? "Publique uma vaga sem criar conta. Só o que você precisa, onde é e um e-mail."
            : "Divulgue seu serviço sem criar conta. Só o que você faz, onde atende e um e-mail.",
        },
        {
          property: "og:title",
          content: cliente
            ? "Publique uma vaga grátis, sem cadastro — Beecos"
            : "Divulgue seu serviço grátis, sem cadastro — Beecos",
        },
        {
          property: "og:description",
          content: cliente
            ? "Precisa de um profissional? Publique grátis no Beecos, sem cadastro, só o e-mail."
            : "Você faz bico ou presta serviço? Divulga grátis no Beecos, sem cadastro, só o e-mail.",
        },
      ],
    };
  },
  component: QuickPostPage,
});

const EMPTY_FORM: QuickPostForm = {
  title: "",
  city: "",
  email: "",
  professionId: null,
  serviceId: null,
  other: false,
};

/** Divulgar o serviço sem conta (principal) ou publicar vaga (?tipo=cliente). */
function QuickPostPage() {
  const { tipo } = Route.useSearch();
  const prestador = tipo === "prestador";
  const kind: QuickPostKind = prestador ? "available" : "job";
  const { userId, ready } = useAuth();
  const navigate = useNavigate();
  const { data: catalog, isError: catalogError, refetch: refetchCatalog } = useCatalog();
  const [form, setForm] = useState<QuickPostForm>(EMPTY_FORM);
  // campo isca contra robôs: fica escondido; se vier preenchido, o banco recusa
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<QuickPostCreated | null>(null);
  const [postLink, setPostLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // convite para criar conta: card abaixo do sucesso, nunca modal cobrindo o link
  const [inviteDismissed, setInviteDismissed] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<QuickPostField, string>>>({});

  const clearError = (field: QuickPostField) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const set = <K extends keyof QuickPostForm>(k: K, v: QuickPostForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (k === "title" || k === "city" || k === "email") clearError(k);
  };

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    const problems = quickPostFieldErrors(form, kind);
    setErrors(problems);
    const first = QUICK_POST_FIELD_ORDER.find((field) => problems[field]);
    if (first) {
      // erro embaixo do campo e foco nele, na ordem da tela
      document.getElementById(`qr-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const row = await createQuickPost(form, peekAttribution(), honeypot, kind);
      // o endereço da vaga precisa da profissão: lê a vaga recém-criada (leitura pública)
      const { data } = await supabase
        .from("posts")
        .select("slug, professions(slug)")
        .eq("id", row.id)
        .maybeSingle();
      const professions = (data as { professions?: { slug?: string | null } | null } | null)
        ?.professions;
      setPostLink(
        `/vagas/${postParams({ slug: row.slug, professions: professions ?? null }).profissao}/${row.slug}`,
      );
      setCreated(row);
      toast.success(prestador ? "Seu anúncio está no ar!" : "Sua vaga está no ar!");
    } catch (err) {
      toast.error(quickPostRpcError(err) ?? "Não foi possível publicar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  // Quem já tem conta não precisa da vaga rápida nem de tela intermediária:
  // vai direto publicar a vaga normal. A atribuição do convite (UTM) fica
  // guardada antes de sair daqui. Se a vaga rápida acabou de ser publicada
  // (created), não redireciona: a tela de sucesso manda.
  useEffect(() => {
    if (!ready || !userId || created) return;
    saveAttributionFromSearch(window.location.search);
    void navigate({
      to: "/publicar",
      search: { tipo: prestador ? "trabalhar" : "contratar" },
      replace: true,
    });
  }, [ready, userId, created, navigate, prestador]);

  if (!ready || (userId && !created)) {
    return <p className="text-center text-muted-foreground">Carregando…</p>;
  }

  if (created) {
    const claimUrl = `${window.location.origin}${quickClaimUrl(created.token)}`;
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="block-card space-y-3 p-6 text-center">
          <h1 className="text-2xl">
            {prestador ? "Seu anúncio está no ar!" : "Sua vaga está no ar!"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Fica no ar por {QUICK_POST_DAYS} dias. Se alguém se interessar, avisamos em{" "}
            <b className="text-foreground">{normalizeQuickEmail(form.email)}</b> com o link para
            conversar. Confira se o e-mail está certo — é para lá que vai o aviso.
          </p>
          {postLink && (
            <Button asChild size="lg" className="w-full">
              <Link to={postLink}>{prestador ? "Ver meu anúncio" : "Ver minha vaga"}</Link>
            </Button>
          )}
        </div>
        <div className="block-card space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-lg">
            <Link2 className="h-5 w-5" aria-hidden="true" /> Guarde este link
          </h2>
          <p className="text-sm text-muted-foreground">
            É a chave para assumir {prestador ? "o anúncio" : "a vaga"} e conversar. Vale{" "}
            {CLAIM_DAYS} dias; cada aviso traz um link novo.
          </p>
          <div className="flex gap-2">
            <Input
              readOnly
              value={claimUrl}
              aria-label={prestador ? "Link para assumir o anúncio" : "Link para assumir a vaga"}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                navigator.clipboard?.writeText(claimUrl).then(
                  () => {
                    setCopied(true);
                    toast.success("Link copiado");
                  },
                  () => toast.error("Não foi possível copiar."),
                );
              }}
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              Copiar
            </Button>
          </div>
        </div>
        {!inviteDismissed && (
          <div className="block-card space-y-3 p-6">
            <h2 className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5" aria-hidden="true" /> Quer a conta grátis?
            </h2>
            <p className="text-sm text-muted-foreground">
              {prestador
                ? "Seu anúncio já está no ar. Com a conta (mesmo e-mail), ele passa a ser seu."
                : "Sua vaga já está no ar. Com a conta (mesmo e-mail), ela passa a ser sua."}
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />{" "}
                {prestador
                  ? "Acompanhar quem se interessar pelo seu serviço"
                  : "Acompanhar quem se interessar pela sua vaga"}
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> Conversar no chat
              </li>
              <li className="flex items-center gap-2">
                <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />{" "}
                {prestador
                  ? "Divulgar mais serviços e também publicar vagas"
                  : "Publicar mais vagas e também divulgar o seu serviço"}
              </li>
            </ul>
            <div className="space-y-2">
              <Button
                size="lg"
                className="w-full"
                onClick={() => {
                  // depois do cadastro, volta para assumir esta vaga (resgate), com a
                  // atribuição guardada nela; o e-mail já vai preenchido
                  rememberDestination(quickClaimUrl(created.token));
                  navigate({
                    to: "/auth",
                    search: {
                      papel: prestador ? "prestador" : "cliente",
                      email: form.email.trim(),
                    },
                  });
                }}
              >
                Criar conta grátis
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setInviteDismissed(true)}
              >
                Agora não
              </Button>
            </div>
          </div>
        )}
        <InstagramFollowCard placement="vaga-rapida" />
      </div>
    );
  }

  return (
    <form onSubmit={publish} className="mx-auto max-w-md space-y-4" noValidate>
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-3xl">
          <Zap className="h-7 w-7" aria-hidden="true" />{" "}
          {prestador ? "Divulgue seu serviço" : "Vaga rápida"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Sem cadastro. Só o e-mail. Fica no ar por {QUICK_POST_DAYS} dias.
        </p>
      </div>
      <div className="block-card space-y-3 p-5">
        <CatalogPicker
          catalog={catalog}
          value={{
            professionId: form.professionId,
            other: form.other,
            serviceIds: form.serviceId ? [form.serviceId] : [],
          }}
          onChange={(pick) => {
            clearError("profession");
            setForm((f) => ({
              ...f,
              professionId: pick.professionId,
              other: pick.other,
              serviceId: pick.serviceIds[0] ?? null,
            }));
          }}
          inputId="qr-profession"
          error={errors.profession}
          catalogError={catalogError}
          onRetryCatalog={() => void refetchCatalog()}
          multipleServices={false}
          professionLabel={prestador ? "Qual serviço você faz?" : "Que profissional você procura?"}
          servicesLabel="Qual serviço?"
        />
        <div className="space-y-1">
          <Label htmlFor="qr-title">
            {prestador ? "O que você oferece?" : "O que você precisa?"}
          </Label>
          <Input
            id="qr-title"
            required
            placeholder={
              prestador ? "Ex: instalação e manutenção elétrica" : "Ex: trocar o disjuntor"
            }
            value={form.title}
            maxLength={MAX_QUICK_TITLE}
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "qr-title-error" : undefined}
            onChange={(e) => set("title", e.target.value)}
          />
          {errors.title && (
            <p id="qr-title-error" role="alert" className="text-xs font-semibold text-destructive">
              {errors.title}
            </p>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="qr-city">{prestador ? "Onde você atende?" : "Onde?"}</Label>
          <Input
            id="qr-city"
            required
            placeholder="Ex: Itaquaquecetuba - SP"
            value={form.city}
            maxLength={MAX_QUICK_CITY}
            aria-invalid={!!errors.city}
            aria-describedby={errors.city ? "qr-city-error" : undefined}
            onChange={(e) => set("city", e.target.value)}
          />
          {errors.city ? (
            <p id="qr-city-error" role="alert" className="text-xs font-semibold text-destructive">
              {errors.city}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Só cidade e estado. Endereço nunca aparece.
            </p>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="qr-email">Seu e-mail</Label>
          <Input
            id="qr-email"
            type="email"
            required
            autoComplete="email"
            placeholder="voce@exemplo.com"
            value={form.email}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "qr-email-error" : undefined}
            onChange={(e) => set("email", e.target.value)}
          />
          {errors.email ? (
            <p id="qr-email-error" role="alert" className="text-xs font-semibold text-destructive">
              {errors.email}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Não aparece {prestador ? "no anúncio" : "na vaga"}. O aviso de interesse chega aqui.
            </p>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Ao publicar, você aceita os{" "}
          <Link to="/termos" target="_blank" className="font-bold underline">
            Termos
          </Link>{" "}
          e a{" "}
          <Link to="/privacidade" target="_blank" className="font-bold underline">
            Privacidade
          </Link>
          .
        </p>
      </div>
      {/* campo isca: escondido de quem vê a tela; robô que preenche é barrado */}
      <div aria-hidden="true" className="hidden">
        <Label htmlFor="qr-site">Site</Label>
        <Input
          id="qr-site"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full" size="lg" loading={busy}>
        {prestador ? "Publicar meu anúncio" : "Publicar vaga"}
      </Button>
      {/* caminho secundário visível: quem chegou aqui querendo contratar
          (ou divulgar, vindo do formulário de cliente) troca de lado sem
          procurar outro botão pelo site, sem competir com o botão amarelo */}
      <Button asChild variant="outline" size="lg" className="w-full bg-card/60">
        {prestador ? (
          <Link to="/vaga-rapida" search={{ tipo: "cliente" }}>
            <span>
              Precisa de um profissional? <strong>Publicar vaga</strong>
            </span>
          </Link>
        ) : (
          <Link to="/vaga-rapida" search={{ tipo: "prestador" }}>
            <span>
              Quer divulgar seu serviço? <strong>Divulgar grátis</strong>
            </span>
          </Link>
        )}
      </Button>
    </form>
  );
}
