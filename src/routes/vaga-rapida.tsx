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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CLAIM_DAYS,
  QUICK_POST_DAYS,
  MAX_QUICK_CITY,
  MAX_QUICK_TITLE,
  createQuickPost,
  quickClaimUrl,
  quickPostError,
  quickPostRpcError,
  type QuickPostCreated,
  type QuickPostForm,
  type QuickPostKind,
} from "@/lib/quick-post";
import { postParams } from "@/lib/urls";
import { quickPostSearch } from "@/lib/share";
import { InstagramFollowCard } from "@/components/SocialButtons";

export const Route = createFileRoute("/vaga-rapida")({
  staticData: { sitemap: false },
  // ?tipo=prestador é a versão de quem divulga o serviço (convite "Conhece quem
  // faz bico?"); link antigo de convite sem tipo também cai nela pela campanha
  // (quickPostSearch); sem tipo nem campanha de convite, é a vaga rápida de
  // cliente de sempre
  validateSearch: quickPostSearch,
  head: () => ({
    meta: [
      { title: "Vaga rápida — Beecos" },
      {
        name: "description",
        content: "Publique uma vaga sem criar conta. Só o que precisa, a cidade e um contato.",
      },
      { property: "og:title", content: "Vaga rápida — publique grátis, sem cadastro" },
      {
        property: "og:description",
        content:
          "Precisa de um profissional? Publica a vaga grátis no Beecos, sem cadastro, só o e-mail.",
      },
    ],
  }),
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

/** Publicar uma vaga sem conta: só o que precisa, a cidade e um contato. */
function QuickPostPage() {
  const { tipo } = Route.useSearch();
  const prestador = tipo === "prestador";
  const kind: QuickPostKind = prestador ? "available" : "job";
  const { userId, ready } = useAuth();
  const navigate = useNavigate();
  const { data: catalog } = useCatalog();
  const [form, setForm] = useState<QuickPostForm>(EMPTY_FORM);
  // campo isca contra robôs: fica escondido; se vier preenchido, o banco recusa
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<QuickPostCreated | null>(null);
  const [postLink, setPostLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // popup pós-publicação convidando a criar conta; fechável, não trava a vaga rápida
  const [inviteOpen, setInviteOpen] = useState(false);

  const set = <K extends keyof QuickPostForm>(k: K, v: QuickPostForm[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    const problem = quickPostError(form, kind);
    if (problem) return void toast.error(problem);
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
      setInviteOpen(true);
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
  // (created), não redireciona: a tela de sucesso e o popup mandam.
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
            {prestador
              ? `Ele fica no ar por ${QUICK_POST_DAYS} dias. Quando um cliente se interessar, você recebe um e-mail com o link para criar sua conta e conversar.`
              : `Ela fica no ar por ${QUICK_POST_DAYS} dias. Quando um prestador se interessar, você recebe um e-mail com o link para criar sua conta e conversar.`}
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
            Ele é a sua chave para assumir {prestador ? "o anúncio" : "a vaga"} e conversar com quem
            se interessar (vale {CLAIM_DAYS} dias; cada e-mail de interesse traz um link novo).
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
        <InstagramFollowCard placement="vaga-rapida" />
        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogContent className="block-card w-[calc(100%-2rem)] max-w-md">
            <DialogHeader className="text-left">
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" aria-hidden="true" /> Quer aproveitar o Beecos
                inteiro?
              </DialogTitle>
              <DialogDescription>
                {prestador
                  ? "Seu anúncio já está no ar sem conta. Criando a conta grátis com o mesmo e-mail, ele passa a ser seu e você acompanha tudo de perto."
                  : "Sua vaga já está no ar sem conta. Criando a conta grátis com o mesmo e-mail, ela passa a ser sua e você acompanha tudo de perto."}
              </DialogDescription>
            </DialogHeader>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />{" "}
                {prestador
                  ? "Acompanhar quem se interessar pelo seu serviço"
                  : "Acompanhar quem se interessar pela sua vaga"}
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> Conversar no chat
                e combinar valor e horário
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
                onClick={() => setInviteOpen(false)}
              >
                {prestador ? "Agora não, só o anúncio rápido" : "Agora não, só a vaga rápida"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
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
          {prestador
            ? `Anuncie sem criar conta, sem comprar moedas para liberar contato. O cadastro só acontece se um cliente se interessar e você quiser conversar. O anúncio fica no ar por ${QUICK_POST_DAYS} dias.`
            : `Publique sem criar conta. O cadastro só acontece se um prestador se interessar e você quiser conversar. A vaga fica no ar por ${QUICK_POST_DAYS} dias.`}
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
          onChange={(pick) =>
            setForm((f) => ({
              ...f,
              professionId: pick.professionId,
              other: pick.other,
              serviceId: pick.serviceIds[0] ?? null,
            }))
          }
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
              prestador
                ? "Ex: Faço instalação e manutenção elétrica residencial"
                : "Ex: Preciso de um eletricista para trocar o disjuntor"
            }
            value={form.title}
            maxLength={MAX_QUICK_TITLE}
            onChange={(e) => set("title", e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="qr-city">{prestador ? "Onde você atende?" : "Onde?"}</Label>
          <Input
            id="qr-city"
            required
            placeholder="Ex: Itaquaquecetuba - SP"
            value={form.city}
            maxLength={MAX_QUICK_CITY}
            onChange={(e) => set("city", e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Só a cidade e o estado. Nada de endereço: ele nunca aparece.
          </p>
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
            onChange={(e) => set("email", e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {prestador
              ? "O contato nunca aparece no anúncio. Quando um cliente se interessar, o aviso chega neste e-mail com o link para conversar."
              : "O contato nunca aparece na vaga. Quando um prestador se interessar, o aviso chega neste e-mail com o link para conversar."}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Ao publicar, você aceita os{" "}
          <Link to="/termos" target="_blank" className="font-bold underline">
            Termos de uso
          </Link>{" "}
          e a{" "}
          <Link to="/privacidade" target="_blank" className="font-bold underline">
            Política de privacidade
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
    </form>
  );
}
