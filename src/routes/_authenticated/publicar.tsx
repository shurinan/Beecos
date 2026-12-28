import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { reportConversion } from "@/lib/google-ads";
import { markJustPublished } from "@/lib/social";
import { publicCity } from "@/lib/location";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Briefcase, Crown, HardHat } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PostFormFields } from "@/components/PostFormFields";
import { EMPTY_DRAFT, draftColumns, draftError, type PostDraft } from "@/lib/post-form";
import { useCatalog } from "@/lib/catalog";
import { GeoError, formatCep, isValidCep, lookupCep, useWorkArea } from "@/lib/geo";
import { BLOCKED_TEXT_MESSAGE, isBlockedTextError } from "@/lib/chat";
import {
  FREE_JOBS_PER_MONTH,
  PREMIUM_PRICE,
  currentMonthName,
  getPlanUsage,
  limitMessage,
  planLimitKind,
} from "@/lib/plans";
import { openPremiumLimit } from "@/lib/premium-limit";
import { CheckoutButton } from "@/components/CheckoutButton";
import { postParams } from "@/lib/urls";
import { syncPhotos } from "@/lib/post-photos";
import { PlanUsageCard } from "@/components/PlanUsageCard";
import { PushInvite } from "@/components/PushToggle";
import { pushInviteDismissed } from "@/lib/push-invite";
import { getPushState } from "@/lib/push";
import {
  clearPublishDraft,
  isEmptyPublishDraft,
  loadPublishDraft,
  savePublishDraft,
} from "@/lib/publish-draft";
import {
  DEADLINES,
  channelErrorMessage,
  expiresAt,
  useMyChannels,
  type Deadline,
} from "@/lib/channels";

type Tipo = "contratar" | "trabalhar";

export const Route = createFileRoute("/_authenticated/publicar")({
  staticData: { sitemap: false },
  validateSearch: (q: Record<string, unknown>): { tipo: Tipo; canal?: string | undefined } => ({
    tipo: q["tipo"] === "trabalhar" ? "trabalhar" : "contratar",
    canal: typeof q["canal"] === "string" ? q["canal"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Publicar — Beecos" },
      {
        name: "description",
        content: "Publique o que você precisa ou o trabalho que você oferece.",
      },
    ],
  }),
  component: Publicar,
});

const OPTIONS = [
  {
    tipo: "contratar" as const,
    kind: "job" as const,
    Icon: Briefcase,
    label: "Quero contratar",
    hint: "Ex.: preciso de um eletricista em casa",
  },
  {
    tipo: "trabalhar" as const,
    kind: "available" as const,
    Icon: HardHat,
    label: "Divulgar meu serviço",
    hint: "Ex.: sou eletricista e quero clientes",
  },
];

type FieldErrors = Partial<Record<"title" | "profession" | "cep" | "vacancies", string>>;

/** Erros por campo, na ordem visual da tela (profissão, título, CEP), para marcar e focar. */
function fieldErrors(d: PostDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (!d.pick.professionId && !d.pick.other) {
    errors.profession = 'Escolha a profissão, ou "Outro" se ela não estiver na lista.';
  }
  if (!d.title.trim()) errors.title = "Escreva o título.";
  if (d.kind === "job" && !d.place && !isValidCep(d.cep)) {
    errors.cep = "Informe o CEP de onde o serviço será feito.";
  } else if (d.cep.trim() !== "" && !isValidCep(d.cep)) {
    errors.cep = "O CEP tem 8 números.";
  }
  return errors;
}

// Rascunho guardado na memória da aba: ir assinar o Premium (ou ver os planos)
// e voltar não apaga o que a pessoa já preencheu, fotos incluídas.
let savedPublishDraft: {
  userId: string;
  draft: PostDraft;
  channelId: string;
  days: Deadline;
  daysTouched: boolean;
} | null = null;

