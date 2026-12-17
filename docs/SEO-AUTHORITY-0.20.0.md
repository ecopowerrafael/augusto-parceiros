# SEO estratégico — Despachante.Autos 0.20.0

O mapa editorial canônico está em [`shared/seo-authority-map.json`](../shared/seo-authority-map.json). Cada intenção possui uma URL principal, evitando publicar páginas concorrentes ou localidades sem atendimento configurado.

A home concentra as intenções institucionais de despachante, despachante de carro e documentação veicular. A página `/despachante-online` concentra as variações online e digital; as páginas regionais existentes permanecem específicas para “perto de mim” e São Paulo.

## Guardrails

- O conteúdo comercial da home continua sendo renderizado pelo React; a versão 0.20.0 altera apenas metadados no HTML inicial.
- Canonical, Open Graph, robots, sitemap e dados estruturados continuam derivados do domínio configurado e de `ALLOW_INDEXING`.
- Rotas privadas, autenticação, indicação, cadastro de representante e APIs permanecem `noindex, nofollow`.
- O sitemap inclui somente páginas públicas, publicadas e indexáveis. A central editorial inclui somente entradas publicadas e canônicas.
- A integração futura com Google Search Console é apenas arquitetural. O painel não apresenta posições, cliques ou impressões sem fonte real.

## Diagnóstico administrativo

`GET /api/admin/seo-authority` exige administrador ativo e retorna o mapa, conteúdos sem metadados, duplicidades de título/descrição, artigos sem referência oficial e links relacionados inexistentes. O resultado é calculado no servidor a partir do acervo atual e não expõe dados pessoais.

## Conteúdo e fontes

Artigos só podem ser publicados após autor, revisor, resposta, seções, FAQ e referências HTTPS em domínio `.gov.br`. Regras nacionais e procedimentos de São Paulo continuam separados pelo campo de abrangência. CTAs apontam para serviços publicados existentes; não há preço, aprovação ou disponibilidade inventados.
