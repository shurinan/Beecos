# Banco: quem pode ler cada tabela

Todas as tabelas do schema `public` têm RLS ligada (conferido em 23/11/2026). Este quadro vem das migrações em `drizzle/migrations`; **ao conferir com o banco no ar, atualize a data abaixo**. Última conferência contra o banco no ar: 30/11/2026 (0 tabelas sem RLS; migração 0062 aplicada).

Regra geral: o app lê pelo navegador com RLS; ações sensíveis passam por funções `SECURITY DEFINER`. Tabela **sem política de leitura** só é alcançada por função do banco ou pelo servidor.

| Quem lê | Tabelas |
|---|---|
| Qualquer visitante (sem conta) | `posts` abertas e não escondidas, `post_photos` dessas vagas, `professions`, `sectors`, `services`, anúncios ativos (`ads`), `post_stats` (visão com código e vagas ocupadas de todas as vagas, até as escondidas: ponto de atenção) |
| Qualquer pessoa logada | `profiles`, `profile_skills`, `reviews`, `channel_professions`, canais visíveis |
| Só a própria pessoa | `contact_addresses`, `contact_phones` (e telefone marcado "mostrar" para quem já conversou), `notifications`, `notification_prefs`, `subscriptions`, `payments`, `work_areas`, `user_checks`, `conversation_reads`, `conversation_prefs`, `channel_follows`, `community_members`, `post_waitlist`, `push_subscriptions` |
| Só as duas pessoas da conversa | `conversations`, `messages`, `conversation_posts`, `engagements`, arquivos do chat |
| A pessoa e a equipe | `identity_verifications`, `reports`, `articles` (o autor vê os seus) |
| Só a equipe | `suggestions` |
| Só funções ou servidor (sem leitura direta) | `app_keys`, `asaas_customers`, `referrals`, `referral_rewards`, `email_outbox`, `push_outbox`, `blocked_terms`, `moderators`, `moderator_access_log`, `admin_actions`, `account_holds`, `audit_holds`, `deleted_records`, `article_views`, `article_likes`, `article_comments`, `job_post_log` (conta das vagas do mês), `conversation_start_log` (conta das conversas novas do mês), `checkout_claims` (trava de cobrança), `quick_post_guests` (contato e token da vaga rápida), `quick_post_interests` (quem se interessou pela vaga rápida) |

## Arquivos (storage)
| Pasta | Quem lê |
|---|---|
| `avatars`, `post-photos`, `blog` | públicos para leitura; só o dono grava na própria pasta |
| `chat-files` | só as duas pessoas da conversa (link temporário); equipe só em caso de denúncia |
| `identity-docs` | só a pessoa e a equipe de verificação |

## Pontos de atenção (revisão de 23/11/2026)
- `reviews` e `profiles` são legíveis por qualquer pessoa logada, de propósito (reputação pública).
- Migração `0062` (aplicada em 30/11/2026): trava as partes de uma avaliação, protege `created_at`, fecha a leitura direta de `premium_users` (o app pergunta por `premium_ids`, no máximo 200 por vez), restringe `can_review` e `in_active_conversation` à própria pessoa e cria a opção de esconder nome e foto de quem não tem conta.
- Migração `0065` (a aplicar antes de publicar o código): colunas `signup_source`, `signup_medium`, `signup_campaign`, `signup_content` e `signup_role` em `profiles` (origem e intenção de entrada do cadastro, só para medir). Não mudam quem lê a tabela: `profiles` continua legível por qualquer pessoa logada, e a gravação pós-login é só do próprio dono.
- Migração `0066` (a aplicar antes de publicar o código): vaga rápida. `posts.user_id` passa a aceitar nulo (só a vaga rápida não tem autor; o RLS continua exigindo `auth.uid() = user_id` no insert direto, então nenhuma vaga normal fica sem dono). O contato do convidado, o token de resgate e a origem ficam em `quick_post_guests` (sem leitura direta: só as funções `SECURITY DEFINER`), porque o app lê `posts` com `select("*")` e o contato vazaria se ficasse em `posts`. `email_outbox.user_id` passa a aceitar nulo (o aviso ao convidado não tem conta). Quem se interessou fica em `quick_post_interests` (sem leitura direta).
- Migração `0068` (a aplicar antes de publicar o código): fotos do anúncio para todos os planos — até 3 no Grátis e até 10 no Premium. Ajusta a política de inserção de `post_photos` e a do Storage (`post-photos`), que antes exigiam Premium e teto de 5. A leitura continua pública como a da vaga.
- Migração `0069` (a aplicar antes de publicar o código, junto da `0068`): limite de conversas novas do plano Grátis passa a contar `conversation_start_log`, registro de criação que não some ao excluir a conversa — igual ao `job_post_log` das vagas. Sem leitura direta; a tela pergunta pela função `my_chats_this_month`.
- Cidade em público passa sempre por `publicCity()` / `public_city()`.

## Como manter
Ao criar tabela: ligar RLS, escrever as políticas na mesma migração, e acrescentar a linha aqui.
