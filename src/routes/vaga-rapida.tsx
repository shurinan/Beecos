import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Copy, Link2, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CatalogPicker } from "@/components/CatalogPicker";
import { useCatalog } from "@/lib/catalog";
import { useAuth } from "@/lib/auth";
import { peekAttribution } from "@/lib/attribution";
import {
  CLAIM_DAYS,
  QUICK_POST_DAYS,
  MAX_QUICK_CITY,
  MAX_QUICK_DESCRIPTION,
  MAX_QUICK_PRICE,
  MAX_QUICK_TITLE,
  createQuickPost,
  quickClaimUrl,
  quickPostError,
  quickPostRpcError,
  type QuickPostCreated,
  type QuickPostForm,
} from "@/lib/quick-post";
import { postParams } from "@/lib/urls";

export const Route = createFileRoute("/vaga-rapida")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Vaga rápida — Beecos" },
      {
        name: "description",
        content: "Publique uma vaga sem criar conta. Só o que precisa, a cidade e um contato.",
      },
    ],
  }),
  component: QuickPostPage,
});

const EMPTY_FORM: QuickPostForm = {
  title: "",
  description: "",
  city: "",
  price: "",
  email: "",
  phone: "",
  professionId: null,
  serviceId: null,
  other: false,
};

/** Publicar uma vaga sem conta: só o que precisa, a cidade e um contato. */
function QuickPostPage() {
  const { userId } = useAuth();
  const { data: catalog } = useCatalog();
  const [form, setForm] = useState<QuickPostForm>(EMPTY_FORM);
  // campo isca contra robôs: fica escondido; se vier preenchido, o banco recusa
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<QuickPostCreated | null>(null);
  const [postLink, setPostLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const set = <K extends keyof QuickPostForm>(k: K, v: QuickPostForm[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    const problem = quickPostError(form);
    if (problem) return void toast.error(problem);
    setBusy(true);
    try {
      const row = await createQuickPost(
        { ...form, phone: form.phone, email: form.email },
        peekAttribution(),
        honeypot,
      );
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
      toast.success("Sua vaga está no ar!");
    } catch (err) {
      toast.error(quickPostRpcError(err) ?? "Não foi possível publicar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  if (userId) {
    return (
      <div className="block-card mx-auto max-w-md space-y-3 p-6 text-center">
        <h1 className="text-2xl">Você já tem conta</h1>
        <p className="text-sm text-muted-foreground">
          A vaga rápida é para quem ainda não tem conta. Com a sua conta, publique uma vaga normal:
          você recebe os avisos, vê os interessados e conversa direto.
        </p>
        <Button asChild size="lg" className="w-full">
          <Link to="/publicar" search={{ tipo: "contratar" }}>
            Publicar uma vaga
          </Link>
        </Button>
      </div>
    );
  }

  if (created) {
    const claimUrl = `${window.location.origin}${quickClaimUrl(created.token)}`;
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="block-card space-y-3 p-6 text-center">
          <h1 className="text-2xl">Sua vaga está no ar!</h1>
          <p className="text-sm text-muted-foreground">
            Ela fica no ar por {QUICK_POST_DAYS} dias. Quando um prestador se interessar, você
            recebe um e-mail com o link para criar sua conta e conversar.
          </p>
          {postLink && (
            <Button asChild size="lg" className="w-full">
              <Link to={postLink}>Ver minha vaga</Link>
            </Button>
          )}
        </div>
        <div className="block-card space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-lg">
            <Link2 className="h-5 w-5" aria-hidden="true" /> Guarde este link
          </h2>
          <p className="text-sm text-muted-foreground">
            Ele é a sua chave para assumir a vaga e conversar com quem se interessar (vale{" "}
            {CLAIM_DAYS} dias; cada e-mail de interesse traz um link novo).
          </p>
          <div className="flex gap-2">
            <Input readOnly value={claimUrl} aria-label="Link para assumir a vaga" />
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
          {form.email.trim() === "" && (
            <p className="text-sm font-semibold">
              Você informou só o WhatsApp: guarde bem este link, pois é o único jeito de assumir a
              vaga — sem e-mail, não há como te avisar quando alguém se interessar.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={publish} className="mx-auto max-w-md space-y-4" noValidate>
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-3xl">
          <Zap className="h-7 w-7" aria-hidden="true" /> Vaga rápida
        </h1>
        <p className="text-sm text-muted-foreground">
          Publique sem criar conta. O cadastro só acontece se um prestador se interessar e você
          quiser conversar. A vaga fica no ar por {QUICK_POST_DAYS} dias.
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
          professionLabel="Que profissional você procura?"
          servicesLabel="Qual serviço?"
        />
        <div className="space-y-1">
          <Label htmlFor="qr-title">O que você precisa</Label>
          <Input
            id="qr-title"
            required
            placeholder="Ex: Preciso de um eletricista para trocar o disjuntor"
            value={form.title}
            maxLength={MAX_QUICK_TITLE}
            onChange={(e) => set("title", e.target.value)}
          />
        </div>
        <Textarea
          aria-label="Detalhes (opcional)"
          placeholder="Detalhes (opcional): o que precisa, quando, como é o local…"
          value={form.description}
          maxLength={MAX_QUICK_DESCRIPTION}
          rows={4}
          onChange={(e) => set("description", e.target.value)}
        />
        <p className="-mt-2 text-right text-xs text-muted-foreground" aria-live="polite">
          {form.description.length}/{MAX_QUICK_DESCRIPTION}
        </p>
        <div className="space-y-1">
          <Label htmlFor="qr-city">Cidade</Label>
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
          <Label htmlFor="qr-price">Preço / orçamento (opcional)</Label>
          <Input
            id="qr-price"
            placeholder="Ex: R$150 — vazio fica “A combinar”"
            value={form.price}
            maxLength={MAX_QUICK_PRICE}
            onChange={(e) => set("price", e.target.value)}
          />
        </div>
      </div>
      <div className="block-card space-y-3 p-5">
        <h2 className="text-lg">Onde te avisamos?</h2>
        <p className="text-sm text-muted-foreground">
          O contato nunca aparece na vaga. O aviso de interesse chega por e-mail — sem e-mail, você
          não saberá quando alguém se interessar.
        </p>
        <div className="space-y-1">
          <Label htmlFor="qr-whats">WhatsApp</Label>
          <Input
            id="qr-whats"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 98765-4321"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="qr-email">E-mail</Label>
          <Input
            id="qr-email"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Pelo menos um dos dois. Ao publicar, você aceita os{" "}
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
        Publicar vaga rápida
      </Button>
    </form>
  );
}
