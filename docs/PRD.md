# Beecos — o que o produto é (PRD)

## Para quem e para quê
Trabalhadores braçais (pedreiro, eletricista, diarista, entregador…) conseguem trabalho pago, e quem contrata tem o serviço feito. A conversa e o acordo acontecem direto no chat, sem intermediário.

**Estrela-guia:** contratações confirmadas pelos dois lados (contratante e prestador), por semana.

## Quem usa
- **Quem contrata:** publica uma vaga e escolhe entre os interessados.
- **Quem trabalha:** monta o perfil com habilidades, publica que está disponível e responde a vagas.
- **Visitante sem conta:** vê vagas abertas, páginas de serviços por cidade e o blog.
- **Equipe (moderadores):** verifica identidade, trata denúncias, aprova artigos do blog.

## O que o app faz
- Vagas e ofertas de disponibilidade, com busca por texto, cidade, preço, avaliação e Premium.
- Perfil público com habilidades (informadas pela pessoa) e avaliações.
- Chat direto, uma conversa por par de pessoas, com anexo de imagem ou PDF (até 2 MB, some em 48 h).
- Negociação em etapas: escolher → aceitar → concluir; a avaliação só existe depois de concluído.
- Comunidade por profissão e canais.
- Blog (escrita só para Premium, com aprovação da equipe), com curtidas, comentários e visualizações.
- Avisos na tela, por e-mail e no celular (PWA instalável).
- Verificação de identidade opcional (selo).
- Indicações: quem indica ganha dias de Premium.

## O que o app NÃO faz
- Não intermedeia o pagamento do serviço entre contratante e prestador.
- Não verifica diplomas ou certificados das habilidades (a confiança vem das avaliações).
- Não tem chat com inteligência artificial.
- Não mostra e-mail nem endereço de ninguém; telefone só para quem já conversou, e se a pessoa permitir.

## Planos (valores em `src/lib/plans.ts`)
| | Grátis | Premium |
|---|---|---|
| Vagas | 2 por mês | sem limite |
| Conversas novas | 5 por mês | sem limite |
| Anúncios | aparecem | não aparecem |
| Blog | lê | lê e escreve (com aprovação) |
| Destaque no feed | — | sim |
Preço: R$ 14,90/mês ou R$ 149/ano. Selo Urgente avulso: R$ 2. Devolução integral em até 7 dias.

## Como medir sucesso
1. Contratações confirmadas por semana (estrela-guia).
2. Cadastros novos e quantos publicam ou respondem em 7 dias.
3. Assinantes Premium e cancelamentos.
4. Denúncias resolvidas dentro do prazo.

## Fora do escopo agora
Pagamento do serviço dentro do app, app nativo nas lojas, chat com IA.
