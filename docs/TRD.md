# Requisitos técnicos (TRD)

## Pilha
| Camada | Tecnologia |
|---|---|
| Site | TanStack Start + React 19, TypeScript estrito, Tailwind v4, React Query |
| Onde roda | Cloudflare (worker), publicado pelo Lovable |
| Banco e login | Supabase (Postgres, RLS, Auth, Storage), via Lovable Cloud |
| Tarefas automáticas | `pg_cron` chamando funções por `public.call_internal_function` |
| Funções do servidor | Edge functions (Deno): `asaas-checkout`, `asaas-cancel`, `asaas-webhook`, `send-emails`, `send-push`, `referral-rewards`, `cleanup-chat-files` |
| Pagamento | Asaas (guia em `docs/asaas.md`) |
| E-mail | Resend (conector do Lovable) |
| Testes | Vitest (`bun run test`), checagem de tipos `tsc --noEmit` |
| Pacotes | bun (`bun.lock`); não commitar `package-lock.json` |

## Regras que não se quebram
Estão em `AGENTS.md` (arquitetura) e no fim do `MAPA.md`. Resumo: leitura e escrita pelo navegador com RLS; cidade pública sempre por `publicCity()`; anúncios e conversões só por `google-ads.ts` atrás do aviso de cookies; funções internas só com chave interna; texto de usuário por `safeUserText`.

## Como mudar o banco
1. Nova migração numerada em `drizzle/migrations` e registro em `meta/_journal.json`. Nunca editar migração já aplicada.
2. Testar antes (Postgres local) com casos de acesso.
3. Aplicar em produção dentro de `BEGIN … COMMIT` e conferir.
4. Atualizar `src/integrations/supabase/types.ts` e `docs/BANCO-QUEM-LE.md`.
O Lovable não aplica migrações do repositório sozinho.

## Como publicar
Ramo → PR → "pode" do dono → unir → esperar o Lovable sincronizar → publicar. Funções do servidor só são reenviadas por pedido ao agente do Lovable (gasta crédito). Nunca reescrever histórico já enviado.

## Limites conhecidos
- Banco no tamanho "Tiny" (recomendado "Mini"); cerca de 1.100 visitas em 30 dias.
- O backend pausa se os créditos do Lovable Cloud acabam, e o site fica sem dados.
- Saída do Lovable: ver o passo a passo de migração (site na Cloudflare, banco no Supabase próprio).

## Regras para quem edita com IA
- Não mudar nada visual sem mostrar prévia.
- Blocos de borda preta e sombra são a identidade; cabeçalho não muda por setor.
- Ação que apaga ou altera pede "Tem certeza que deseja…?".
- Texto jurídico só com aprovação do dono.
- Segredos nunca no chat.
- Evitar gasto de crédito do Lovable: trabalhar no repositório e deixar o agente só para publicar funções.
