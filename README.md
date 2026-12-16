# Beecos

Um app de serviços destinado ao trabalhador braçal. Onde o contratante e um contratado podem negociar entre si por meio de chat.

O usuário também pode criar um perfil mostrando suas habilidades e postar que está disponivel para trabalhar e colocar vagas tambem

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://beecos.com.br

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bb9ff851-ab18-4101-be04-68ed2df84c16).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## API do painel de participações

`GET /api/public/painel/metricas?de=AAAA-MM&ate=AAAA-MM` devolve, por mês, só números agregados de receita (nunca dado de pessoa). Sem `de` e `ate`: últimos 12 meses; máximo de 36 (acima disso, 400). Meses no fuso de São Paulo, valores em centavos (BRL). Código em `src/lib/painel-metricas.ts` e `src/routes/api.public.painel.metricas.ts`.

- Acesso: cabeçalho `Authorization: Bearer <chave>`, a chave é a variável `PAINEL_API_KEY` (veja `.env.example`). Sem a variável: 503; chave ausente ou errada: 401. Resposta com `Cache-Control: no-store`.
- Campos por mês: `receita_bruta_centavos` (pagamentos confirmados no mês), `estornos_centavos` (no mês do estorno), `taxas_centavos` (0: o Beecos não grava a taxa do Asaas), `receita_liquida_centavos`, `assinantes_ativos`, `novos_assinantes`, `cancelamentos` (`null`: o banco não guarda histórico de cancelamentos) e `transacoes`.
- Fonte: tabela `payments` (Premium mensal, Premium anual e selo Urgente), lida só pelo servidor, sem escrita.

## Anúncios

O app tem dois espaços discretos de publicidade: um no feed (depois do 4º item, só se houver mais itens) e um no fim do perfil público. Eles não aparecem no chat nem nos formulários, e usuários Premium não veem anúncios. Sem anúncio ativo, o espaço não ocupa lugar nenhum.

Os anúncios ficam na tabela `ads` e só quem tem acesso ao banco (painel do Supabase ou `service_role`) cadastra e edita; usuários só leem os ativos.

```sql
INSERT INTO public.ads (placement, sponsor, title, body, image_url, link_url)
VALUES ('feed', 'Loja Exemplo', 'Ferramentas com 10% off', 'Para quem trabalha pesado', 'https://exemplo.com/logo.png', 'https://exemplo.com');
```

- `placement`: `feed` ou `profile`.
- `active`, `starts_at` e `ends_at` controlam quando o anúncio aparece.
- `link_url` aceita só `http(s)`; `image_url` só `https`.

## Habilidades

Em "Meu perfil", o botão **Adicionar** abre o formulário de habilidade: nome, nível de competência (Quase profissional: pouca supervisão; Profissional: sem supervisão; Especialista: pode treinar outros), três perguntas Sim/Não (experiência profissional, treinamento ou aulas, licenciado/certificado) e "Outras informações". No perfil público, cada habilidade aparece como um cartão com o nível, os selos respondidos "Sim" e as observações.

Tudo é informado pelo próprio profissional e o perfil diz isso; o app não verifica documentos. A confiança vem das avaliações, que só podem ser feitas por quem conversou com a pessoa (os dois enviaram mensagem).

## Perfil em camadas

- **Visão geral** (`/painel`): cabeçalho com foto, resumo do contato e as habilidades.
- **Habilidades**: cada habilidade tem nível, anos de experiência, treinamento, certificado e observações (migration `0006`).
- **Contato** (`/contato`): foto de perfil, informações pessoais, autorização de uso dos dados, e-mail, telefones por tipo e endereços físico/postal (migrations `0007` e `0008`).

Tudo do menu de contato é privado (RLS: só o dono lê e escreve). Só a foto (bucket público `avatars`) e o nome preferido aparecem no perfil público.

Antes de publicar este código, aplique as migrations `0006` a `0010` no banco: o Lovable não aplica as migrations do repositório sozinho.

