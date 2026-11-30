# Checklist de segurança antes de publicar

Rodar antes de cada mudança que mexe em banco, login, pagamento ou arquivos. Estado conferido na revisão de 23/11/2026.

| # | Teste | Como conferir | Estado no Beecos |
|---|---|---|---|
| 1 | RLS ausente | Toda tabela de `public` com RLS ligada | OK (todas) |
| 2 | RLS permissiva | Nenhuma política `USING (true)` em dado privado | OK; leitura aberta só onde é de propósito (ver `BANCO-QUEM-LE.md`) |
| 3 | IDOR (acessar dado de outra pessoa pelo id) | Políticas e funções usam `auth.uid()` | Corrigido em avaliações e em `can_review`/`in_active_conversation` (0062, aplicada em 30/11) |
| 4 | Vazamento de segredos | Chaves só no formulário seguro do Lovable; nada no chat, código ou repositório | OK |
| 5 | Credenciais no código | Busca por chaves/tokens no repositório | OK |
| 6 | Armazenamento público | Só `avatars`, `post-photos`, `blog` públicos; documentos e anexos privados | OK |
| 7 | Bypass de autenticação | Rotas logadas sob `_authenticated`; funções do servidor validam o token | OK |
| 8 | Ataque pela cadeia de dependências | `bun audit` / revisão de vulnerabilidades conhecidas | `seroval` corrigido (1.8.2); `zod` só na montagem do site |
| 9 | Rate limit | Limite de requisições por pessoa/IP | **Falta.** Hoje só os limites de uso (2 vagas, 5 conversas) e a proteção da Cloudflare |
| 10 | Bypass de middleware | Funções internas exigem `x-internal-secret` | OK (`send-emails`, `send-push`, `cleanup-chat-files`, `referral-rewards`) |
| 11 | API sem autenticação | Edge functions públicas só as de pagamento (token do Asaas) e checkout (login) | OK |
| 12 | Bypass de cache de autenticação | Service worker não guarda páginas | OK |
| 13 | DDoS | Proteção na borda | Depende da Cloudflare; sem regra própria |
| 14 | Injeção de prompt | — | Não se aplica (sem IA no app) |
| 15 | Resposta de IA inventada | — | Não se aplica |

## Mais três do Beecos
- Texto de usuário em e-mail e push passa por `safeUserText` (sem link de terceiros).
- Campos que não podem ser mudados pelo dono (`created_at`, partes da avaliação) protegidos por gatilho (0062, aplicada em 30/11).
- Dados de pagamento nunca passam pelo app: só o Asaas.

## Pendências
1. Conferir nos registros que `send-emails` roda já com o filtro de links (publicada em 30/11, ainda sem execução registrada).
2. Decidir sobre rate limit (ver custo; começar por login e criação de conversa).
