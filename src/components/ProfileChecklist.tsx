import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, ChevronRight, X } from "lucide-react";
import { getPushState, type PushState } from "@/lib/push";

const KEY = "beecos-checklist-dispensado";

function dismissedLocally(userId: string): boolean {
  try {
    return localStorage.getItem(`${KEY}:${userId}`) === "1";
  } catch {
    return false;
  }
}

/**
 * Checklist pós-cadastro no topo do perfil: foto → serviço/vaga → WhatsApp
 * (prestador) → área → avisos.
 * Some quando está tudo feito ou quando a pessoa dispensa. O papel (intenção de
 * entrada) só escolhe o texto do passo do meio; nada trava o outro lado.
 */
export function ProfileChecklist({
  userId,
  hasPhoto,
  hasServiceOrPost,
  hasWhatsapp = false,
  hasArea,
  role,
  onArea,
}: {
  userId: string;
  hasPhoto: boolean;
  hasServiceOrPost: boolean;
  /** já deixou um número que aceita WhatsApp (passo só do prestador) */
  hasWhatsapp?: boolean;
  hasArea: boolean;
  /** intenção de entrada: "cliente" | "prestador" | null */
  role?: string | null | undefined;
  /** abre o bloco "Onde você atua" quando ele está na mesma tela */
  onArea?: () => void;
}) {
  const [dismissed, setDismissed] = useState(true);
  const [push, setPush] = useState<PushState | null>(null);
  useEffect(() => {
    setDismissed(dismissedLocally(userId));
    let cancelled = false;
    void getPushState()
      .then((state) => {
        if (!cancelled) setPush(state);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // aparelho sem suporte a avisos não trava o checklist para sempre
  const alertsDone = push === "on" || push === "unsupported";
  const cliente = role === "cliente";
  const steps = [
    {
      key: "foto",
      done: hasPhoto,
      label: "Adicionar uma foto",
      hint: "Quem vê seu rosto confia mais.",
      to: "/perfil/contato" as const,
    },
    {
      key: "servico",
      done: hasServiceOrPost,
      label: cliente ? "Publicar o que você precisa" : "Divulgar meu serviço",
      hint: cliente
        ? "Conte o serviço e receba interessados."
        : "Apareça para quem procura um profissional.",
      to: "/publicar" as const,
      search: { tipo: cliente ? ("contratar" as const) : ("trabalhar" as const) },
    },
    ...(cliente
      ? []
      : [
          {
            key: "whatsapp",
            done: hasWhatsapp,
            label: "Deixar seu WhatsApp",
            hint: "Responda mais rápido quando um cliente te chamar. Não aparece no perfil público.",
            to: "/perfil/contato" as const,
          },
        ]),
    {
      key: "area",
      done: hasArea,
      label: "Dizer onde você atua",
      hint: "Para ver e receber vagas perto de você.",
      to: "/perfil" as const,
      search: { secao: "perfil" as const },
    },
    {
      key: "avisos",
      done: alertsDone,
      label: "Ligar os avisos",
      hint: "Resposta nova chega na hora, mesmo com o Beecos fechado.",
      to: "/avisos" as const,
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (dismissed || push === null || doneCount === steps.length) return null;

  const row =
    "flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-foreground/[0.05]";

  return (
    <section className="block-card space-y-2 p-4" aria-label="Complete seu perfil">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">Complete seu perfil</h2>
          <p className="text-sm text-muted-foreground">
            {doneCount} de {steps.length} feitos. Leva 1 minuto.
          </p>
        </div>
        <button
          type="button"
          aria-label="Dispensar checklist"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-foreground/[0.07]"
          onClick={() => {
            try {
              localStorage.setItem(`${KEY}:${userId}`, "1");
            } catch {
              /* sem armazenamento: some só nesta visita */
            }
            setDismissed(true);
          }}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={doneCount}
        aria-label={`${doneCount} de ${steps.length} passos feitos`}
        className="h-2 overflow-hidden rounded-full border border-foreground/30 bg-muted"
      >
        <div
          className="h-full bg-primary transition-[width] duration-300"
          style={{ width: `${(doneCount / steps.length) * 100}%` }}
        />
      </div>
      <ul className="divide-y divide-foreground/10">
        {steps.map((step) => {
          const inner = (
            <>
              <span
                aria-hidden="true"
                className={
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-foreground " +
                  (step.done ? "bg-primary text-primary-foreground" : "bg-card")
                }
              >
                {step.done && <Check className="h-4 w-4" strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={
                    "block font-semibold " + (step.done ? "text-muted-foreground line-through" : "")
                  }
                >
                  {step.label}
                </span>
                {!step.done && (
                  <span className="block text-xs text-muted-foreground">{step.hint}</span>
                )}
              </span>
              {!step.done && (
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </>
          );
          return (
            <li key={step.key}>
              {step.done ? (
                <span className={row} aria-label={`${step.label}: feito`}>
                  {inner}
                </span>
              ) : step.key === "area" && onArea ? (
                <button type="button" className={row} onClick={onArea}>
                  {inner}
                </button>
              ) : (
                <Link
                  to={step.to}
                  {...("search" in step && step.search ? { search: step.search } : {})}
                  className={row}
                >
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