O texto da autorização de uso dos dados está em `src/lib/contact.ts` (`CONSENT_TEXT`) e deve ser revisado por quem cuida da parte jurídica. Quando o texto mudar, troque `CONSENT_VERSION`.

## Chat

- **Não lidas**: contador no menu "Conversas", selo em cada conversa, "(3) Beecos" na aba do navegador e faixa "Novas mensagens" ao abrir. A leitura fica em `conversation_reads`.
- **Avisos**: com o app aberto, um aviso na tela; com o app em segundo plano, notificação do sistema (a pessoa ativa em Conversas > "Ativar avisos"). Aviso com o app totalmente fechado exige envio por servidor (Web Push, com chaves VAPID guardadas como segredo): o `public/sw.js` já tem o tratamento do evento `push`, falta só o envio.
- **Presença**: "online", "digitando…" e "visto há X" (só entre quem já conversou, e a pessoa pode desligar em Informações de contato > Privacidade no chat). "Responde rápido" vem da mediana de resposta (`reply_stats`) e só aparece com 3 respostas ou mais.
- **Anexos**: imagem (JPG, PNG, WebP) ou PDF de até 2 MB, em bucket privado `chat-files`, acessível só aos dois da conversa por link temporário. O bucket e a tabela recusam outros tipos e tamanhos.
- **Moderação**: a tabela `blocked_terms` é aplicada por gatilhos do banco em mensagens, nome do anexo, publicações, avaliações, perfil e habilidades. Ignora acentos, maiúsculas, números no lugar de letras e letras repetidas. A lista inicial é um ponto de partida: para ajustar, use `INSERT`/`DELETE` em `blocked_terms`, sem mexer no código.

## App instalável (PWA)

`public/manifest.webmanifest`, ícones e `public/sw.js`. O service worker só é registrado no site publicado, não guarda páginas em cache (ninguém fica preso numa versão antiga) e mostra uma tela de "sem internet". No Android e no computador aparece o botão "Instalar"; no iPhone, a instrução de "Adicionar à Tela de Início".

## Serviços (escolher, aceitar, concluir)

- **Vaga** (`job`): quem publica define quantas pessoas precisa (`posts.vacancies`) e **escolhe** entre os interessados, na página `/publicacao/<id>` ("Interessados", numerados pela ordem de chegada) ou no cartão do serviço dentro da conversa. **Oferta** (`available`): quem se interessa **contrata**.
- Só dá para escolher quem já respondeu na conversa. Escolher não fecha o trato: o prestador **aceita ou recusa**; recusar libera a vaga. Depois de aceito, **qualquer um dos dois marca como concluído**. Cada etapa vira um aviso no histórico da conversa.
- **Avaliação só depois de concluído** (`can_review` consulta `engagements`), nos dois sentidos.
- **Contatos**: cada telefone tem a opção "mostrar para quem conversa comigo" (marcada ao cadastrar, pode desmarcar). Só quem já trocou mensagens com a pessoa (os dois lados escreveram) vê, no perfil dela, com botões de WhatsApp, ligar e SMS. E-mail e endereço nunca são compartilhados.
- Migration `0010`. As mudanças de estado passam só pelas funções `choose_provider`, `respond_engagement`, `complete_engagement` e `cancel_engagement`; a tabela `engagements` é só de leitura para o app.

## Início, busca e conversa única (migration `0011`)

- **Uma conversa por par de pessoas** (índice único em `conversations`). O app abre conversa só por `open_conversation(_other, _post)`: se já existe, devolve a mesma e passa o assunto para a publicação atual. Os assuntos de cada conversa ficam em `conversation_posts`, e é dali que sai a lista de "Interessados" de cada vaga. A migration junta as conversas repetidas que já existem (fica a mais antiga, com as mensagens de todas). Uma conversa pode ter vários serviços, um depois do outro (só um em aberto por vez); `choose_provider(_conversation, _post)` recebe a publicação.
- **Busca com filtros** (`search_post_ids`): texto (título, descrição e habilidades de quem publicou), cidade, preço mínimo e máximo, avaliação mínima e só Premium. O preço é lido do texto do anúncio por `parse_price` ("R$ 1.200,50/dia" vira 1200,50; "a combinar" não tem número e some quando se filtra por preço).
- **Premium em destaque**: `premium_users` expõe só os ids de quem tem plano ativo. No feed, anúncios Premium vêm primeiro, com selo e fundo de destaque; o selo também aparece no perfil.
- **Foto de perfil** aparece nas conversas, nos anúncios e no perfil; a troca fica em Informações de contato, com atalho na Visão geral.
- **Início**: para visitantes, apresentação do que há na plataforma e como funciona; para todos, atalhos por assunto e a vitrine de "Comunidades por profissão", que leva à Comunidade (feed de grupos por profissão).

