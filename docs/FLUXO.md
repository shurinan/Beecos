# Fluxos do usuário

Cada fluxo mostra o caminho feliz e o que acontece quando dá errado. Telas em `src/routes`.

## 1. Entrar
Visitante → `/auth` (cadastro ou login) → aceite dos Termos (`TermsGate`) → tutorial de boas-vindas (uma vez) → volta ao destino que queria (`after-login.ts`).
- Senha errada ou e-mail já usado: mensagem em português (`auth-errors.ts`), tenta de novo.
- Quem tentou abrir tela logada sem conta passa por `/auth` e volta ao lugar depois.

## 2. Contratar (publicar vaga)
Perfil completo → `/publicar` → vaga no ar (`/vagas/...`, link curto `/v/código`) → interessados chegam → escolhe quem → o prestador aceita ou recusa → qualquer um conclui → os dois se avaliam.
- Grátis com 2 vagas no mês: mensagem de limite com convite ao Premium.
- Texto bloqueado (termos proibidos): publicação recusada com aviso.
- Prestador recusa: a vaga volta a ter lugar.

## 3. Trabalhar (achar e responder)
`/vagas` (busca e filtros) → abre a vaga → "Tenho interesse" → conversa (`open_conversation`) → combina preço e horário → aceita a escolha.
- 5 conversas novas no mês no plano grátis: mensagem de limite.
- Vaga cheia: entra na fila de espera.

## 4. Conversar
`/conversas` → mensagens, anexo, "digitando…", leitura. Mensagem que falha fica na fila e reenvia sozinha ao voltar a internet. Anexo expira em 48 h ("arquivo expirado").

## 5. Virar Premium
`/plano` → `/checkout` → `/pagamento` (Pix ou cartão pelo Asaas) → o app espera a confirmação → Premium ativo.
- Pagamento não confirmado: tela avisa e deixa tentar de novo.
- Cancelar: Premium segue até o fim do período; em até 7 dias da primeira cobrança, devolve o valor.

## 6. Verificar identidade
`/perfil/verificacao` → envia documento (bucket privado) → fila da equipe (`/verificacoes`) → selo no perfil ou pedido de correção.

## 7. Denunciar e moderar
Botão Denunciar → `reports` → `/moderacao` → resolve (`resolve_report`); a equipe só vê as conversas denunciadas, e o acesso fica registrado.

## 8. Blog
Premium escreve (`/escrever/…`, rascunho salvo sozinho) → envia → equipe revisa (`/revisar-artigos`) → publicado ou devolvido com motivo → aviso ao autor.
