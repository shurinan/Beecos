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
import {
  USERNAME_HELP,
  USERNAME_MAX,
  isValidUsernameFormat,
  normalizeUsername,
} from "@/lib/username";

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
  const [username, setUsername] = useState("");
  const [usernameState, setUsernameState] = useState<
    "idle" | "checking" | "free" | "taken"
  >("idle");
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

  // Confere, ao digitar, se o nome de usuário está livre (a cada pausa de 400 ms).
  useEffect(() => {
    if (mode !== "up" || !isValidUsernameFormat(username)) {
      setUsernameState("idle");
      return;
    }
    setUsernameState("checking");
    let alive = true;
    const t = setTimeout(() => {
      supabase
        .rpc("username_available", { _name: username })
        .then(({ data, error }) => {
          if (alive) setUsernameState(error ? "idle" : data ? "free" : "taken");
        });
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [mode, username]);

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
    if (mode === "up") {
      if (!isValidUsernameFormat(username)) {
        toast.error(`Nome de usuário inválido. ${USERNAME_HELP}`);
        return;
      }
      if (!agree) {
        toast.error(
          "Para criar a conta, aceite os Termos e a Política de privacidade.",
        );
        return;
      }
      if (usernameState === "taken") {
        toast.error("Esse nome de usuário já está em uso. Escolha outro.");
        return;
      }
    }
    setLoading(true);
    try {
      if (mode === "up") {
        const attribution = peekAttribution();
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
          ? "Entrar"
          : mode === "up"
            ? "Criar conta"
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
              ? "Se esse e-mail tiver conta, enviamos um link para criar uma nova senha. Confira a caixa de entrada e também o spam ou lixo eletrônico. O link é de uso único e vale por pouco tempo."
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
          <div className="my-4 text-center text-xs uppercase text-muted-foreground">
            ou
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
              <div>
                <Label htmlFor="username">Nome de usuário</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    @
                  </span>
                  <Input
                    id="username"
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={USERNAME_MAX}
                    className="pl-7"
                    value={username}
                    onChange={(e) =>
                      setUsername(normalizeUsername(e.target.value))
                    }
                    aria-describedby="username-help"
                  />
                </div>
                <p
                  id="username-help"
                  aria-live="polite"
                  className={`mt-1 text-xs ${usernameState === "taken" ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {usernameState === "checking" && "Conferindo…"}
                  {usernameState === "free" && "Disponível."}
                  {usernameState === "taken" && "Já está em uso."}
                  {usernameState === "idle" && USERNAME_HELP}
                  {" Ele vira o endereço do seu perfil."}
                </p>
              </div>
            </>
          )}
          <div>
            <Label htmlFor="email">Email</Label>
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
                Li e aceito os{" "}
                <Link
                  to="/termos"
                  target="_blank"
                  className="font-bold underline"
                >
                  Termos de uso
                </Link>{" "}
                e a{" "}
                <Link
                  to="/privacidade"
                  target="_blank"
                  className="font-bold underline"
                >
                  Política de privacidade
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
              ? "Não tem conta? Criar agora"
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