## Catálogo de profissões (migration `0012`)

Setor > profissão > serviço, nas tabelas `sectors`, `professions` e `services` (leitura pública, escrita só pelo banco).
Cada profissão e serviço tem `aliases` (apelidos de busca, como "bico de pedreiro") e `active` (desativar não apaga nada).

- **Habilidades** do perfil apontam para uma profissão (`profile_skills.profession_id`) e marcam os serviços que a pessoa faz (`service_ids`).
  `profession_id` nulo é "Outro": o nome escrito pela pessoa fica em `skill`.
- **Publicações** guardam `profession_id` e `service_id` (opcionais). Será a base do aviso por profissão e raio.
- A fonte do catálogo é `drizzle/catalog/catalogo.json` (a mesma que vira a planilha de revisão). Para mudar:
  edite a planilha, converta com `drizzle/catalog/seedsql.py` e rode o SQL no banco. O SQL é idempotente (atualiza pelo `slug`).
- A migration apagou as habilidades que existiam (eram só testes) e recomeçou pelo catálogo.

## Endereço e raio de atuação (migration `0013`)

- `work_areas` (privada, só o dono lê): CEP, cidade, ponto aproximado (2 casas decimais, cerca de 1 km, só dentro do Brasil) e `expanded_km`.
- Vagas e anúncios ganham `postal_code`, `lat` e `lng` (também aproximados).
- Raio de aviso: **20 km para todos os planos**; o Premium soma 0, 5, 10, 20 ou 30 km (`expanded_km`). Sem Premium ativo, o valor guardado não vale (`effective_radius_km`).
- `my_post_distances(ids)` devolve a distância das vagas até quem está logado e se passou do raio ("pode ser longe"). O ponto de ninguém sai do banco.
- O CEP vira ponto no navegador (`src/lib/geo.ts`): BrasilAPI, depois Nominatim (rua, depois cidade).
- Os avisos por profissão e raio são o passo seguinte; aqui ficam os dados e a distância no feed.

## Local da vaga privado e edição (migration 0014)

- O CEP e as coordenadas da vaga ficam em `post_locations`, visível só para o dono da vaga. A tabela pública `posts` não guarda mais endereço; a distância sai da função `my_post_distances`.
- A vaga publicada pode ser editada (botão "Editar" em Minhas publicações). O tipo não muda e as vagas não podem ficar abaixo das já ocupadas (trigger `posts_edit_guard`).
- Profissão e serviço são escolhidos num campo que se digita e se escolhe na lista; os serviços ficam recolhidos até abrir.

## Avisos de vagas (migration 0015)

- Ao publicar uma vaga ('job') com profissão e local, o banco avisa quem tem a mesma profissão no perfil e atua até o raio efetivo (20 km, mais a expansão Premium). O autor não é avisado, nem quem pausou/desligou. Editar a vaga não avisa de novo.
- Tela `/avisos` (sino no topo) com lista, marcar como lido e preferências. Ligar/desligar/pausar é grátis. Colunas `email` e `push` já guardam a escolha para as próximas etapas.

## Limite de negociações (migration 0016)

- Cada vaga aceita até 5 negociações abertas ao mesmo tempo. Quem já foi escolhido não ocupa espaço.
- Quem publicou encerra uma negociação (a conversa continua, com aviso no chat) e pode reabrir se houver espaço. Quem foi encerrado não volta sozinho.

