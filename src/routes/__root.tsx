import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider } from "@/lib/auth";
import { saveAttributionFromSearch } from "@/lib/attribution";
import { AppShell } from "@/components/AppShell";
// Avisos e janela de confirmação só aparecem depois de uma ação: fora da
// primeira carga (a fila em lib/confirm segura pedidos até a janela montar).
const Toaster = lazy(() => import("@/components/ui/sonner").then((m) => ({ default: m.Toaster })));
const ConfirmHost = lazy(() =>
  import("@/components/ConfirmHost").then((m) => ({ default: m.ConfirmHost })),
);
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { CONSENT_DEFAULTS_SCRIPT } from "@/lib/consent-defaults";
import { CookieBanner } from "@/components/CookieBanner";
import { GoogleAdsTag } from "@/components/GoogleAdsTag";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">Essa página não existe.</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado do nosso lado. Tente de novo ou volte ao início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar de novo
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

/**
 * As fontes entram sem travar a primeira tela: a folha de estilos é criada depois do início da
 * página (com display=swap, o texto aparece na hora com a fonte do aparelho e troca ao chegar).
 */
const FONTS_SCRIPT = `(function(){var l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Hind:wght@400;500;600;700&display=swap";document.head.appendChild(l)})()`;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Beecos: serviços e profissionais perto de você" },
      {
        name: "description",
        content:
          "Encontre pedreiro, encanador, diarista e mais perto de você. Converse direto pelo chat, sem intermediário. Comece grátis.",
      },
      { property: "og:title", content: "Beecos: serviços e profissionais perto de você" },
      {
        property: "og:description",
        content:
          "Encontre pedreiro, encanador, diarista e mais perto de você. Converse direto pelo chat, sem intermediário. Comece grátis.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Beecos" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:image", content: "https://beecos.com.br/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content:
          "Beecos: Precisou? Achou. Combinou? Fechou. Profissionais de obra, encanador e cuidadora.",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://beecos.com.br/og-image.jpg" },
      { name: "theme-color", content: "#facc15" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Beecos" },
    ],
    // 1º: padrões de consentimento antes de qualquer tag; 2º: tema antes de desenhar a página
    scripts: [
      { children: CONSENT_DEFAULTS_SCRIPT },
      { children: THEME_INIT_SCRIPT },
      { children: FONTS_SCRIPT },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      // sem preload da folha das fontes: no celular ela competia com a foto
      // principal da home; o script acima já pede as fontes cedo, com swap
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // guarda o UTM da chegada neste aparelho, para medir a origem do cadastro
  useEffect(() => {
    saveAttributionFromSearch(window.location.search);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AuthProvider>
        <AppShell>
          <Outlet />
        </AppShell>
        <Suspense fallback={null}>
          <Toaster />
          <ConfirmHost />
        </Suspense>
        <CookieBanner />
        <GoogleAdsTag />
      </AuthProvider>
    </QueryClientProvider>
  );
}
