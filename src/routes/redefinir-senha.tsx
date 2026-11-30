import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authErrorMessage } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/redefinir-senha")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Nova senha — Beecos" },
      { name: "robots", content: "noindex" },
      { name: "description", content: "Crie uma nova senha para a sua conta no Beecos." },
    ],
  }),
  component: ResetPage,
});

/** Tela aberta pelo link do e-mail "esqueci minha senha": o link já entra na conta, aqui só se escolhe a nova senha. */
function ResetPage() {
  const { ready, userId } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== again) {
      toast.error("As duas senhas não são iguais.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Senha nova salva. Você já está dentro da conta.");
      navigate({ to: "/perfil", replace: true });
    } catch (err) {
      toast.error(authErrorMessage(err, "reset"));
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return <div className="mx-auto mt-4 max-w-md p-6 text-sm">Carregando…</div>;

  if (!userId) {
    return (
      <div className="block-card mx-auto mt-4 max-w-md p-6">
        <h1 className="text-2xl">Link inválido</h1>
        <p className="mb-5 text-sm text-muted-foreground">
          O link venceu ou já foi usado. Peça um novo na tela de entrar.
        </p>
        <Button asChild size="lg" className="w-full">
          <Link to="/auth">Voltar para entrar</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="block-card mx-auto mt-4 max-w-md p-6">
      <h1 className="text-2xl">Nova senha</h1>
      <p className="mb-5 text-sm text-muted-foreground">
        Escolha uma senha com pelo menos 8 caracteres.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label htmlFor="np">Nova senha</Label>
          <Input
            id="np"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="np2">Repita a nova senha</Label>
          <Input
            id="np2"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={again}
            onChange={(e) => setAgain(e.target.value)}
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Aguarde…" : "Salvar nova senha"}
        </Button>
      </form>
    </div>
  );
}
