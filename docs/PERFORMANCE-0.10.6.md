# Performance 0.10.6

## Escopo

Esta etapa trata somente carregamento, divisão de código, imagens e estados de carregamento. Banco, migrations, pagamentos, carteira, comissões, preços, regras técnicas, atribuição de afiliados e integrações permanecem inalterados.

## Referência

Build anterior medido no projeto:

| Recurso | Antes |
| --- | ---: |
| JavaScript principal | 1.453,60 kB |
| JavaScript gzip | 627,95 kB |
| CSS | 100,85 kB |
| CSS gzip | 19,36 kB |

O inventário de imagens contém oito PNGs comerciais entre aproximadamente 1,88 MB e 2,59 MB, todos preservados por conterem identidade visual e textos incorporados. Não havia encoder WebP/AVIF instalado no ambiente e nenhuma dependência foi adicionada apenas para conversão; a otimização de formato permanece uma oportunidade futura que exige comparação visual.

## Implementação

`src/App.tsx` passou a carregar por rota, usando `React.lazy` e `Suspense`:

- páginas comerciais e landing pages de parceiros;
- autenticação, cadastro e painéis;
- orçamentos e recuperação;
- pedidos, checkout e acompanhamento;
- documentos legais;
- formulários de motor, suspensão e modificações.

O estado `RouteLoading` é acessível por `aria-live` e não altera a autorização do backend. O PDF continua fora do entrypoint público e é carregado pelo módulo de resultado quando o fluxo correspondente é acessado.

Imagens da home receberam dimensões explícitas e `decoding="async"`; a hero usa prioridade de carregamento e a faixa editorial do rodapé usa `loading="lazy"`. Cards comerciais já utilizavam lazy loading e passaram a declarar decodificação assíncrona.

## Primeiro resultado após a implementação

| Recurso | Depois |
| --- | ---: |
| Entrypoint JavaScript | 154,63 kB |
| Entrypoint JavaScript gzip | 49,33 kB |
| CSS principal | 98,80 kB |
| CSS gzip | 18,95 kB |
| Maior chunk | 966,31 kB / 502,01 kB gzip |

Redução do entrypoint JavaScript gzip: aproximadamente 92,1% em relação aos 627,95 kB anteriores. Essa comparação é do entrypoint inicial; o maior chunk de PDF não é baixado na renderização inicial pública.

Chunks relevantes: `AuthPages` 202,46 kB, `OrderPages` 25,12 kB, `CommercialPages` 20,31 kB, `PartnerGrowthPages` 12,49 kB, `MotorForm` 12,64 kB, `SuspensionForm` 7,36 kB e `ModificationsForm` 5,04 kB.

## Limitações e pendências

- Lighthouse, LCP, CLS, FCP, TBT e medições de rede em navegador autenticado ainda não foram executados nesta etapa.
- Não há homologação online da branch; a Hostinger anteriormente servia a versão 0.10.4 durante a publicação da 0.10.5.
- QR Code em dispositivo real, WhatsApp, isolamento entre parceiros e homologação financeira da 0.10.4 permanecem pendentes.
- O maior chunk de PDF continua acima de 500 kB gzip. Uma divisão interna adicional do gerador pode ser avaliada posteriormente, sem comprometer PDF, impressão ou compartilhamento.
- Não foi criado Service Worker nem cache offline de dados privados.
