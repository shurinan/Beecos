import { usernameErrorMessage } from "@/lib/username";
import { postGaps } from "@/lib/post-gaps";
import { PrivacyCard } from "@/components/PrivacyCard";
import { timeLeftLabel } from "@/lib/channels";
import { ClosedOffers } from "@/components/ClosedOffers";
import { UserSeal } from "@/components/Seal";
import { VerificationCard } from "@/components/VerificationCard";
import { SECTIONS, SettingsMenu, type Section } from "@/components/SettingsMenu";
import { useIsModerator } from "@/lib/admin";
import { INVITE_GOAL, useReferralStatus } from "@/lib/referrals";
import { postParams, profileParam } from "@/lib/urls";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { takeNewSkillRequest } from "@/lib/tour";
import { toast } from "sonner";
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronRight,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePostStats } from "@/lib/services-hooks";
import { Textarea } from "@/components/ui/textarea";
import { KIND_LABEL, type PostKind } from "@/lib/data";
import {
  MAX_SKILLS,
  SKILL_COLUMNS,
  sortSkills,
  type ProfileSkill,
  type SkillInput,
} from "@/lib/skills";
import { useAuth } from "@/lib/auth";
import { Avatar, SelfDeclared, SkillCard } from "@/components/profile-bits";
import { SkillDialog } from "@/components/SkillDialog";
import { ConfirmButton } from "@/components/ConfirmButton";
import { cancelSubscription } from "@/lib/billing";
import { CheckoutButton } from "@/components/CheckoutButton";
import { ModeratorShortcut } from "@/components/ModeratorShortcut";
import { openPostEditor } from "@/lib/post-editor";
import { removePostPhotoFiles } from "@/lib/post-photos";
import { useCatalog } from "@/lib/catalog";
import { WorkAreaDialog, type WorkAreaInput } from "@/components/WorkAreaDialog";
import { formatCep, useWorkArea } from "@/lib/geo";
import { EditProfileDialog, type ProfileFields } from "@/components/ProfileDialogs";
import { BLOCKED_TEXT_MESSAGE, isBlockedTextError } from "@/lib/chat";
import { addressLines, type ContactAddress } from "@/lib/contact";
import { PREMIUM_PRICE, getPlanUsage } from "@/lib/plans";
import { confirmAction } from "@/lib/confirm";
import { ReferralCard } from "@/components/ReferralCard";
import { PlanUsageCard } from "@/components/PlanUsageCard";
import { ProfileChecklist } from "@/components/ProfileChecklist";

export const Route = createFileRoute("/_authenticated/perfil/")({
  staticData: { sitemap: false },
  validateSearch: (q: Record<string, unknown>): { secao?: Section | undefined } => ({
    secao: SECTIONS.find((s) => s === q["secao"]),
  }),
  head: () => ({
    meta: [
      { title: "Meu perfil — Beecos" },
      { name: "description", content: "Edite seu perfil, habilidades e publicações." },
      { property: "og:title", content: "Meu perfil — Beecos" },
      { property: "og:description", content: "Edite seu perfil, habilidades e publicações." },
    ],
  }),
  component: Painel,
});

function metaJoin(parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(" · ");
}

/** Bloco fechado do perfil: abre um por vez, o resto espera. */
function ProfileBlock({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="block-card overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-14 w-full items-center justify-between gap-3 p-4 text-left"
      >
        <span className="text-lg font-bold">{title}</span>
        <ChevronDown
          className={"h-5 w-5 shrink-0 transition-transform " + (open ? "rotate-180" : "")}
          aria-hidden="true"
        />
      </button>
      {open && <div className="space-y-3 border-t border-foreground/15 p-4">{children}</div>}
    </section>
  );
}

/**
 * Aviso discreto e estático para o dono: anúncio ativo sem foto recebe menos
 * interesse. Dispensável por anúncio; volta só se surgir outro sem foto.
 */
