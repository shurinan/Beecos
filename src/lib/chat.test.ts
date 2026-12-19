import { describe, expect, it } from "vitest";
import {
  attachmentPath,
  cleanFileName,
  formatFileSize,
  attachmentExpired,
  formatLastSeen,
  hasLink,
  isBlockedTextError,
  replySpeedLabel,
  tabTitle,
  loadChatDraft,
  saveChatDraft,
  validateAttachment,
  incomingAnnouncement,
} from "./chat";

describe("attachments", () => {
  it("accepts photos up to 15 MB and pdf up to 2 MB", () => {
    expect(validateAttachment({ type: "application/pdf", size: 2 * 1024 * 1024 })).toBeNull();
    expect(validateAttachment({ type: "image/webp", size: 10 })).toBeNull();
  });
  it("rejects other types, empty and large files", () => {
    expect(validateAttachment({ type: "image/svg+xml", size: 10 })).toMatch(/imagem/);
    expect(validateAttachment({ type: "text/html", size: 10 })).toMatch(/imagem/);
    expect(validateAttachment({ type: "image/png", size: 0 })).toMatch(/vazio/);
    expect(validateAttachment({ type: "image/png", size: 15 * 1024 * 1024 })).toBeNull();
    expect(validateAttachment({ type: "image/png", size: 15 * 1024 * 1024 + 1 })).toMatch(/15 MB/);
    expect(validateAttachment({ type: "application/pdf", size: 2 * 1024 * 1024 + 1 })).toMatch(
      /2 MB/,
    );
  });
  it("builds a path inside the conversation folder", () => {
    expect(attachmentPath("c1", "application/pdf", "x")).toBe("c1/x.pdf");
    expect(attachmentPath("c1", "image/jpeg", "x")).toBe("c1/x.jpg");
  });
  it("cleans file names", () => {
    expect(cleanFileName("C:\\fotos\\obra.png")).toBe("obra.png");
    expect(cleanFileName("../../etc/passwd")).toBe("passwd");
    expect(cleanFileName("  \u0000 ")).toBe("arquivo");
    const long = cleanFileName("a".repeat(300) + ".pdf");
    expect(long.length).toBe(120);
    expect(long.endsWith(".pdf")).toBe(true);
  });
  it("formats sizes", () => {
    expect(formatFileSize(500)).toBe("500 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(1572864)).toBe("1,5 MB");
  });
});

describe("last seen", () => {
  const now = new Date("2026-10-26T18:00:00Z"); // 15:00 em São Paulo
  it("describes recent and older times", () => {
    expect(formatLastSeen("2026-10-26T17:59:30Z", now)).toBe("visto agora");
    expect(formatLastSeen("2026-10-26T17:55:00Z", now)).toBe("visto há 5 min");
    expect(formatLastSeen("2026-10-26T13:30:00Z", now)).toBe("visto hoje às 10:30");
    expect(formatLastSeen("2026-10-25T20:10:00Z", now)).toBe("visto ontem às 17:10");
    expect(formatLastSeen("2026-10-12T12:00:00Z", now)).toBe("visto em 12/10");
    expect(formatLastSeen(null, now)).toBe("");
    expect(formatLastSeen("lixo", now)).toBe("");
  });
});

describe("reply speed", () => {
  it("needs enough replies", () => {
    expect(replySpeedLabel({ replies: 2, median_seconds: 60 })).toBeNull();
    expect(replySpeedLabel(null)).toBeNull();
  });
  it("labels by median", () => {
    expect(replySpeedLabel({ replies: 5, median_seconds: 1200 })).toBe("Responde rápido");
    expect(replySpeedLabel({ replies: 5, median_seconds: 3 * 3600 })).toBe(
      "Responde em poucas horas",
    );
    expect(replySpeedLabel({ replies: 5, median_seconds: 20 * 3600 })).toBe(
      "Responde em até 1 dia",
    );
    expect(replySpeedLabel({ replies: 5, median_seconds: 3 * 86400 })).toBeNull();
  });
});

describe("misc", () => {
  it("recognises the moderation error", () => {
    expect(isBlockedTextError({ message: "TEXTO_BLOQUEADO" })).toBe(true);
    expect(isBlockedTextError({ message: "outro" })).toBe(false);
    expect(isBlockedTextError(null)).toBe(false);
  });
  it("puts the unread count in the tab title", () => {
    expect(tabTitle("Beecos", 0)).toBe("Beecos");
    expect(tabTitle("Beecos", 3)).toBe("(3) Beecos");
    expect(tabTitle("Beecos", 250)).toBe("(99+) Beecos");
  });
});

import { isNetworkError, receiptState } from "./chat";

describe("receiptState", () => {
  const sent = "2026-10-28T12:00:00Z";
  it("enviada quando ninguém viu", () => {
    expect(receiptState(sent, null, null)).toBe("sent");
    expect(receiptState(sent, "2026-10-28T11:59:00Z", "2026-10-28T11:00:00Z")).toBe("sent");
  });
  it("entregue quando a pessoa está online ou apareceu depois", () => {
    expect(receiptState(sent, null, null, true)).toBe("delivered");
    expect(receiptState(sent, null, "2026-10-28T12:00:30Z")).toBe("delivered");
  });
  it("lida quando abriu a conversa depois", () => {
    expect(receiptState(sent, "2026-10-28T12:01:00Z", null)).toBe("read");
  });
});

describe("isNetworkError", () => {
  it("reconhece queda de conexão", () => {
    expect(isNetworkError({ message: "TypeError: Failed to fetch" })).toBe(true);
    expect(isNetworkError({ message: "Load failed" })).toBe(true);
  });
  it("não confunde com recusa do servidor", () => {
    expect(isNetworkError({ message: "new row violates row-level security", code: "42501" })).toBe(
      false,
    );
    expect(isNetworkError(null)).toBe(false);
  });
});

describe("links no chat", () => {
  it("bloqueia endereços", () => {
    for (const t of [
      "https://x.com/a",
      "http://golpe",
      "veja www.site",
      "meu site é loja.com.br",
      "wa.me/5511999999999",
      "bit.ly/abc",
      "olha casa.com",
    ])
      expect(hasLink(t)).toBe(true);
  });
  it("deixa o texto normal passar", () => {
    for (const t of [
      "Preciso de pedreiro hoje",
      "R$ 150,50 o dia",
      "Chego às 8h.Combinado",
      "Tem 3.5 metros",
      "ok.",
      "Rua das Flores, 123 - apto 4",
    ])
      expect(hasLink(t)).toBe(false);
  });
});

describe("anexos por 48 horas", () => {
  const now = Date.parse("2026-10-29T12:00:00Z");
  it("vence depois de 48 horas ou quando o arquivo já foi apagado", () => {
    expect(attachmentExpired({ created_at: "2026-10-28T12:00:00Z" }, now)).toBe(false);
    expect(attachmentExpired({ created_at: "2026-10-27T11:00:00Z" }, now)).toBe(true);
    expect(
      attachmentExpired(
        { created_at: "2026-10-29T11:00:00Z", attachment_expired_at: "2026-10-29T11:30:00Z" },
        now,
      ),
    ).toBe(true);
  });
});

describe("rascunho do chat", () => {
  it("guarda por pessoa e conversa, e limpa ao esvaziar", () => {
    saveChatDraft("u1", "c1", "oi, tudo bem?");
    expect(loadChatDraft("u1", "c1")).toBe("oi, tudo bem?");
    expect(loadChatDraft("u1", "c2")).toBe("");
    expect(loadChatDraft("u2", "c1")).toBe("");
    saveChatDraft("u1", "c1", "");
    expect(loadChatDraft("u1", "c1")).toBe("");
  });
});

describe("anúncio de mensagem nova (aria-live)", () => {
  const msgs = [
    { id: "1", sender_id: "outro", content: "antiga" },
    { id: "2", sender_id: "eu", content: "minha" },
    { id: "3", sender_id: "outro", content: "oi, consigo amanhã" },
  ];
  it("não anuncia histórico nem antes de abrir", () => {
    expect(incomingAnnouncement(msgs, "eu", null, "Maria")).toBe("");
    expect(incomingAnnouncement(msgs, "eu", new Set(["1", "2", "3"]), "Maria")).toBe("");
  });
  it("anuncia só a última recebida depois de abrir", () => {
    expect(incomingAnnouncement(msgs, "eu", new Set(["1", "2"]), "Maria Silva")).toBe(
      "Nova mensagem de Maria: oi, consigo amanhã",
    );
    // a minha mensagem mais nova não entra
    const withMine = [...msgs, { id: "4", sender_id: "eu", content: "beleza" }];
    expect(incomingAnnouncement(withMine, "eu", new Set(["1", "2"]), "Maria")).toBe(
      "Nova mensagem de Maria: oi, consigo amanhã",
    );
  });
  it("anuncia anexo sem texto e ignora aviso do sistema", () => {
    const photo = [
      {
        id: "9",
        sender_id: "outro",
        content: "",
        attachment_name: "f.jpg",
        attachment_type: "image/jpeg",
      },
    ];
    expect(incomingAnnouncement(photo, "eu", new Set(), "Maria")).toBe("Maria enviou uma foto");
    const system = [{ id: "9", sender_id: "outro", content: "aviso", kind: "system" }];
    expect(incomingAnnouncement(system, "eu", new Set(), "Maria")).toBe("");
  });
});
