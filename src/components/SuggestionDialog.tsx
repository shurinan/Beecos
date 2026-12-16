import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  SUGGESTION_MAX,
  SUGGESTION_TOPICS,
  sendSuggestion,
  suggestionErrorMessage,
  suggestionValid,
  type SuggestionTopic,
} from "@/lib/suggestions";

/** Caixa de sugestões. Só carrega quando alguém toca em "Ideia?". */
export function SuggestionDialog({
  userId,
  open,
  onOpenChange,
}: {
  userId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const setOpen = onOpenChange;
  const [text, setText] = useState("");
  const [topic, setTopic] = useState<SuggestionTopic>("Ideia nova");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!userId || !suggestionValid(text)) return;
    setBusy(true);
    try {
      await sendSuggestion(userId, text, topic);
      toast.success("Ideia enviada. Obrigado por ajudar o Beecos!");
      setText("");
      setTopic("Ideia nova");
      setOpen(false);
    } catch (e) {
      toast.error(suggestionErrorMessage(e) ?? "Não foi possível enviar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="block-card w-[calc(100%-2rem)] max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-xl leading-snug">
            💡 O que deixaria o Beecos melhor?
          </DialogTitle>
          <DialogDescription>
            Sua ideia vai direto para a equipe. Só a moderação vê as sugestões.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Assunto">
          {SUGGESTION_TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={topic === t}
              onClick={() => setTopic(t)}
              className={`rounded-full border-2 border-foreground px-3 py-1 text-sm font-bold ${topic === t ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={SUGGESTION_MAX}
          rows={5}
          placeholder="Escreva aqui…"
          aria-label="Sua ideia"
        />
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button
            type="button"
            className="w-full"
            disabled={busy || !suggestionValid(text)}
            onClick={() => void submit()}
          >
            Enviar
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Quando a sua ideia entrar no app, a gente te avisa.{" "}
            <Link
              to="/sugestoes"
              onClick={() => setOpen(false)}
              className="font-bold text-foreground underline"
            >
              Ver minhas sugestões
            </Link>
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