/** Tela só para publicar: a pessoa escolhe se quer contratar ou trabalhar e preenche. */
function Publicar() {
  const { userId } = Route.useRouteContext();
  const { tipo, canal } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: catalog, isError: catalogError, refetch: refetchCatalog } = useCatalog();
  const { data: workArea } = useWorkArea(userId);
  const { data: usage } = useQuery({
    queryKey: ["plan", userId],
    queryFn: () => getPlanUsage(userId),
  });
  const { data: myCity } = useQuery({
    queryKey: ["my-city", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("city")
        .eq("id", userId)
        .maybeSingle();
      // CEP ou endereço antigo do perfil não vira cidade do anúncio
      return publicCity(data?.city);
    },
  });
  const kind = tipo === "trabalhar" ? "available" : "job";
  const { data: allMyChannels } = useMyChannels(userId);
  // canal de quem perdeu o Premium fica inativo e não recebe vagas
  const myChannels = usage?.premium ? allMyChannels : [];
  const saved = savedPublishDraft?.userId === userId ? savedPublishDraft : null;
  const [channelId, setChannelId] = useState<string>(canal ?? saved?.channelId ?? "");
  const [days, setDays] = useState<Deadline>(saved?.days ?? 30);
  const [daysTouched, setDaysTouched] = useState(saved?.daysTouched ?? false);
  const chosenChannel = myChannels?.find((c) => c.id === channelId);
  // o prazo padrão do canal vale até a pessoa escolher outro
  const effectiveDays: Deadline = (
    !daysTouched && chosenChannel
      ? (DEADLINES.find((d) => d.days === chosenChannel.default_days)?.days ?? 30)
      : days
  ) as Deadline;
  const [draft, setDraft] = useState<PostDraft>(
    saved ? { ...saved.draft, kind } : { ...EMPTY_DRAFT, kind },
  );
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [restored, setRestored] = useState<{ hadPhotos: boolean } | null>(null);
  // publicado com convite de avisos pendente: mostra o sucesso aqui antes de ir à publicação
  const [published, setPublished] = useState<{ profissao: string; codigo: string } | null>(null);
  const restoredOnce = useRef(false);

  useEffect(() => setDraft((d) => ({ ...d, kind })), [kind]);
  useEffect(() => {
    savedPublishDraft = { userId, draft, channelId, days, daysTouched };
    // e também neste aparelho: recarregar ou voltar depois não apaga o rascunho
    // (só depois da tentativa de restaurar, para não apagar o guardado ao abrir)
    if (restoredOnce.current) {
      savePublishDraft(userId, { draft, channelId, days, daysTouched, hadPhotos: false });
    }
  }, [userId, draft, channelId, days, daysTouched]);
  // restaura o rascunho deste aparelho uma vez, se a tela abriu vazia
  useEffect(() => {
    if (restoredOnce.current) return;
    restoredOnce.current = true;
    if (saved) return;
    const local = loadPublishDraft(userId);
    if (!local || isEmptyPublishDraft(local.draft)) return;
    setDraft({ ...local.draft, kind });
    if (local.channelId && !canal) setChannelId(local.channelId);
    setDays(local.days);
    setDaysTouched(local.daysTouched);
    setRestored({ hadPhotos: local.hadPhotos });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  // começa com a cidade do perfil e o CEP de onde a pessoa atua (dá para trocar)
  useEffect(() => {
    if (myCity) setDraft((d) => ({ ...d, city: d.city || myCity }));
  }, [myCity]);
  useEffect(() => {
    if (workArea) setDraft((d) => ({ ...d, cep: d.cep || formatCep(workArea.postal_code) }));
  }, [workArea]);

  function changeDraft(next: PostDraft) {
    setDraft(next);
    if (Object.keys(errors).length) setErrors(fieldErrors(next));
  }

  const jobsLimitReached =
    kind === "job" && !!usage && !usage.premium && usage.jobs >= FREE_JOBS_PER_MONTH;

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (jobsLimitReached) {
      openPremiumLimit("jobs");
      return;
    }
    const found = fieldErrors(draft);
    const problem = draftError(draft);
    if (problem) {
      setErrors(found);
      const first = (["profession", "title", "cep", "vacancies"] as const).find((f) => found[f]);
      if (first) {
        document.getElementById(`new-post-${first}`)?.focus({ preventScroll: false });
      } else {
        toast.error(problem);
      }
      return;
    }
    setErrors({});
    setBusy(true);
    let place = draft.place;
    if (!place && isValidCep(draft.cep)) {
      try {
        place = await lookupCep(draft.cep);
      } catch (err) {
        setBusy(false);
        setErrors({
          cep: err instanceof GeoError ? err.message : "Não foi possível buscar o CEP.",
        });
        document.getElementById("new-post-cep")?.focus();
        return;
      }
    }
    const { data: created, error } = await supabase
      .from("posts")
      // slug é gerado pelo trigger posts_slug no banco; o valor vazio é substituído
      .insert({
        ...draftColumns(draft),
        kind: draft.kind,
        user_id: userId,
        slug: "",
        ...(draft.kind === "job"
          ? { expires_at: expiresAt(effectiveDays), channel_id: channelId || null }
          : {}),
      })
      .select("id, slug, professions(slug)")
      .single();
    if (error || !created) {
      setBusy(false);
      if (planLimitKind(error) === "jobs" && openPremiumLimit("jobs")) return;
      return void toast.error(
        error && isBlockedTextError(error)
          ? BLOCKED_TEXT_MESSAGE
          : ((error && (limitMessage(error) ?? channelErrorMessage(error))) ??
              "Não foi possível publicar. Tente de novo."),
      );
    }
    if (place) {
      const loc = await supabase
        .from("post_locations")
        .insert({ post_id: created.id, postal_code: place.cep, lat: place.lat, lng: place.lng });
      if (loc.error)
        toast.error(
          "Publicado, mas não foi possível guardar o CEP. Edite a publicação para tentar de novo.",
        );
    }
    if (draft.photos.added.length) {
      const failed = await syncPhotos({
        userId,
        postId: created.id,
        add: draft.photos.added,
        remove: [],
        startSort: 0,
      });
      if (failed)
        toast.error(
          `Publicado, mas ${failed} foto(s) não foram enviadas. Edite a vaga para tentar de novo.`,
        );
    }
    savedPublishDraft = null;
    clearPublishDraft(userId);
    setRestored(null);
    setBusy(false);
    toast.success("Publicado!");
    if (kind === "job" && usage && !usage.premium && usage.jobs === FREE_JOBS_PER_MONTH - 1) {
      toast.info(
        `Essa foi sua última vaga grátis de ${currentMonthName()}. As vagas voltam dia 1º; no Premium, sem limite.`,
      );
    }
    void reportConversion("post");
    void qc.invalidateQueries();
    const params = postParams({ slug: created.slug, professions: created.professions ?? null });
    // momento de valor: se os avisos estão desligados (e o convite não foi dispensado
    // nem bloqueado), mostra o sucesso com o convite antes de ir à publicação
    const pushState = pushInviteDismissed(userId)
      ? "on"
      : await getPushState().catch(() => "on" as const);
    if (pushState === "off" || pushState === "ios-install") {
      setPublished(params);
      window.scrollTo({ top: 0 });
      return;
    }
    markJustPublished();
    navigate({ to: "/vagas/$profissao/$codigo", params });
  }

  if (published) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl">Publicado!</h1>
        <p className="text-sm text-muted-foreground">
          {kind === "job"
            ? "Quem faz esse serviço perto de você já pode ver e demonstrar interesse."
            : "Quem procura esse serviço já pode te encontrar e chamar no chat."}
        </p>
        <PushInvite text="Ative os avisos para saber na hora quando alguém responder." />
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            markJustPublished();
            navigate({ to: "/vagas/$profissao/$codigo", params: published });
          }}
        >
          Ver minha publicação
        </Button>
        <p className="text-center text-sm font-bold">
          <Link to="/minhas-vagas" search={{ aba: "contratei" }} className="underline">
            Ir para Minhas vagas
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={publish} className="space-y-4" noValidate>
      <h1 className="text-3xl">Publicar</h1>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="O que você quer?">
        {OPTIONS.map(({ tipo: t, Icon, label, hint }) => {
          const on = tipo === t;
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => navigate({ to: "/publicar", search: { tipo: t }, replace: true })}
              className={
                "flex flex-col items-start gap-1 rounded-lg border-2 border-foreground p-3 text-left transition-[background-color,box-shadow] " +
                (on ? "bg-foreground text-background" : "bg-card hover:bg-foreground/[0.07]")
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="font-bold">{label}</span>
              <span className={"text-xs " + (on ? "opacity-80" : "text-muted-foreground")}>
                {hint}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">Você pode fazer os dois com a mesma conta.</p>
      {/* uso do plano antes de bater no limite, não só no bloqueio */}
      <PlanUsageCard usage={usage} />
      {restored && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          Rascunho restaurado deste aparelho.
          {restored.hadPhotos ? " As fotos precisam ser escolhidas de novo." : ""}{" "}
          <button
            type="button"
            className="font-bold text-foreground underline"
            onClick={() => {
              clearPublishDraft(userId);
              savedPublishDraft = null;
              // volta ao começo de verdade: cidade e CEP do perfil, sem canal nem prazo antigos
              setDraft({
                ...EMPTY_DRAFT,
                kind,
                city: myCity || EMPTY_DRAFT.city,
                cep: workArea ? formatCep(workArea.postal_code) : EMPTY_DRAFT.cep,
              });
              setChannelId(canal ?? "");
              setDays(30);
              setDaysTouched(false);
              setRestored(null);
              setErrors({});
            }}
          >
            Começar do zero
          </button>
        </p>
      )}
      {jobsLimitReached && (
        <section
          role="alert"
          className="space-y-3 rounded-xl border-2 border-foreground bg-accent p-4"
        >
          <p className="flex items-start gap-2 font-bold">
            <Crown className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            Você já usou suas {FREE_JOBS_PER_MONTH} vagas grátis de {currentMonthName()}.
          </p>
          <p className="text-sm">
            Elas voltam dia 1º e seu rascunho fica aqui. No Premium, sem limite — {PREMIUM_PRICE},
            cancele quando quiser.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <CheckoutButton kind="premium" className="w-full">
              Assinar Premium
            </CheckoutButton>
            <Button asChild variant="outline" className="w-full">
              <Link to="/plano">Ver planos</Link>
            </Button>
          </div>
        </section>
      )}
      <div className="block-card space-y-3 p-5">
        <PostFormFields
          draft={draft}
          onChange={changeDraft}
          catalog={catalog}
          catalogError={catalogError}
          onRetryCatalog={() => void refetchCatalog()}
          idPrefix="new-post"
          minVacancies={0}
          premium={!!usage?.premium}
          errors={errors}
          startMoreOpen={!!channelId}
          moreOptions={
            kind === "job" ? (
              <>
                <fieldset className="space-y-2">
                  <legend className="font-bold">Prazo da vaga</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {DEADLINES.map((d) => (
                      <button
                        key={d.days}
                        type="button"
                        aria-pressed={effectiveDays === d.days}
                        onClick={() => {
                          setDays(d.days);
                          setDaysTouched(true);
                        }}
                        className={
                          "rounded-full border-2 border-foreground px-3 py-1 text-sm font-semibold " +
                          (effectiveDays === d.days ? "bg-foreground text-background" : "")
                        }
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Depois do prazo, ela sai das listas.
                  </p>
                </fieldset>
                {myChannels && myChannels.length > 0 && (
                  <div className="space-y-1">
                    <label htmlFor="pub-canal" className="font-bold">
                      Canal (opcional)
                    </label>
                    <select
                      id="pub-canal"
                      value={channelId}
                      onChange={(e) => setChannelId(e.target.value)}
                      className="w-full rounded-lg border-2 border-foreground bg-card p-2"
                    >
                      <option value="">Nenhum</option>
                      {myChannels.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-muted-foreground">
                      Quem segue o canal recebe aviso.
                    </p>
                  </div>
                )}
              </>
            ) : undefined
          }
        />
      </div>
      <div className="space-y-2">
        <Button type="submit" className="w-full" size="lg" loading={busy}>
          Publicar grátis
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Leva 1 minuto. Dá para editar depois.
        </p>
      </div>
    </form>
  );
}
