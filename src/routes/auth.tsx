import { authErrorMessage } from "@/lib/auth-errors";
import { reportSignupOnce } from "@/lib/google-ads";
import {
  createFileRoute,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { takeDestination, peekDestination } from "@/lib/after-login";
import { peekAttribution, resolveSignupRole } from "@/lib/attribution";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@tanstack/react-router";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/lib/auth";
import { TERMS_VERSION } from "@/lib/legal";
import { peekInvite } from "@/lib/referrals";
import { isValidUsernameFormat, normalizeUsername } from "@/lib/username";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (
    q: Record<string, unknown>,
  ): {
    papel?: "cliente" | "prestador";
    email?: string;
  } => {
    const out: { papel?: "cliente" | "prestador"; email?: string } = {};
    if (q["papel"] === "prestador" || q["papel"] === "cliente")
      out.papel = q["papel"];
    if (typeof q["email"] === "string" && q["email"].includes("@"))
      out.email = q["email"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "Entrar — Beecos" },
      { name: "description", content: "Entre ou crie sua conta no Beecos." },
      { property: "og:title", content: "Entrar — Beecos" },
      {
        property: "og:description",
        content: "Entre ou crie sua conta no Beecos.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const { papel, email: emailParam } = Route.useSearch();
  // intenção de entrada: ?papel= explícito, senão o destino lembrado ou o UTM guardado
  const [signupRole, setSignupRole] = useState<"cliente" | "prestador" | null>(
    null,
  );
  // veio por um link de convite (beecos.com.br/c/usuario): abre já em "Criar conta"
  const [invite, setInvite] = useState<string | null>(null);
  useEffect(() => {
    const i = peekInvite();
    setInvite(i);
    const p = resolveSignupRole({
      papel,
      destination: peekDestination(),
      content: peekAttribution()?.content,
    });
    setSignupRole(p);
    if (i || p) setMode("up");
  }, [papel]);
  const [name, setName] = useState("");
  // o resgate da vaga rápida já traz o e-mail do anúncio
  const [email, setEmail] = useState(emailParam ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [agree, setAgree] = useState(false);
  const { userId } = useAuth();
  const navigate = useNavigate();
  const router = useRouter();

  useEffect(() => {
    if (!userId) return;
    const dest = takeDestination();
    if (dest) router.history.replace(dest);
    else navigate({ to: "/perfil", replace: true });
  }, [userId, navigate, router]);

  // Sem campo de nome de usuário: ele nasce do nome (ou do e-mail), com
  // número no fim se já existir. A pessoa troca depois no perfil.
  async function pickUsername(): Promise<string> {
    const fromName = normalizeUsername(name.trim().replace(/\s+/g, "."));
    const fromEmail = normalizeUsername(email.split("@")[0] ?? "");
    let base =
      [fromName, fromEmail].find((c) => isValidUsernameFormat(c)) ?? "usuario";
    base = base.slice(0, 24).replace(/[._-]+$/, "");
    if (base.length < 3) base = `${base}beecos`.slice(0, 24);
    const candidates = [
      base,
      ...Array.from(
        { length: 5 },
        () => `${base}${Math.floor(1000 + Math.random() * 9000)}`,
      ),
    ];
    for (const candidate of candidates) {
      if (!isValidUsernameFormat(candidate)) continue;
      const { data, error } = await supabase.rpc("username_available", {
        _name: candidate,
      });
      if (!error && data) return candidate;
      // sem resposta da conferência, um nome com número no fim quase não colide
      if (error) return candidates[candidates.length - 1]!;
    }
    return candidates[candidates.length - 1]!;
  }

  async function sendResetLink() {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/redefinir-senha`,
        },
      );
      if (error) throw error;
      // mesma resposta exista ou não a conta, para ninguém descobrir quem tem cadastro
      setForgotSent(true);
    } catch (err) {
      toast.error(authErrorMessage(err, "reset"));
    } finally {
      setLoading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "forgot") {
      await sendResetLink();
      return;
    }
    if (mode === "up" && !agree) {
      toast.error("Para criar a conta, aceite os Termos e a Privacidade.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "up") {
        const attribution = peekAttribution();
        const username = await pickUsername();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: name,
              username,
              terms_version: TERMS_VERSION,
              ...(invite ? { convite: invite } : {}),
              // origem do cadastro (para medir de onde veio) e intenção de entrada
              ...(attribution?.source
                ? { utm_source: attribution.source }
                : {}),
              ...(attribution?.medium
                ? { utm_medium: attribution.medium }
                : {}),
              ...(attribution?.campaign
                ? { utm_campaign: attribution.campaign }
                : {}),
              ...(attribution?.content
                ? { utm_content: attribution.content }
                : {}),
              ...(signupRole ? { papel: signupRole } : {}),
            },
          },
        });
        if (error) throw error;
        if (data.user) reportSignupOnce(data.user.id);
        if (!data.session)
          toast.success("Conta criada! Confira seu email para confirmar.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (err) {
      toast.error(authErrorMessage(err, mode));
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (r.error) toast.error("Não foi possível entrar com Google.");
  }

  return (
    <div className="block-card mx-auto mt-4 max-w-md p-6">
      {invite && (
        <p className="mb-4 rounded-lg border-2 border-foreground bg-accent p-3 text-sm">
          Você veio pelo convite de <b>@{invite}</b>. Crie a sua conta para a
          indicação contar.
        </p>
      )}
      <h1 className="text-2xl">
        {mode === "in"
          ? "Entrar no Beecos"
          : mode === "up"
            ? "Criar conta grátis"
            : forgotSent
              ? "Confira seu e-mail"
              : "Esqueci minha senha"}
      </h1>
      <p className="mb-5 text-sm text-muted-foreground">
        {mode === "in"
          ? "Bem-vindo de volta."
          : mode === "up"
            ? "Leva menos de um minuto."
            : forgotSent
              ? "Se esse e-mail tiver conta, enviamos um link para criar uma nova senha. Confira também o spam."
              : "Digite o e-mail da sua conta. Enviamos um link para criar uma nova senha."}
      </p>
      {mode !== "forgot" && (
        <>
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={google}
          >
            Continuar com Google
          </Button>
          <div className="my-4 text-center text-xs text-muted-foreground">
            ou com e-mail
          </div>
        </>
      )}
      {mode === "forgot" && forgotSent ? (
        <div className="space-y-3">
          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              setForgotSent(false);
              setMode("in");
            }}
          >
            Voltar para entrar
          </Button>
          <button
            type="button"
            className="w-full py-2 text-sm font-semibold underline"
            disabled={loading}
            onClick={sendResetLink}
          >
            {loading ? "Aguarde…" : "Não chegou? Enviar de novo"}
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          {mode === "up" && (
            <>
              <div>
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </>
          )}
          <div>
            <Label htmlFor="email">Seu e-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {mode !== "forgot" && (
            <div>
              <Label htmlFor="pw">Senha</Label>
              <Input
                id="pw"
                type="password"
                autoComplete={
                  mode === "up" ? "new-password" : "current-password"
                }
                minLength={mode === "up" ? 8 : undefined}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {mode === "in" && (
                <button
                  type="button"
                  className="mt-1 py-2 text-sm font-semibold underline"
                  onClick={() => setMode("forgot")}
                >
                  Esqueci minha senha
                </button>
              )}
            </div>
          )}
          {mode === "up" && (
            <div className="flex items-start gap-2">
              <Checkbox
                id="agree"
                checked={agree}
                onCheckedChange={(v) => setAgree(v === true)}
              />
              <Label
                htmlFor="agree"
                className="text-sm font-normal leading-snug"
              >
                Aceito os{" "}
                <Link
                  to="/termos"
                  target="_blank"
                  className="font-bold underline"
                >
                  Termos
                </Link>{" "}
                e a{" "}
                <Link
                  to="/privacidade"
                  target="_blank"
                  className="font-bold underline"
                >
                  Privacidade
                </Link>
                .
              </Label>
            </div>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading
              ? "Aguarde…"
              : mode === "in"
                ? "Entrar"
                : mode === "up"
                  ? "Criar conta"
                  : "Enviar link"}
          </Button>
        </form>
      )}
      {!(mode === "forgot" && forgotSent) && (
        <>
          <button
            className="mt-4 w-full py-2 text-sm font-semibold underline"
            onClick={() => {
              setForgotSent(false);
              setMode(mode === "in" ? "up" : "in");
            }}
          >
            {mode === "in"
              ? "Novo aqui? Criar conta grátis"
              : mode === "up"
                ? "Já tenho conta"
                : "Voltar para entrar"}
          </button>
          {mode === "up" && (
            <button
              type="button"
              className="w-full py-2 text-sm font-semibold underline"
              onClick={() => setMode("forgot")}
            >
              Já tenho conta, mas esqueci a senha
            </button>
          )}
        </>
      )}
    </div>
  );
}
