import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, ChevronDown, Crown, Lock, X } from "lucide-react";
import { maxPhotos, photoError, photosLeft, photoUrl } from "@/lib/post-photos";
import { Link } from "@tanstack/react-router";
import { PostCard } from "@/components/PostCard";
import {
  FREE_PHOTOS_PER_POST,
  PREMIUM_PHOTOS_PER_POST,
  PREMIUM_PRICE,
  URGENT_PRICE,
} from "@/lib/plans";
import { COVER_BG, COVER_COLORS, coverVars, LOOK_ICONS, resolveCover } from "@/lib/post-look";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CatalogPicker } from "@/components/CatalogPicker";
import type { Catalog } from "@/lib/catalog";
import { GeoError, formatCep, isValidCep, lookupCep } from "@/lib/geo";
import { clampVacancies, MAX_DESCRIPTION, MAX_TITLE, type PostDraft } from "@/lib/post-form";

/** Os campos de uma vaga ou anúncio, iguais ao publicar e ao editar. */
export function PostFormFields({
  draft,
  onChange,
  catalog,
  idPrefix,
  minVacancies = 1,
  lookup = lookupCep,
  premium = false,
  moreOptions,
  startMoreOpen = false,
  errors,
  catalogError = false,
  onRetryCatalog,
}: {
  draft: PostDraft;
  onChange: (next: PostDraft) => void;
  catalog: Catalog | undefined;
  idPrefix: string;
  /** Vagas já ocupadas: o número de vagas não pode ficar abaixo disso. */
  minVacancies?: number;
  lookup?: typeof lookupCep;
  /** Premium destaca a vaga na lista e mostra mais fotos. */
  premium?: boolean;
  /** Campos extras da tela de publicar (prazo, canal), dentro de "Mais opções". */
  moreOptions?: React.ReactNode;
  /** Abre "Mais opções" de cara (ex.: canal já escolhido pelo link). */
  startMoreOpen?: boolean;
  /** Erros de validação por campo, mostrados embaixo do campo (a tela foca no primeiro). */
  errors?: Partial<Record<"title" | "profession" | "cep" | "vacancies", string>>;
  /** A lista de profissões falhou ao carregar: mostra "tentar de novo" no seletor. */
  catalogError?: boolean;
  onRetryCatalog?: (() => void) | undefined;
}) {
  const job = draft.kind === "job";
  // "Mais opções" já abre se algo de lá veio preenchido (editar, rascunho salvo)
  const [moreOpen, setMoreOpen] = useState(
    () =>
      startMoreOpen ||
      draft.vacancies > 1 ||
      !!draft.look.coverColor ||
      !!draft.look.icon ||
      draft.look.urgent ||
      draft.look.negotiable ||
      draft.look.highlight,
  );

  async function findPlace() {
    if (!isValidCep(draft.cep) || draft.place) return;
    try {
      const place = await lookup(draft.cep);
      onChange({ ...draft, place, city: `${place.city} - ${place.state}` });
    } catch (err) {
      toast.error(err instanceof GeoError ? err.message : "Não foi possível buscar o CEP.");
    }
  }

  const look = draft.look;
  const setLook = (patch: Partial<typeof look>) =>
    onChange({ ...draft, look: { ...look, ...patch } });
  const profession = draft.pick.professionId
    ? catalog?.professions.get(draft.pick.professionId)
    : undefined;
  const service = draft.pick.serviceIds[0]
    ? catalog?.services.get(draft.pick.serviceIds[0])
    : undefined;
  const chosenCover = resolveCover(look.coverColor, profession?.name);
  const photos = draft.photos;
  const photoInput = useRef<HTMLInputElement>(null);
  const addedUrls = useMemo(() => photos.added.map((f) => URL.createObjectURL(f)), [photos.added]);
  useEffect(() => () => addedUrls.forEach((u) => URL.revokeObjectURL(u)), [addedUrls]);
  const keptUrls = photos.kept.map((p) => photoUrl(p.path));
  const photoLimit = maxPhotos(premium);
  const left = photosLeft(photos.kept.length, photos.added.length, premium);
  function pickPhotos(list: FileList | null) {
    const files = Array.from(list ?? []);
    const ok: File[] = [];
    for (const f of files) {
      const problem = photoError(f);
      if (problem) toast.error(problem);
      else ok.push(f);
    }
    if (ok.length > left)
      toast.error(
        premium
          ? `Cabem até ${photoLimit} fotos por anúncio.`
          : `No plano Grátis cabem ${photoLimit} fotos. No Premium, até ${PREMIUM_PHOTOS_PER_POST}.`,
      );
    const take = ok.slice(0, left);
    if (take.length)
      onChange({ ...draft, photos: { ...photos, added: [...photos.added, ...take] } });
  }
  const sw =
    "h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 ";

  return (
    <>
      <h2 className="text-lg font-extrabold">
        {job ? "O que você precisa?" : "O que você oferece?"}
      </h2>
      <CatalogPicker
        catalog={catalog}
        value={draft.pick}
        onChange={(pick) => onChange({ ...draft, pick })}
        multipleServices={false}
        professionLabel={job ? "Que profissional?" : "Sua profissão"}
        servicesLabel="Qual serviço?"
        {...(errors?.profession ? { error: errors.profession } : {})}
        catalogError={catalogError}
        onRetryCatalog={onRetryCatalog}
        inputId={`${idPrefix}-profession`}
      />
      <div className="space-y-1">
        <Label htmlFor={`${idPrefix}-title`}>Resuma em uma frase</Label>
        <Input
          id={`${idPrefix}-title`}
          required
          placeholder={
            job ? "Ex: Preciso de ajudante para mudança" : "Ex: Pedreiro disponível esta semana"
          }
          value={draft.title}
          maxLength={MAX_TITLE}
          aria-invalid={!!errors?.title}
          aria-describedby={errors?.title ? `${idPrefix}-title-error` : undefined}
          onChange={(e) => onChange({ ...draft, title: e.target.value })}
        />
        {errors?.title && (
          <p
            id={`${idPrefix}-title-error`}
            role="alert"
            className="text-xs font-semibold text-destructive"
          >
            {errors.title}
          </p>
        )}
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${idPrefix}-description`}>
          Detalhes{" "}
          <span className="font-normal text-muted-foreground">(opcional, mas ajuda a fechar)</span>
        </Label>
        <Textarea
          id={`${idPrefix}-description`}
          placeholder={
            job
              ? "Ex: trocar o chuveiro do banheiro. Já tenho o chuveiro novo. Pode ser sábado de manhã."
              : "Ex: faço pintura de casa e apartamento, com material meu ou do cliente. Atendo a região e dou garantia."
          }
          value={draft.description}
          maxLength={MAX_DESCRIPTION}
          rows={3}
          onChange={(e) => onChange({ ...draft, description: e.target.value })}
        />
        <p className="-mt-2 text-right text-xs text-muted-foreground" aria-live="polite">
          {draft.description.length}/{MAX_DESCRIPTION}
        </p>
      </div>
      <h2 className="pt-2 text-lg font-extrabold">Onde?</h2>
      <div className="space-y-1">
        <Label htmlFor={`${idPrefix}-cep`}>{job ? "CEP do serviço" : "Seu CEP (opcional)"}</Label>
        <Input
          id={`${idPrefix}-cep`}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          value={draft.cep}
          aria-invalid={!!errors?.cep}
          aria-describedby={errors?.cep ? `${idPrefix}-cep-error` : undefined}
          onChange={(e) => onChange({ ...draft, cep: formatCep(e.target.value), place: null })}
          onBlur={findPlace}
        />
        {errors?.cep && (
          <p
            id={`${idPrefix}-cep-error`}
            role="alert"
            className="text-xs font-semibold text-destructive"
          >
            {errors.cep}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          {draft.place ? `${draft.place.city} - ${draft.place.state}. ` : ""}O CEP não aparece: só
          mede a distância.
        </p>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${idPrefix}-city`}>Cidade</Label>
        <Input
          id={`${idPrefix}-city`}
          placeholder="Ex: Itaquaquecetuba - SP"
          value={draft.city}
          onChange={(e) => onChange({ ...draft, city: e.target.value })}
        />
      </div>
      <h2 className="pt-2 text-lg font-extrabold">
        {job ? "Quanto paga?" : "Quanto cobra?"}{" "}
        <span className="text-sm font-semibold text-muted-foreground">(pode deixar vazio)</span>
      </h2>
      <Input
        aria-label={job ? "Quanto paga" : "Quanto cobra"}
        placeholder="Ex: R$ 150/dia ou a combinar"
        value={draft.price}
        onChange={(e) => onChange({ ...draft, price: e.target.value })}
      />
      <fieldset className="space-y-2">
        <legend className="mb-1.5 flex items-center gap-1.5 text-sm font-bold">
          <Camera className="h-4 w-4" aria-hidden="true" />
          Fotos do serviço{" "}
          <span className="font-normal text-muted-foreground">
            · {premium ? "Premium" : "Grátis"} · até {photoLimit}
          </span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {photos.kept.map((p, i) => (
            <Thumb
              key={p.id}
              url={keptUrls[i]!}
              label={`Tirar a foto ${i + 1}`}
              onRemove={() =>
                onChange({
                  ...draft,
                  photos: {
                    ...photos,
                    kept: photos.kept.filter((x) => x.id !== p.id),
                    removed: [...photos.removed, p],
                  },
                })
              }
            />
          ))}
          {photos.added.map((f, i) => (
            <Thumb
              key={addedUrls[i]}
              url={addedUrls[i]!}
              label={`Tirar a foto nova ${i + 1}`}
              onRemove={() =>
                onChange({
                  ...draft,
                  photos: { ...photos, added: photos.added.filter((x) => x !== f) },
                })
              }
            />
          ))}
          {left > 0 && (
            <button
              type="button"
              onClick={() => photoInput.current?.click()}
              className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-foreground/50 text-xs font-bold hover:bg-foreground/[0.05]"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
              Adicionar
            </button>
          )}
          {!premium &&
            Array.from(
              {
                length: Math.max(
                  0,
                  FREE_PHOTOS_PER_POST -
                    photos.kept.length -
                    photos.added.length -
                    (left > 0 ? 1 : 0),
                ),
              },
              (_, i) => (
                <span
                  key={`photo-placeholder-${i}`}
                  aria-hidden="true"
                  className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-foreground/25 bg-muted/50 text-[11px] font-semibold text-muted-foreground"
                >
                  <Camera className="h-5 w-5" />
                  Foto
                </span>
              ),
            )}
          {!premium && (
            <Link
              to="/plano"
              aria-label={`Seja Premium e mostre até ${PREMIUM_PHOTOS_PER_POST} fotos do seu trabalho`}
              className="flex h-20 w-20 flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-foreground bg-primary p-1.5 text-center text-primary-foreground transition-transform active:scale-[0.98]"
            >
              <Crown className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-extrabold leading-tight">
                Seja Premium e mostre mais
              </span>
              <span className="text-[10px] font-semibold leading-tight">
                até {PREMIUM_PHOTOS_PER_POST} fotos · {PREMIUM_PRICE}
              </span>
            </Link>
          )}
        </div>
        <input
          ref={photoInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          aria-label="Escolher fotos"
          onChange={(e) => {
            pickPhotos(e.target.files);
            e.target.value = "";
          }}
        />
        <p className="text-xs text-muted-foreground">Sem endereço, rosto ou documento na foto.</p>
      </fieldset>

      <details
        className="group"
        open={moreOpen}
        onToggle={(e) => setMoreOpen(e.currentTarget.open)}
      >
        <summary className="flex cursor-pointer list-none items-center justify-center gap-1 py-2 text-sm font-bold underline [&::-webkit-details-marker]:hidden">
          Mais opções
          <span className="font-semibold text-muted-foreground no-underline">
            ({job ? "prazo, urgência, " : ""}capa e selos)
          </span>
          <ChevronDown
            className="h-4 w-4 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="space-y-4 pt-2">
          {job && (
            <div>
              <Label htmlFor={`${idPrefix}-vacancies`}>Quantas pessoas você precisa?</Label>
              <Input
                id={`${idPrefix}-vacancies`}
                type="number"
                inputMode="numeric"
                min={Math.max(1, minVacancies)}
                max={20}
                value={draft.vacancies}
                aria-invalid={!!errors?.vacancies}
                aria-describedby={errors?.vacancies ? `${idPrefix}-vacancies-error` : undefined}
                onChange={(e) =>
                  onChange({ ...draft, vacancies: clampVacancies(Number(e.target.value)) })
                }
              />
              {errors?.vacancies && (
                <p
                  id={`${idPrefix}-vacancies-error`}
                  role="alert"
                  className="mt-1 text-xs font-semibold text-destructive"
                >
                  {errors.vacancies}
                </p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Você escolhe quem fica com cada vaga.
                {minVacancies > 0 && ` Já ocupadas: ${minVacancies}.`}
              </p>
            </div>
          )}
          {moreOptions}
          <section
            className="space-y-4 rounded-xl border-2 border-foreground/15 bg-muted/40 p-3"
            aria-label="Personalizar a vaga"
          >
            <h3 className="text-base font-extrabold">
              Capa e selos {job ? "da vaga" : "do anúncio"}
            </h3>
            <div className="pointer-events-none select-none" aria-hidden="true">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Prévia
              </p>
              <PostCard
                post={{
                  id: "preview",
                  kind: draft.kind,
                  title: draft.title || (job ? "Título da vaga" : "Título do anúncio"),
                  description: draft.description,
                  city: draft.city,
                  price: draft.price,
                  created_at: new Date().toISOString(),
                  user_id: "preview",
                  vacancies: draft.vacancies,
                  premium,
                  cover_color: look.coverColor,
                  cover_icon: look.icon,
                  urgent: job && look.urgent,
                  negotiable: job && look.negotiable,
                  highlight: look.highlight,
                  professions: profession ? { name: profession.name } : null,
                  services: service ? { name: service.name } : null,
                  profiles: null,
                }}
                photoUrls={[...keptUrls, ...addedUrls]}
              />
            </div>
            <fieldset>
              <legend className="mb-1.5 text-sm font-bold">
                Cor da capa <span className="font-normal text-muted-foreground">· Grátis</span>
              </legend>
              <div className="flex flex-wrap gap-2.5">
                {COVER_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Cor ${c}`}
                    aria-pressed={chosenCover === c}
                    onClick={() => setLook({ coverColor: c })}
                    className={
                      COVER_BG +
                      " " +
                      sw +
                      (chosenCover === c
                        ? "border-foreground shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--foreground)]"
                        : "border-foreground/30")
                    }
                    style={coverVars(c)}
                  />
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1.5 text-sm font-bold">
                Ícone{" "}
                <span className="font-normal text-muted-foreground">
                  · Grátis · padrão: o da profissão
                </span>
              </legend>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={look.icon === null}
                  onClick={() => setLook({ icon: null })}
                  className={
                    "rounded-lg border-2 px-2.5 py-1.5 text-xs font-bold " +
                    (look.icon === null ? "border-foreground bg-primary" : "border-foreground/30")
                  }
                >
                  Padrão
                </button>
                {LOOK_ICONS.map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={label}
                    aria-pressed={look.icon === key}
                    onClick={() => setLook({ icon: key })}
                    className={
                      "flex h-9 w-9 items-center justify-center rounded-lg border-2 " +
                      (look.icon === key ? "border-foreground bg-primary" : "border-foreground/30")
                    }
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-sm font-bold">Selos</legend>
              {job && (
                <>
                  <LookToggle
                    label="Urgente"
                    hint={
                      premium
                        ? "Incluído no Premium"
                        : look.urgent
                          ? "Já pago nesta vaga"
                          : `${URGENT_PRICE} por vaga · pague na vaga publicada`
                    }
                    {...(premium || look.urgent
                      ? {}
                      : { icon: <Lock className="h-4 w-4" aria-hidden="true" /> })}
                    checked={look.urgent}
                    disabled={!premium}
                    onChange={(v) => setLook({ urgent: v })}
                  />
                  <LookToggle
                    label="Combinar valor"
                    hint="Grátis · no lugar do preço"
                    checked={look.negotiable}
                    onChange={(v) => setLook({ negotiable: v })}
                  />
                </>
              )}
              <LookToggle
                label="Destaque na lista"
                hint={
                  premium ? "Sua vaga aparece destacada na lista" : "Apareça destacado na lista"
                }
                icon={
                  premium ? (
                    <Crown className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  )
                }
                checked={premium && look.highlight}
                disabled={!premium}
                onChange={(v) => setLook({ highlight: v })}
              />
              {!premium && (
                <p className="text-xs text-muted-foreground">
                  No Premium, seu anúncio fica destacado na lista e o selo Urgente vem incluído. Sem
                  Premium, o Urgente custa {URGENT_PRICE} por vaga: publique e toque em “Colocar
                  selo Urgente”.{" "}
                  <Link to="/plano" className="font-bold underline">
                    Conhecer o Premium
                  </Link>
                </p>
              )}
            </fieldset>
          </section>
        </div>
      </details>
    </>
  );
}

function Thumb({ url, label, onRemove }: { url: string; label: string; onRemove: () => void }) {
  return (
    <span className="relative h-20 w-20 overflow-hidden rounded-lg border-2 border-foreground bg-muted">
      <img src={url} alt="" className="h-full w-full object-cover" />
      <button
        type="button"
        aria-label={label}
        onClick={onRemove}
        className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1B1D23] text-white">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </button>
    </span>
  );
}

function LookToggle({
  label,
  hint,
  checked,
  onChange,
  disabled = false,
  icon,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <label
      className={
        "flex items-center justify-between gap-3 rounded-lg border-2 border-foreground/15 bg-card px-3 py-2 " +
        (disabled ? "opacity-60" : "cursor-pointer")
      }
    >
      <span className="flex items-center gap-2 text-sm font-semibold">
        {icon}
        {label}
        <span className="text-xs font-normal text-muted-foreground">· {hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="h-5 w-5 accent-[var(--primary)]"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
