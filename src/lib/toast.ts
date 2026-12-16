/**
 * Avisos (sonner) fora da primeira carga: a biblioteca só baixa quando o
 * primeiro aviso aparece. Uso igual ao do sonner nos pontos quentes da
 * home (chat-hooks, interest); o resto do app pode importar daqui também.
 */
type ToastFn = (message: string, options?: Record<string, unknown>) => void;

const later =
  (method: "success" | "error" | "info" | "warning"): ToastFn =>
  (message, options) => {
    void import("sonner").then((m) => m.toast[method](message, options));
  };

const base: ToastFn = (message, options) => {
  void import("sonner").then((m) => m.toast(message, options));
};

export const toast = Object.assign(base, {
  success: later("success"),
  error: later("error"),
  info: later("info"),
  warning: later("warning"),
  dismiss: (id?: string | number) => {
    void import("sonner").then((m) => m.toast.dismiss(id));
  },
});