function NoPhotoBanner({
  userId,
  posts,
}: {
  userId: string;
  posts: {
    id: string;
    title: string;
    closed_at: string | null;
    expires_at: string | null;
    post_photos: unknown[];
  }[];
}) {
  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`beecos-sem-foto-dispensado:${userId}`);
      setDismissed(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setDismissed([]);
    }
  }, [userId]);
  const now = Date.now();
  const semFoto = posts.filter(
    (post) =>
      !post.closed_at &&
      (!post.expires_at || new Date(post.expires_at).getTime() > now) &&
      (post.post_photos?.length ?? 0) === 0 &&
      !dismissed.includes(post.id),
  );
  const first = semFoto[0];
  if (!first) return null;
  return (
    <section
      className="flex items-center gap-3 rounded-xl border-2 border-foreground/25 bg-card p-3"
      aria-label="Anúncio sem foto"
    >
      <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm">
        <b>“{first.title}” está sem foto.</b>{" "}
        <span className="text-muted-foreground">
          Anúncio com foto do trabalho recebe mais interesse.
          {semFoto.length > 1 ? ` Outros ${semFoto.length - 1} também estão sem.` : ""}
        </span>
      </p>
      <button
        type="button"
        className="shrink-0 text-sm font-bold underline"
        onClick={() => openPostEditor(first.id)}
      >
        Adicionar foto
      </button>
      <button
        type="button"
        aria-label="Dispensar aviso de foto"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-foreground/[0.07]"
        onClick={() => {
          const next = [...dismissed, ...semFoto.map((post) => post.id)];
          setDismissed(next);
          try {
            localStorage.setItem(`beecos-sem-foto-dispensado:${userId}`, JSON.stringify(next));
          } catch {
            /* sem armazenamento: some só nesta visita */
          }
        }}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
}

