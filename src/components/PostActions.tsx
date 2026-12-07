import { Link, useNavigate } from "@tanstack/react-router";
import { MessageCircle, Pencil, Users } from "lucide-react";
import { openPostEditor } from "@/lib/post-editor";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { showInterestError } from "@/lib/interest";
import { Button } from "@/components/ui/button";
import { ReportButton } from "@/components/ReportButton";
import { ShareButton } from "@/components/ShareButton";
import type { PostWithAuthor } from "@/components/PostCard";
import { useAuth } from "@/lib/auth";
import { rememberDestination } from "@/lib/after-login";
import { openConversation } from "@/lib/data";
import { postParams, profileParam } from "@/lib/urls";
import { CheckoutButton } from "@/components/CheckoutButton";
import { getPlanUsage, URGENT_PRICE } from "@/lib/plans";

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
  const mine = userId === post.user_id;
  const qc = useQueryClient();
  // se a pessoa já está na fila de espera desta vaga (só ela enxerga o próprio lugar)
  const { data: waiting } = useQuery({
    queryKey: ["my-waiting", post.id, userId],
    enabled: !!userId && !mine && post.kind === "job",
    queryFn: async () => {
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
    enabled: !!userId && mine && post.kind === "job" && !post.urgent,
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
      return navigate({ to: "/auth" });
    }
    try {
      await openConversation(userId, post.user_id, post.id);
      onNavigate?.();
      navigate({
        to: "/conversas/$slug",
        params: { slug: profileParam({ id: post.user_id, slug: post.profiles?.slug }) },
      });
    } catch (e) {
      showInterestError(e);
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
            ? "Você está na fila de espera"
            : post.kind === "job"
              ? "Tenho interesse"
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
