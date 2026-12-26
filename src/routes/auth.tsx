import {
  AUTH_FIELD_ORDER,
  authErrorField,
  authErrorMessage,
  authFieldErrors,
  type AuthField,
} from "@/lib/auth-errors";
import { Eye, EyeOff } from "lucide-react";
import { reportSignupOnce } from "@/lib/google-ads";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import {
  signupLanding,
  takeDestination,
  peekDestination,
  rememberSignupLanding,
} from "@/lib/after-login";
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
    modo?: "criar";
  } => {
    const out: { papel?: "cliente" | "prestador"; email?: string; modo?: "criar" } = {};
    if (q["papel"] === "prestador" || q["papel"] === "cliente") out.papel = q["papel"];
    // quem vem de uma chamada de cadastro (plano, detalhe, convite) abre em
    // "Criar conta", mesmo sem papel definido; "Já tenho conta" continua logo abaixo
    if (q["modo"] === "criar") out.modo = "criar";
    if (typeof q["email"] === "string" && q["email"].includes("@")) out.email = q["email"];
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
  const { papel, email: emailParam, modo } = Route.useSearch();
  // intenção de entrada: ?papel= explícito, senão o destino lembrado ou o UTM guardado
  const [signupRole, setSignupRole] = useState<"cliente" | "prestador" | null>(null);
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
    if (i || p || modo === "criar") setMode("up");
  }, [papel, modo]);
  const [name, setName] = useState("");
  // o resgate da vaga rápida já traz o e-mail do anúncio
  const [email, setEmail] = useState(emailParam ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [agree, setAgree] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<AuthField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const clearError = (field: AuthField) => {
    setFormError(null);
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };
  const focusField = (field: AuthField) =>
    document.getElementById(field === "password" ? "pw" : field)?.focus();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const router = useRouter();

  // Pouso: destino lembrado (resgate, plano, detalhe) ganha; quem acabou de
  // criar a conta cai no próximo passo da intenção (prestador divulga, cliente
  // vê profissionais); quem só entrou vai para o perfil, como antes.
  useEffect(() => {
    if (!userId) return;
    const dest = takeDestination();
    if (dest) {
      router.history.replace(dest);
      return;
    }
    const landing =
      mode === "up" ? signupLanding(signupRole ?? (invite ? "prestador" : null)) : null;
    if (landing) router.history.replace(landing);
    else navigate({ to: "/perfil", replace: true });
  }, [userId, navigate, router, mode, signupRole, invite]);

  // Sem campo de nome de usuário: ele nasce do nome (ou do e-mail), com
  // número no fim se já existir. A pessoa troca depois no perfil.
  async function pickUsername(): Promise<string> {
    const fromName = normalizeUsername(name.trim().replace(/\s+/g, "."));
    const fromEmail = normalizeUsername(email.split("@")[0] ?? "");
    let base = [fromName, fromEmail].find((c) => isValidUsernameFormat(c)) ?? "usuario";
    base = base.slice(0, 24).replace(/[._-]+$/, "");
    if (base.length < 3) base = `${base}beecos`.slice(0, 24);
    const candidates = [
      base,
      ...Array.from({ length: 5 }, () => `${base}${Math.floor(1000 + Math.random() * 9000)}`),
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

  /** Erro embaixo do campo + foco nele; devolve true se há problema. */
  function showFieldErrors(next: Partial<Record<AuthField, string>>): boolean {
    setErrors(next);
    setFormError(null);
    const first = AUTH_FIELD_ORDER.find((field) => next[field]);
    if (first) focusField(first);
    return !!first;
  }

  async function sendResetLink() {
    if (showFieldErrors(authFieldErrors({ mode: "forgot", name, email, password, agree }))) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/redefinir-senha`,
      });
      if (error) throw error;
      // mesma resposta exista ou não a conta, para ninguém descobrir quem tem cadastro
      setForgotSent(true);
    } catch (err) {
      setFormError(authErrorMessage(err, "reset"));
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
    if (showFieldErrors(authFieldErrors({ mode, name, email, password, agree }))) return;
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
              ...(attribution?.source ? { utm_source: attribution.source } : {}),
              ...(attribution?.medium ? { utm_medium: attribution.medium } : {}),
              ...(attribution?.campaign ? { utm_campaign: attribution.campaign } : {}),
              ...(attribution?.content ? { utm_content: attribution.content } : {}),
              ...((signupRole ?? (invite ? "prestador" : null))
                ? { papel: signupRole ?? "prestador" }
                : {}),
            },
          },
        });
        if (error) throw error;
        if (data.user) reportSignupOnce(data.user.id);
        if (!data.session) toast.success("Conta criada! Confira seu e-mail para confirmar.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (err) {
      // erro do servidor também fica na tela: no campo dele, ou acima do botão
      const field = authErrorField(err);
      const message = authErrorMessage(err, mode);
      if (field) {
        setErrors({ [field]: message });
        focusField(field);
      } else {
        setFormError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    if (mode === "up") rememberSignupLanding(signupRole ?? (invite ? "prestador" : null));
    const r = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (r.error) toast.error("Não foi possível entrar com Google.");
  }

  return (
    <div className="block-card mx-auto mt-4 max-w-md p-6">
      {invite && (
        <p className="mb-4 rounded-lg border-2 border-foreground bg-accent p-3 text-sm">
          Você veio pelo convite de <b>@{invite}</b>. Crie a sua conta para a indicação contar.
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
          <Button variant="outline" size="lg" className="w-full" onClick={google}>
            Continuar com Google
          </Button>
          <div className="my-4 text-center text-xs text-muted-foreground">ou com e-mail</div>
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
        <form onSubmit={submit} className="space-y-3" noValidate>
          {mode === "up" && (
            <>
              <div>
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  required
                  autoComplete="name"
                  value={name}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError("name");
                  }}
                />
                {errors.name && (
                  <p
                    id="name-error"
                    role="alert"
                    className="mt-1 text-xs font-semibold text-destructive"
                  >
                    {errors.name}
                  </p>
                )}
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
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError("email");
              }}
            />
            {errors.email && (
              <p
                id="email-error"
                role="alert"
                className="mt-1 text-xs font-semibold text-destructive"
              >
                {errors.email}
              </p>
            )}
          </div>
          {mode !== "forgot" && (
            <div>
              <Label htmlFor="pw">Senha</Label>
              <div className="relative">
                <Input
                  id="pw"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "up" ? "new-password" : "current-password"}
                  minLength={mode === "up" ? 8 : undefined}
                  required
                  value={password}
                  aria-invalid={!!errors.password}
                  aria-describedby={
                    errors.password ? "pw-error" : mode === "up" ? "pw-hint" : undefined
                  }
                  className="pr-12"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError("password");
                  }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p
                  id="pw-error"
                  role="alert"
                  className="mt-1 text-xs font-semibold text-destructive"
                >
                  {errors.password}
                </p>
              ) : (
                mode === "up" && (
                  <p id="pw-hint" className="mt-1 text-xs text-muted-foreground">
                    Pelo menos 8 caracteres.
                  </p>
                )
              )}
              {mode === "in" && (
                <button
                  type="button"
                  className="mt-1 py-2 text-sm font-semibold underline"
                  onClick={() => {
                    setErrors({});
                    setFormError(null);
                    setMode("forgot");
                  }}
                >
                  Esqueci minha senha
                </button>
              )}
            </div>
          )}
          {mode === "up" && (
            <div>
              <div className="flex items-start gap-2">
                <Checkbox
                  id="agree"
                  checked={agree}
                  aria-invalid={!!errors.agree}
                  aria-describedby={errors.agree ? "agree-error" : undefined}
                  onCheckedChange={(v) => {
                    setAgree(v === true);
                    clearError("agree");
                  }}
                />
                <Label htmlFor="agree" className="text-sm font-normal leading-snug">
                  Aceito os{" "}
                  <Link to="/termos" target="_blank" className="font-bold underline">
                    Termos
                  </Link>{" "}
                  e a{" "}
                  <Link to="/privacidade" target="_blank" className="font-bold underline">
                    Privacidade
                  </Link>
                  .
                </Label>
              </div>
              {errors.agree && (
                <p
                  id="agree-error"
                  role="alert"
                  className="mt-1 text-xs font-semibold text-destructive"
                >
                  {errors.agree}
                </p>
              )}
            </div>
          )}
          {formError && (
            <p
              role="alert"
              className="rounded-lg border-2 border-foreground p-3 text-sm font-semibold"
            >
              {formError}
            </p>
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
              setErrors({});
              setFormError(null);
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
              onClick={() => {
                setErrors({});
                setFormError(null);
                setMode("forgot");
              }}
            >
              Já tenho conta, mas esqueci a senha
            </button>
          )}
        </>
      )}
    </div>
  );
}
