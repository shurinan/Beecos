import { createFileRoute } from "@tanstack/react-router";

/** Guia do Beecos para agentes de IA (llms.txt), servido como texto puro. */
const LLMS_TXT =
  "# Beecos\n\n> Beecos (beecos.com.br) é uma plataforma brasileira que conecta clientes a prestadores de serviço independentes perto deles, como pedreiros, eletricistas, encanadores, pintores, diaristas e cuidadores. O Beecos não contrata ninguém: quem presta o serviço é independente, conversa direto com o cliente pelo chat e combina preço e prazo sem intermediário. Cadastro grátis, sem comprar moedas para liberar contato.\n\n## Páginas principais\n\n- [Início](https://beecos.com.br/): visão geral, profissionais disponíveis e os dois caminhos, divulgar serviço ou contratar.\n- [Profissionais e vagas](https://beecos.com.br/vagas): buscar profissionais por serviço e cidade, ou ver vagas de quem precisa de um profissional.\n- [Divulgar meu serviço sem cadastro](https://beecos.com.br/vaga-rapida): prestador publica o serviço que faz só com e-mail, sem criar conta antes.\n- [Publicar vaga sem cadastro](https://beecos.com.br/vaga-rapida?tipo=cliente): cliente pede um profissional só com e-mail.\n- [Planos](https://beecos.com.br/plano): plano grátis e Premium, com limites e preços.\n- [Serviços](https://beecos.com.br/servicos): páginas por profissão, como eletricista, encanador e diarista.\n- [Blog](https://beecos.com.br/blog): dicas de contratação e de quem presta serviço.\n\n## Como funciona\n\n- Quem quer clientes divulga o serviço, aparece nas buscas da região e conversa direto com quem chama.\n- Quem precisa de um profissional busca por serviço e cidade ou publica uma vaga.\n- O plano grátis tem limites mensais de vagas e conversas novas; o Premium libera os limites e dá destaque nas buscas.\n- Contato e negociação acontecem dentro da plataforma, pelo chat.\n";

export const Route = createFileRoute("/llms.txt")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () =>
        new Response(LLMS_TXT, {
          headers: { "content-type": "text/plain; charset=utf-8" },
        }),
    },
  },
});