## Endereços legíveis (migration 0017)

- `/` apresenta o app; `/vagas` lista; `/vagas/<profissao>/<codigo>` é a vaga (código único por vaga); `/vagas/<profissao>/<codigo>/interessados` é do dono; `/perfil` é o seu perfil e `/perfil/<nome>` o de outra pessoa; `/conversas` e `/conversas/<nome>`; `/comunidade` está reservada.
- Perfil e vaga ganham um slug fixo gerado pelo banco (não muda se o nome ou o título mudarem). Nomes repetidos viram `nome-2`.
- Endereços antigos (`/painel`, `/mensagens/...`, `/publicacao/...`, `/contato`, `/perfil/<id>`) redirecionam para os novos.

## Nome de usuário único (migration 0018)

- O endereço do perfil (`/perfil/<usuario>`) é um nome de usuário único, como numa rede social: 3 a 30 caracteres, letras minúsculas sem acento, números e hífen, sem repetir e fora da lista de palavras reservadas.
- Não existe mais numeração automática (`-2`). Se o nome sugerido já está em uso, o perfil fica sem usuário (o link usa o id) até a pessoa escolher. A tela de escolha ainda não foi construída; o banco já valida (`USUARIO_EM_USO`, `USUARIO_INVALIDO`) e `username_available(nome)` diz se está livre.

## Formato do usuário (migration 0019)

- O nome de usuário aceita letras minúsculas sem acento, números, ponto, sublinhado e hífen (como no Instagram), de 3 a 30 caracteres. No perfil, o `@usuario` aparece em destaque e o nome fica logo abaixo. A pessoa escolhe em "Editar perfil", com verificação se está livre.

## Comunidade, planos e busca (migrations 0020 e 0021)
- O botão redondo central do menu leva a `/comunidade` (por ora, a lista de áreas; mural e grupos vêm depois).
- O nome de usuário é escolhido no cadastro (`0020`): o app manda `username` nos metadados e o gatilho valida.
- `/plano` mostra o comparativo Grátis × Premium. Premium também escolhe de quais profissões recebe avisos (`muted_profession_ids`; só vale enquanto o plano está ativo).
- A busca (`search_post_ids`) entende apelidos de profissão e serviço e ignora acentos (`fold_text`). Todas as palavras digitadas precisam aparecer na vaga.
- Quem publica vê "Faltam informações" nas vagas sem local, profissão ou descrição.

## Denúncias e moderação (migration 0022)
- "Denunciar" na vaga e no perfil grava em `reports` por `report_content` (máx. 10 por dia, uma aberta por alvo).
- **Nada é bloqueado automaticamente.** Só um moderador decide em `/moderacao`: descartar, ocultar/reexibir a vaga (`posts.hidden_at`) ou marcar como tratada.
- Para criar um moderador, direto no banco: `INSERT INTO public.moderators (user_id) VALUES ('<id do perfil>');`

## LGPD (migration 0023)
- `/termos` e `/privacidade`. Preencha `PRIVACY_CONTACT_EMAIL` em `src/lib/legal.ts` quando houver e-mail do canal de privacidade, e peça revisão jurídica dos textos.
- Aceite versionado: `TERMS_VERSION` (app) deve ser igual a `current_terms_version()` (banco). Ao mudar os termos, troque nos dois: todo mundo vê o aceite de novo.
- Perfil › Privacidade e dados: **baixar meus dados** (`export_my_data`) e **excluir minha conta** (`delete_my_account`, bloqueada com serviço em andamento).

## Segurança (migration 0024 e app)
- Visitante (`anon`) só lê o que a tela pública mostra e nunca escreve; funções de gatilho não são chamáveis; novas tabelas não herdam escrita para `anon`.
- Respostas do servidor levam `X-Content-Type-Options`, `Referrer-Policy` e `Permissions-Policy` (sem CSP/X-Frame-Options de propósito: o editor do Lovable usa iframe).
- Senha com no mínimo 8 caracteres no cadastro. No painel de autenticação, ative também a proteção contra senhas vazadas.