function Painel() {
  const { userId } = Route.useRouteContext();
  const { secao } = Route.useSearch();
  const { data: isMod } = useIsModerator();
  // só para o número “3 de 5” no menu do celular
  const { data: referral } = useReferralStatus(userId);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data, isError, refetch } = useQuery({
    queryKey: ["me", userId],
    queryFn: async () => {
      const [p, phoneRows, addressRows, skillRows, posts] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase
          .from("contact_phones")
          .select("number, kind, methods")
          .eq("user_id", userId)
          .order("created_at"),
        supabase
          .from("contact_addresses")
          .select("kind, recipient, care_of, street, neighborhood, city, state, postal_code")
          .eq("user_id", userId)
          .eq("kind", "physical")
          .maybeSingle(),
        supabase.from("profile_skills").select(SKILL_COLUMNS).eq("user_id", userId),
        supabase
          .from("posts")
          .select("*, professions(slug), post_photos(id, path, sort)")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
      ]);
      const error =
        p.error ?? phoneRows.error ?? addressRows.error ?? skillRows.error ?? posts.error;
      if (error) throw error;
      return {
        profile: p.data,
        phone:
          (phoneRows.data ?? []).find((x) => x.kind === "mobile")?.number ??
          phoneRows.data?.[0]?.number ??
          "",
        hasWhatsapp: (phoneRows.data ?? []).some((x) => (x.methods ?? []).includes("whatsapp")),
        address: addressRows.data as Omit<ContactAddress, "id"> | null,
        skills: sortSkills((skillRows.data ?? []) as ProfileSkill[]),
        posts: posts.data ?? [],
      };
    },
  });
  const { data: located } = useQuery({
    queryKey: ["my-post-locations", userId, data?.posts.map((p) => p.id).join(",")],
    enabled: !!data && data.posts.length > 0,
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("post_locations")
        .select("post_id")
        .in(
          "post_id",
          (data?.posts ?? []).map((p) => p.id),
        );
      if (error) throw error;
      return new Set((rows ?? []).map((r) => r.post_id));
    },
  });
  const { data: usage } = useQuery({
    queryKey: ["plan", userId],
    queryFn: () => getPlanUsage(userId),
  });

  const { session } = useAuth();
  const email = session?.user.email ?? "";
  const [dialog, setDialog] = useState<"profile" | null>(null);
  const [skillDialog, setSkillDialog] = useState<{ open: boolean; initial: ProfileSkill | null }>({
    open: false,
    initial: null,
  });
  // chegou pelo "Cadastrar minha habilidade" do tutorial: já abre a janela
  useEffect(() => {
    if (data && takeNewSkillRequest()) setSkillDialog({ open: true, initial: null });
  }, [data]);
  const slots = usePostStats(data?.posts.map((p) => p.id));
  const { data: catalog, isError: catalogError, refetch: refetchCatalog } = useCatalog();
  const { data: workArea } = useWorkArea(userId);
  const [areaOpen, setAreaOpen] = useState(false);
  // perfil simples: um bloco aberto por vez; menu do celular com "mais opções" fechado
  const [openBlock, setOpenBlock] = useState<"contato" | "area" | "verificacao" | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const toggleBlock = (b: "contato" | "area" | "verificacao") =>
    setOpenBlock((cur) => (cur === b ? null : b));

  async function saveWorkArea(a: WorkAreaInput): Promise<boolean> {
    const { error } = await supabase.from("work_areas").upsert({
      user_id: userId,
      postal_code: a.cep,
      city: a.city,
      state: a.state,
      lat: a.lat,
      lng: a.lng,
      expanded_km: a.expanded_km,
    });
    if (error) {
      toast.error(
        error.message.includes("RAIO_PREMIUM")
          ? "O raio expandido é um recurso Premium."
          : "Não foi possível salvar onde você atua.",
      );
      return false;
    }
    toast.success("Salvo");
    qc.invalidateQueries();
    return true;
  }

  const profileFields: ProfileFields = {
    username: data?.profile?.slug ?? "",
    full_name: data?.profile?.full_name ?? "",
    headline: data?.profile?.headline ?? "",
    city: data?.profile?.city ?? "",
    service_area: data?.profile?.service_area ?? "",
    certificate_note: data?.profile?.certificate_note ?? "",
    bio: data?.profile?.bio ?? "",
    available: data?.profile?.available ?? false,
  };

  async function checkUsername(name: string): Promise<boolean> {
    const { data: free, error } = await supabase.rpc("username_available", { _name: name });
    if (error) throw error;
    return free === true;
  }

  async function saveProfile(values: ProfileFields): Promise<boolean> {
    const { username, ...rest } = values;
    // o nome de usuário só segue quando mudou (e nunca vazio: uma vez escolhido, não se apaga)
    const slug = username && username !== (data?.profile?.slug ?? "") ? { slug: username } : {};
    const { error } = await supabase.from("profiles").upsert({ id: userId, ...rest, ...slug });
    if (error) {
      toast.error(
        usernameErrorMessage(error) ??
          (isBlockedTextError(error) ? BLOCKED_TEXT_MESSAGE : "Não foi possível salvar o perfil."),
      );
      return false;
    }
    toast.success("Perfil salvo");
    qc.invalidateQueries();
    return true;
  }

  async function saveSkill(skill: SkillInput): Promise<boolean> {
    const isNew = !(data?.skills ?? []).some((x) => x.skill === skill.skill);
    if (isNew && (data?.skills.length ?? 0) >= MAX_SKILLS) {
      toast.error(`Máximo de ${MAX_SKILLS} habilidades.`);
      return false;
    }
    const { error } = await supabase
      .from("profile_skills")
      .upsert({ user_id: userId, ...skill }, { onConflict: "user_id,skill" });
    if (error) {
      toast.error(
        isBlockedTextError(error) ? BLOCKED_TEXT_MESSAGE : "Não foi possível salvar a habilidade.",
      );
      return false;
    }
    toast.success(isNew ? "Habilidade adicionada" : "Habilidade atualizada");
    qc.invalidateQueries();
    return true;
  }

  async function deleteSkill(name: string) {
    const ok = await confirmAction({
      title: `Tem certeza que deseja remover a habilidade “${name}”?`,
      description: "Ela sai do seu perfil e você deixa de receber avisos de vagas dela.",
      confirmLabel: "Remover",
    });
    if (!ok) return;
    const { error } = await supabase
      .from("profile_skills")
      .delete()
      .eq("user_id", userId)
      .eq("skill", name);
    if (error) {
      toast.error("Não foi possível remover a habilidade.");
      return;
    }
    qc.invalidateQueries();
  }

  async function closePost(id: string) {
    const ok = await confirmAction({
      title: "Tem certeza que deseja marcar esta vaga como concluída?",
      description: "Ela sai das buscas e ninguém mais pode demonstrar interesse.",
      confirmLabel: "Marcar como concluída",
      danger: false,
    });
    if (!ok) return;
    const { error } = await supabase
      .from("posts")
      .update({ closed_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      toast.error("Não foi possível marcar como concluída. Tente de novo.");
      return;
    }
    toast.success("Marcada como concluída.");
    qc.invalidateQueries();
  }

  async function deletePost(id: string) {
    const post = data?.posts.find((x) => x.id === id);
    const ok = await confirmAction({
      title: `Tem certeza que deseja excluir “${post?.title ?? "esta publicação"}”?`,
      description:
        post?.kind === "job"
          ? "A publicação, as fotos e os interessados somem. Não dá para desfazer. Excluir não devolve a vaga grátis do mês."
          : "A publicação, as fotos e os interessados somem. Não dá para desfazer.",
      confirmLabel: "Excluir",
    });
    if (!ok) return;
    const photoPaths = (data?.posts.find((x) => x.id === id)?.post_photos ?? []).map((x) => x.path);
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (!error) await removePostPhotoFiles(photoPaths);
    if (error) {
      toast.error("Não foi possível excluir a publicação.");
      return;
    }
    qc.invalidateQueries();
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (isError) {
    return (
      <div className="block-card space-y-3 p-5 text-center">
        <p className="font-semibold">Não foi possível carregar seu perfil.</p>
        <Button onClick={() => refetch()}>Tentar de novo</Button>
      </div>
    );
  }

  const section: Section = secao ?? "perfil";
  const titles: Record<Section, string> = {
    perfil: "Perfil",
    habilidades: "Habilidades e experiência",
    publicacoes: "Minhas publicações",
    indique: "Indique e ganhe",
    plano: "Plano e pagamento",
    privacidade: "Privacidade e dados",
  };

  return (
    <div className="lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
      <SettingsMenu
        current={section}
        name={profileFields.full_name}
        headline={profileFields.headline}
        avatarPath={data?.profile?.avatar_path}
        onSignOut={signOut}
      />
      {!secao && (
        <div className="space-y-4 lg:hidden">
          <ProfileChecklist
            userId={userId}
            hasPhoto={!!data?.profile?.avatar_path}
            hasServiceOrPost={(data?.skills.length ?? 0) > 0 || (data?.posts.length ?? 0) > 0}
            hasWhatsapp={data?.hasWhatsapp ?? false}
            hasArea={!!workArea}
            role={data?.profile?.signup_role}
          />

          {/* cartão simples: quem sou + uma ação principal */}
          <section className="block-card space-y-3 p-5 text-center">
            <div className="flex justify-center">
              <Avatar
                name={profileFields.full_name}
                path={data?.profile?.avatar_path}
                size={72}
                userId={userId}
              />
            </div>
            <div>
              <h1 className="flex items-center justify-center gap-1.5 text-2xl leading-tight">
                <span className="truncate">{profileFields.full_name || "Sem nome"}</span>
                <UserSeal userId={userId} size={20} />
              </h1>
              <p className="text-sm text-muted-foreground">
                {metaJoin([profileFields.headline, profileFields.city]) ||
                  (profileFields.username ? `@${profileFields.username}` : "")}
              </p>
              {profileFields.available && (
                <p className="mt-2 inline-block rounded bg-secondary px-2 py-1 text-xs font-bold uppercase text-secondary-foreground">
                  ● Disponível para trabalhar
                </p>
              )}
            </div>
            <Button asChild size="lg" className="w-full">
              <Link to="/perfil" search={{ secao: "perfil" }}>
                Editar meu perfil
              </Link>
            </Button>
            <p className="text-sm font-bold">
              <Link
                to="/perfil/$slug"
                params={{ slug: profileParam({ id: userId, slug: data?.profile?.slug }) }}
                search={{ post: undefined }}
                className="underline"
              >
                Ver como os outros veem
              </Link>
            </p>
          </section>

          {/* lista curta: 5 itens; o resto fica em "Mais opções" */}
          <nav aria-label="Menu do perfil" className="block-card divide-y divide-foreground/15">
            <Link
              to="/perfil"
              search={{ secao: "publicacoes" }}
              className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold"
            >
              <span className="flex-1">Meus anúncios</span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              to="/minhas-vagas"
              search={{ aba: "contratei" }}
              className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold"
            >
              <span className="flex-1">Minhas vagas</span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link to="/avisos" className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold">
              <span className="flex-1">Avisos</span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              to="/perfil"
              search={{ secao: "plano" }}
              className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold"
            >
              <span className="flex-1">Meu plano</span>
              <span className="text-sm text-muted-foreground">
                {usage?.premium ? "Premium" : "Grátis"}
              </span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link to="/ajuda" className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold">
              <span className="flex-1">Ajuda</span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left font-semibold text-destructive"
            >
              <span className="flex-1">Sair</span>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </nav>

          <div className="text-center">
            <button
              type="button"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
              className="inline-flex min-h-11 items-center gap-1 font-bold underline"
            >
              Mais opções
              <ChevronDown
                className={"h-4 w-4 transition-transform " + (moreOpen ? "rotate-180" : "")}
                aria-hidden="true"
              />
            </button>
          </div>
          {moreOpen && (
            <div className="space-y-4">
              <nav
                aria-label="Mais opções do perfil"
                className="block-card divide-y divide-foreground/15"
              >
                <Link
                  to="/perfil"
                  search={{ secao: "habilidades" }}
                  className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold"
                >
                  <span className="flex-1">Habilidades e experiência</span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </Link>
                <Link
                  to="/perfil"
                  search={{ secao: "indique" }}
                  className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold"
                >
                  <span className="flex-1">Indique e ganhe</span>
                  {referral && (
                    <span className="text-sm text-muted-foreground">
                      {Math.min(referral.counted, INVITE_GOAL)} de {INVITE_GOAL}
                    </span>
                  )}
                  <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </Link>
                <Link
                  to="/meus-artigos"
                  className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold"
                >
                  <span className="flex-1">Meus artigos</span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </Link>
                <Link
                  to="/perfil"
                  search={{ secao: "privacidade" }}
                  className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold"
                >
                  <span className="flex-1">Privacidade e dados</span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </Link>
              </nav>
              {isMod && <ModeratorShortcut />}
            </div>
          )}
        </div>
      )}
      <div className={`min-w-0 space-y-6 lg:max-w-2xl ${secao ? "" : "max-lg:hidden"}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/perfil"
              search={{ secao: undefined }}
              aria-label="Voltar ao menu do perfil"
              className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-md lg:hidden"
            >
              <ArrowLeft className="h-6 w-6" aria-hidden="true" />
            </Link>
            <h1 className="text-2xl leading-tight sm:text-3xl">{titles[section]}</h1>
          </div>
          <Link
            to="/perfil/$slug"
            params={{ slug: profileParam({ id: userId, slug: data?.profile?.slug }) }}
            search={{ post: undefined }}
            className="hidden text-sm font-semibold underline lg:inline"
          >
            Ver como os outros veem
          </Link>
        </div>

        {/* no celular a Gestão fica no fim do menu do perfil */}
        <div className="max-lg:hidden">
          <ModeratorShortcut />
        </div>

        {section === "perfil" && (
          <>
            <ProfileChecklist
              userId={userId}
              hasPhoto={!!data?.profile?.avatar_path}
              hasServiceOrPost={(data?.skills.length ?? 0) > 0 || (data?.posts.length ?? 0) > 0}
              hasWhatsapp={data?.hasWhatsapp ?? false}
              hasArea={!!workArea}
              role={data?.profile?.signup_role}
              onArea={() => setOpenBlock("area")}
            />
            {/* cartão simples + uma ação principal; o resto abre um bloco por vez */}
            <section className="block-card space-y-3 p-5 text-center">
              <div className="flex justify-center">
                <Avatar
                  name={profileFields.full_name}
                  path={data?.profile?.avatar_path}
                  size={80}
                  userId={userId}
                />
              </div>
              <div>
                <h2 className="flex items-center justify-center gap-1.5 text-2xl leading-tight">
                  <span className="truncate">{profileFields.full_name || "Sem nome"}</span>
                  <UserSeal userId={userId} size={20} />
                </h2>
                <p className="text-sm text-muted-foreground">
                  {metaJoin([
                    profileFields.headline,
                    profileFields.city,
                    profileFields.username ? `@${profileFields.username}` : "Escolha seu @usuário",
                  ])}
                </p>
                {profileFields.available && (
                  <p className="mt-2 inline-block rounded bg-secondary px-2 py-1 text-xs font-bold uppercase text-secondary-foreground">
                    ● Disponível para trabalhar
                  </p>
                )}
              </div>
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => setDialog("profile")}
              >
                <Pencil /> Editar meu perfil
              </Button>
              <p className="flex justify-center gap-4 text-sm font-bold">
                <Link to="/perfil/contato" className="underline">
                  {data?.profile?.avatar_path ? "Trocar foto" : "Adicionar foto"}
                </Link>
                <Link
                  to="/perfil/$slug"
                  params={{ slug: profileParam({ id: userId, slug: data?.profile?.slug }) }}
                  search={{ post: undefined }}
                  className="underline"
                >
                  Ver como os outros veem
                </Link>
              </p>
            </section>

            <PlanUsageCard usage={usage} />

            <ProfileBlock
              title="Informações de contato"
              open={openBlock === "contato"}
              onToggle={() => toggleBlock("contato")}
            >
              <p className="text-xs text-muted-foreground">Privadas: só você vê.</p>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4" /> E-mail
                  </dt>
                  <dd className="break-all font-semibold">{email || "—"}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Smartphone className="h-4 w-4" /> Telefone
                  </dt>
                  <dd className="font-semibold">{data?.phone || "Não informado"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" /> Endereço
                  </dt>
                  <dd className="font-semibold">
                    {data?.address
                      ? addressLines(data.address).slice(1).join(", ")
                      : "Não informado"}
                  </dd>
                </div>
              </dl>
              <Button asChild variant="outline" size="sm">
                <Link to="/perfil/contato">
                  <Pencil /> Editar contato
                </Link>
              </Button>
            </ProfileBlock>

            <ProfileBlock
              title="Onde você atua"
              open={openBlock === "area"}
              onToggle={() => toggleBlock("area")}
            >
              {workArea ? (
                <p className="text-sm">
                  <span className="font-semibold">
                    {workArea.city} - {workArea.state}
                  </span>{" "}
                  (CEP {formatCep(workArea.postal_code)}). Aviso de vagas até{" "}
                  {20 + (usage?.premium ? workArea.expanded_km : 0)} km.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Informe o seu CEP para ver a distância das vagas e receber aviso das que surgirem
                  perto de você.
                </p>
              )}
              <button
                type="button"
                className="text-sm font-bold underline"
                onClick={() => setAreaOpen(true)}
              >
                {workArea ? "Alterar" : "Informar o CEP"}
              </button>
            </ProfileBlock>

            <ProfileBlock
              title="Verificação"
              open={openBlock === "verificacao"}
              onToggle={() => toggleBlock("verificacao")}
            >
              <VerificationCard userId={userId} />
            </ProfileBlock>
          </>
        )}
        {section === "plano" && (
          <>
            <section className="block-card space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl">Seu plano</h2>
                <span
                  className={
                    "rounded px-2 py-1 text-xs font-bold uppercase " +
                    (usage?.premium ? "bg-primary text-primary-foreground" : "bg-muted")
                  }
                >
                  {usage?.premium ? "Premium" : "Grátis"}
                </span>
              </div>
              {usage?.premium ? (
                <div className="space-y-2">
                  <p>Vagas e conversas ilimitadas.</p>
                  <p className="text-sm text-muted-foreground">
                    {usage.activeUntil
                      ? `Premium até ${new Date(usage.activeUntil).toLocaleDateString("pt-BR")}.`
                      : "Premium sem data para terminar."}
                  </p>
                  {usage.referral ? (
                    <div className="space-y-2">
                      <p
                        role="status"
                        className="rounded border-2 border-foreground/30 p-2 text-sm"
                      >
                        {usage.instagramFreeMonth
                          ? "1 mês de Premium grátis, sem cadastrar cartão. Quando terminar, volta ao plano grátis sozinho, sem cobrança e sem apagar nada."
                          : "Premium de presente. Quando terminar, volta ao plano grátis, sem cobrança."}
                      </p>
                      <CheckoutButton kind="premium" size="sm" variant="outline">
                        Assinar o Premium para continuar
                      </CheckoutButton>
                    </div>
                  ) : usage.annual ? (
                    <div className="space-y-2">
                      <p
                        role="status"
                        className="rounded border-2 border-foreground/30 p-2 text-sm"
                      >
                        Plano anual: não renova sozinho, então nada é cobrado de novo.
                      </p>
                      {usage.firstPaidAt &&
                      Date.now() - new Date(usage.firstPaidAt).getTime() <= 7 * 86400_000 ? (
                        <ConfirmButton
                          variant="outline"
                          size="sm"
                          title="Tem certeza que deseja desistir do plano anual?"
                          description="Você está dentro dos 7 dias: o valor pago é devolvido e o Premium termina agora."
                          confirmLabel="Desistir e receber de volta"
                          onConfirm={async () => {
                            const r = await cancelSubscription();
                            if ("error" in r) return void toast.error(r.error);
                            toast.success("Pronto. O valor será devolvido pelo Asaas.");
                            void qc.invalidateQueries({ queryKey: ["plan", userId] });
                          }}
                        >
                          Desistir da compra (7 dias)
                        </ConfirmButton>
                      ) : usage.activeUntil &&
                        new Date(usage.activeUntil).getTime() - Date.now() <= 30 * 86400_000 ? (
                        <CheckoutButton kind="annual" size="sm" variant="outline">
                          Renovar plano anual
                        </CheckoutButton>
                      ) : null}
                    </div>
                  ) : usage.cancelRequestedAt ? (
                    <p role="status" className="rounded border-2 border-foreground/30 p-2 text-sm">
                      Cancelamento pedido em{" "}
                      {new Date(usage.cancelRequestedAt).toLocaleDateString("pt-BR")}. O Premium
                      continua até o fim do período pago e não renova.
                    </p>
                  ) : (
                    <ConfirmButton
                      variant="outline"
                      size="sm"
                      title="Tem certeza que deseja cancelar a assinatura Premium?"
                      description="O Premium continua até o fim do período já pago e não renova. Se você assinou há menos de 7 dias, o valor pago é devolvido."
                      confirmLabel="Cancelar assinatura"
                      onConfirm={async () => {
                        const r = await cancelSubscription();
                        if ("error" in r) return void toast.error(r.error);
                        toast.success(
                          r.refunded
                            ? "Assinatura cancelada. O valor será devolvido pelo Asaas."
                            : "Cancelamento pedido.",
                        );
                        void qc.invalidateQueries({ queryKey: ["plan", userId] });
                      }}
                    >
                      Cancelar assinatura
                    </ConfirmButton>
                  )}
                </div>
              ) : (
                <>
                  <PlanUsageCard usage={usage} />
                  <div className="rounded-lg border-2 border-foreground bg-accent p-3">
                    <p className="font-display">Premium — {PREMIUM_PRICE}</p>
                    <p className="text-sm">Publique vagas sem limite e converse com quem quiser.</p>
                    <CheckoutButton kind="premium" className="mt-2 w-full">
                      Quero ser Premium
                    </CheckoutButton>
                    <Link
                      to="/plano"
                      className="mt-2 block text-center text-sm font-bold underline"
                    >
                      Comparar Grátis × Premium
                    </Link>
                  </div>
                </>
              )}
            </section>
          </>
        )}
        {section === "habilidades" && (
          <>
            <section className="block-card space-y-3 p-5">
              <h2 className="text-xl">Habilidades e experiência</h2>
              <SelfDeclared />
              {data?.skills.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Você ainda não adicionou habilidades. Elas aparecem no seu perfil e ajudam quem
                  contrata a te encontrar.
                </p>
              )}
              <div className="space-y-2">
                {data?.skills.map((sk) => (
                  <SkillCard
                    key={sk.skill}
                    skill={sk}
                    services={(sk.service_ids ?? []).flatMap(
                      (id) => catalog?.services.get(id)?.name ?? [],
                    )}
                    actions={
                      <span className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          aria-label={`Editar ${sk.skill}`}
                          className="p-1"
                          onClick={() => setSkillDialog({ open: true, initial: sk })}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remover ${sk.skill}`}
                          className="p-1"
                          onClick={() => deleteSkill(sk.skill)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </span>
                    }
                  />
                ))}
              </div>
              <button
                type="button"
                className="text-sm font-bold underline"
                onClick={() => setSkillDialog({ open: true, initial: null })}
              >
                {data?.skills.length ? "Adicionar outra habilidade" : "Adicionar habilidade"}
              </button>
            </section>
          </>
        )}
        <EditProfileDialog
          open={dialog === "profile"}
          onOpenChange={(open) => setDialog(open ? "profile" : null)}
          initial={profileFields}
          onSave={saveProfile}
          checkUsername={checkUsername}
        />
        <WorkAreaDialog
          open={areaOpen}
          onOpenChange={setAreaOpen}
          initial={workArea ?? null}
          premium={!!usage?.premium}
          suggestedCep={data?.address?.postal_code}
          onSave={saveWorkArea}
          onUpgrade={() => void navigate({ to: "/plano" })}
        />
        <SkillDialog
          open={skillDialog.open}
          onOpenChange={(open) => setSkillDialog((d) => ({ ...d, open }))}
          initial={skillDialog.initial}
          catalog={catalog}
          catalogError={catalogError}
          onRetryCatalog={() => void refetchCatalog()}
          existing={(data?.skills ?? []).map((x) => x.skill)}
          onSave={saveSkill}
        />

        {section === "publicacoes" && (
          <>
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl">Minhas publicações</h2>
                <Button asChild size="sm">
                  <Link to="/publicar" search={{ tipo: "contratar" }}>
                    <Plus /> Nova publicação
                  </Link>
                </Button>
              </div>
              <NoPhotoBanner userId={userId} posts={data?.posts ?? []} />
              {data?.posts.length === 0 && (
                <p className="text-muted-foreground">Você ainda não publicou nada.</p>
              )}
              {data?.posts.map((p) => {
                const st = slots[p.id];
                const gaps = located
                  ? postGaps({
                      kind: p.kind,
                      profession_id: p.profession_id,
                      description: p.description,
                      hasLocation: located.has(p.id),
                    })
                  : [];
                return (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border-2 border-foreground p-3"
                  >
                    <span className="text-xs font-bold uppercase">
                      {KIND_LABEL[p.kind as PostKind]}
                    </span>
                    <span className="min-w-0 flex-1 basis-40 truncate font-semibold">
                      {p.title}
                    </span>
                    {p.kind === "job" && (
                      <span className="text-xs font-semibold">
                        {p.closed_at ? "Concluída" : timeLeftLabel(p.expires_at)}
                      </span>
                    )}
                    {p.kind === "job" && st && (
                      <span className="text-xs text-muted-foreground">
                        {st.taken} de {st.vacancies} {st.vacancies === 1 ? "vaga" : "vagas"}
                      </span>
                    )}
                    {gaps.length > 0 && (
                      <p
                        role="note"
                        className="basis-full rounded border border-destructive/60 bg-destructive/10 px-2 py-1 text-xs"
                      >
                        <b>Faltam informações:</b> {gaps.join("; ")}. Toque em Editar para
                        completar.
                      </p>
                    )}
                    <Button asChild className="w-full basis-full">
                      <Link
                        to="/vagas/$profissao/$codigo/interessados"
                        params={postParams({ slug: p.slug, professions: p.professions })}
                      >
                        <Users /> Ver quem se interessou
                      </Link>
                    </Button>
                    <p className="flex basis-full justify-center gap-4 text-sm font-bold">
                      <button
                        type="button"
                        className="underline"
                        aria-label={`Editar ${p.title}`}
                        onClick={() => openPostEditor(p.id)}
                      >
                        Editar
                      </button>
                      {p.kind === "job" &&
                        !p.closed_at &&
                        (!p.expires_at || new Date(p.expires_at) > new Date()) && (
                          <button
                            type="button"
                            className="underline"
                            aria-label={`Marcar ${p.title} como concluída`}
                            onClick={() => void closePost(p.id)}
                          >
                            Concluir
                          </button>
                        )}
                      <button
                        type="button"
                        className="underline"
                        aria-label={`Excluir ${p.title}`}
                        onClick={() => deletePost(p.id)}
                      >
                        Excluir
                      </button>
                    </p>
                  </div>
                );
              })}
            </section>
            <ClosedOffers userId={userId} />
          </>
        )}
        {section === "indique" && <ReferralCard userId={userId} />}
        {section === "privacidade" && (
          <>
            <PrivacyCard
              userId={userId}
              avatarPath={data?.profile?.avatar_path}
              onDeleted={() => {
                qc.clear();
                navigate({ to: "/auth", replace: true });
              }}
            />
          </>
        )}
        <Button variant="outline" className="w-full lg:hidden" onClick={signOut}>
          Sair
        </Button>
      </div>
    </div>
  );
}
