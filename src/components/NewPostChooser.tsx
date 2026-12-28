import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Briefcase, HardHat, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** A pergunta do "+": contratar um profissional ou oferecer um serviço. */
export function NewPostChooser({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const navigate = useNavigate();
  const go = (tipo: "contratar" | "trabalhar") => {
    onOpenChange(false);
    void navigate({ to: "/publicar", search: { tipo } });
  };
  const opt =
    "flex w-full items-center gap-3 rounded-xl border-2 border-foreground bg-card p-3 text-left shadow-block transition-transform active:translate-x-0.5 active:translate-y-0.5";
  // o lado principal (prestador divulga o serviço) é o cartão amarelo
  const optMain = opt.replace("bg-card", "bg-primary text-primary-foreground");
  const ic =
    "flex h-12 w-12 flex-none items-center justify-center rounded-lg border-2 border-foreground bg-primary text-primary-foreground";
  const icMain = ic.replace("bg-primary text-primary-foreground", "bg-card text-foreground");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="block-card w-[calc(100%-2rem)] max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-xl">O que você quer fazer?</DialogTitle>
          <DialogDescription className="sr-only">
            Escolha entre publicar uma vaga ou anunciar o seu serviço.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <button type="button" className={opt} onClick={() => go("contratar")}>
            <span className={ic}>
              <Briefcase className="h-6 w-6" aria-hidden="true" />
            </span>
            <span>
              <b className="block text-base">Preciso de um profissional</b>
              <span className="text-sm text-muted-foreground">
                Ex.: preciso de um eletricista em casa
              </span>
            </span>
          </button>
          <button type="button" className={optMain} onClick={() => go("trabalhar")}>
            <span className={icMain}>
              <HardHat className="h-6 w-6" aria-hidden="true" />
            </span>
            <span>
              <b className="block text-base">Quero divulgar meu serviço</b>
              <span className="text-sm opacity-80">Ex.: sou eletricista e quero clientes</span>
            </span>
          </button>
        </div>
        <p className="text-sm text-muted-foreground">Você pode fazer os dois com a mesma conta.</p>
      </DialogContent>
    </Dialog>
  );
}
