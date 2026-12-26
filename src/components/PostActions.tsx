import { Link, useNavigate } from "@tanstack/react-router";
import { MessageCircle, Pencil, Users } from "lucide-react";
import { openPostEditor } from "@/lib/post-editor";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { openConversationWithPlanNotice, showInterestError } from "@/lib/interest";
import { expressQuickPostInterest, myQuickPostInterest, quickPostRpcError } from "@/lib/quick-post";
import { Button } from "@/components/ui/button";
import { ReportButton } from "@/components/ReportButton";
import { ShareButton } from "@/components/ShareButton";
import type { PostWithAuthor } from "@/components/PostCard";
import { useAuth } from "@/lib/auth";
import { rememberDestination } from "@/lib/after-login";
import { postParams, profileParam } from "@/lib/urls";
import { CheckoutButton } from "@/components/CheckoutButton";
import { URGENT_PRICE, getPlanUsage } from "@/lib/plans";

/** Os botões da vaga (tenho interesse, ver interessados, denunciar), na página e no popup. */
export function PostActions({
  post,
  onNavigate,
}: {
  post: PostWithAuthor;
  onNavigate?: () => void;
}) {
  const { userId } = useAuth();
  const navigate = useNavigate();
  // vaga rápida não tem autor (null): visitante sem conta (null) não pode virar dono
  const mine = !!userId && userId === post.user_id;
  // vaga rápida: sem autor; o contato do anunciante nunca aparece
  const isQuick = post.user_id === null;
  const qc = useQueryClient();
  // se a pessoa já demonstrou interesse nesta vaga (só ela enxerga o próprio lugar)
  const { data: waiting } = useQuery({
    queryKey: ["my-waiting", post.id, userId],
    enabled: !!userId && !mine && (post.kind === "job" || isQuick),
    queryFn: async () => {
      // vaga rápida: o interesse fica registrado à parte (o postador ainda não tem conta)
      if (isQuick) return myQuickPostInterest(post.id);
      const { data, error } = await supabase
        .from("post_waitlist")
        .select("post_id")
        .eq("post_id", post.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  // dono de vaga sem selo Urgente e sem Premium pode comprar o selo (avulso)
  const { data: usage } = useQuery({
    queryKey: ["plan", userId],
    queryFn: () => getPlanUsage(userId!),
    enabled: !!userId,
  });
  const canBuyUrgent = mine && post.kind === "job" && !post.urgent && !!usage && !usage.premium;

  async function talk() {
    if (!userId) {
      onNavigate?.();
      // sem login, a pessoa volta direto para esta vaga depois de entrar
      if (post.slug) {
        const p = postParams({ slug: post.slug, professions: post.professions ?? null });
        rememberDestination(`/vagas/${p.profissao}/${p.codigo}`);
      }
      return navigate({ to: "/auth", search: { modo: "criar" } });
    }
    // vaga rápida: não há com quem conversar ainda; registra o interesse e avisa o postador
    if (post.user_id === null) {
      try {
        const status = await expressQuickPostInterest(post.id);
        if (status === "already")
          toast.info(
            post.kind === "available"
              ? "Você já demonstrou interesse neste anúncio."
              : "Você já demonstrou interesse nesta vaga.",
          );
        else toast.success("Interesse registrado! O anunciante será avisado por e-mail.");
        void qc.invalidateQueries({ queryKey: ["my-waiting", post.id, userId] });
      } catch (e) {
        toast.error(quickPostRpcError(e) ?? "Não foi possível registrar o interesse.");
      }
      return;
    }
    try {
      await openConversationWithPlanNotice(userId, post.user_id, post.id);
      void qc.invalidateQueries({ queryKey: ["plan", userId] });
      onNavigate?.();
      navigate({
        to: "/conversas/$slug",
        params: { slug: profileParam({ id: post.user_id, slug: post.profiles?.slug }) },
      });
    } catch (e) {
      showInterestError(e);
      void qc.invalidateQueries({ queryKey: ["plan", userId] });
      void qc.invalidateQueries({ queryKey: ["my-waiting", post.id, userId] });
    }
  }

  return (
    <>
      {mine && canBuyUrgent && userId && (
        <CheckoutButton
          kind="urgent"
          postId={post.id}
          variant="outline"
          size="lg"
          className="w-full"
        >
          Colocar selo Urgente — {URGENT_PRICE}
        </CheckoutButton>
      )}
      {mine && (
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={() => {
            onNavigate?.();
            openPostEditor(post.id);
          }}
        >
          <Pencil /> {post.kind === "job" ? "Editar vaga" : "Editar anúncio"}
        </Button>
      )}
      {mine ? (
        post.slug && (
          <Button asChild size="lg" variant="outline" className="w-full">
            <Link
              to="/vagas/$profissao/$codigo/interessados"
              params={postParams({ slug: post.slug, professions: post.professions ?? null })}
              onClick={onNavigate}
            >
              <Users /> Ver interessados
            </Link>
          </Button>
        )
      ) : (
        <Button size="lg" className="w-full" onClick={talk} disabled={!!waiting}>
          <MessageCircle />{" "}
          {waiting
            ? isQuick
              ? "Interesse registrado"
              : "Você está na fila de espera"
            : post.kind === "job"
              ? "Tenho interesse"
              : isQuick
                ? "Quero contratar"
                : "Conversar e negociar"}
        </Button>
      )}
      <ShareButton post={post} mine={mine} />
      {userId && !mine && (
        <div className="text-center">
          <ReportButton type="post" targetId={post.id} what="esta publicação" />
        </div>
      )}
    </>
  );
}
