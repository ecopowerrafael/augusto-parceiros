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

Imagens da home receberam dimensões explícitas e `decoding="async"`; a hero usa `loading="eager"` para a primeira dobra e a faixa editorial do rodapé usa `loading="lazy"`. Cards comerciais já utilizavam lazy loading e passaram a declarar decodificação assíncrona.

`RouteBoundary` combina um único `Suspense` com um `RouteErrorBoundary` por rota. Uma falha de `import()` agora mostra uma mensagem em português e um botão de atualização manual; não há recarregamento automático, limpeza de sessão ou alteração do cache privado. A recuperação de orçamento e os formulários públicos usam o mesmo boundary das demais rotas.

## Primeiro resultado após a implementação

| Recurso | Depois |
| --- | ---: |
| Entrypoint JavaScript | 155,52 kB |
| Entrypoint JavaScript gzip | 49,64 kB |
| CSS principal | 99,34 kB |
| CSS gzip | 19,06 kB |
| Maior chunk | 966,31 kB / 502,01 kB gzip |

Redução do entrypoint JavaScript gzip: aproximadamente 92,1% em relação aos 627,95 kB anteriores. Essa comparação é do entrypoint inicial; o maior chunk de PDF não é baixado na renderização inicial pública.

Chunks relevantes: `AuthPages` 202,46 kB, `OrderPages` 25,12 kB, `CommercialPages` 20,31 kB, `PartnerGrowthPages` 12,49 kB, `MotorForm` 12,64 kB, `SuspensionForm` 7,36 kB e `ModificationsForm` 5,04 kB.

## Auditoria do conjunto por rota

O build confirma os chunks de rota abaixo. Os valores são os artefatos transferíveis gerados pelo Vite, não uma captura de rede:

| Rota representativa | Chunk adicional de rota | Gzip do chunk | Observação |
| --- | ---: | ---: | --- |
| `/` e `/servicos` | `CommercialPages` 20,44 kB | 6,15 kB | Entry inicial: 49,64 kB gzip |
| `/parceiros/*` | `PartnerGrowthPages` 12,49 kB | 4,20 kB | Entry inicial: 49,64 kB gzip |
| `/login` | `AuthPages` 202,46 kB | 47,66 kB | Módulo compartilhado por cliente, parceiro e admin |
| `/cliente` | `AuthPages` 202,46 kB | 47,66 kB | Inclui o painel compartilhado |
| `/parceiro` | `AuthPages` 202,46 kB | 47,66 kB | Inclui o painel compartilhado |
| `/admin` | `AuthPages` 202,46 kB | 47,66 kB | Inclui o painel compartilhado |

Não foi possível medir neste ambiente o número exato de requisições e a transferência real em cache frio para cada rota, pois não houve navegador instrumentado ou execução online da branch. Portanto, a meta de 200 kB gzip foi comprovada para o entrypoint público do build (49,64 kB gzip), mas não é declarada como uma medição de rede do conjunto completo.

## Limitações e pendências

- Lighthouse, LCP, CLS, FCP, TBT, número de requisições e transferência em cache frio ainda não foram executados nesta etapa. Os números por rota acima vêm do build, não foram inventados como métricas de navegador.
- Não há homologação online da branch; a Hostinger anteriormente servia a versão 0.10.4 durante a publicação da 0.10.5.
- QR Code em dispositivo real, WhatsApp, isolamento entre parceiros e homologação financeira da 0.10.4 permanecem pendentes.
- O maior chunk de PDF continua acima de 500 kB gzip. Uma divisão interna adicional do gerador pode ser avaliada posteriormente, sem comprometer PDF, impressão ou compartilhamento.
- Não foi criado Service Worker nem cache offline de dados privados.
- `AuthPages` continua compartilhando cliente, parceiro e administrador em um único chunk de 47,66 kB gzip; uma separação futura só deve ser feita com medição de rede e testes de autorização.
