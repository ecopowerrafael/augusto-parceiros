# Auditoria editorial — 0.20.9

## Escopo

O acervo publicado foi preservado sem reescrita automática ou alteração de slugs. A frente prioritária desta versão é a conexão entre os conteúdos técnicos/comerciais já aprimorados em 0.20.8 e ferramentas públicas que usam as fontes de configuração existentes.

Os 20 artigos comerciais aprimorados anteriormente continuam com seções, CTAs, tabelas e simuladores contextuais. Os artigos de motor, transferência e documentação permanecem no fallback editorial documental, com resposta inicial, requisitos, documentos, etapas, impedimentos, FAQs, fontes e links relacionados. Conteúdos administrativos e personalizados não são sobrescritos.

## Ferramentas

| Ferramenta | Fonte de verdade | Rota/CTA |
| --- | --- | --- |
| Custo inicial de transferência | Editor público `VEHICLE_TRANSFER` | `/orcamento/transferencia-de-veiculo` |
| Cadastro e regularização de motor | Editor público `ENGINE_REGISTRATION` | `/orcamento/cadastro-de-motor` |
| Percentual de potência | Fórmula orientativa, sem preço | `/cadastro-de-motor` |
| Ganhos para oficinas | Calculadora de parceiros e API de exemplos | `/parceiros/oficinas` |
| Faturamento para parceiros | `EarningsCalculator` e endpoint de parceiros | `/parceiros` |
| Comissão de representantes | `RepresentativeEarningsCalculator` e `/api/public/representative-program` | `/seja-representante` |

Os resultados são estimativas ou referências. Taxas públicas, vistorias e despesas complementares não são inventadas nem incluídas silenciosamente.

## SEO técnico

`/ferramentas` está no registro de rotas, na configuração editorial e no sitemap quando a instalação permite indexação. A resposta inicial contém conteúdo explicativo; a composição interativa é carregada pelo React. Quando `ALLOW_INDEXING=false`, a rota permanece `noindex` e não entra no sitemap.

## Validações

Typecheck e build foram executados após a implementação. A captura visual Chromium e a suíte completa devem ser registradas no relatório de publicação após a execução correspondente; não são inferidas neste documento.
