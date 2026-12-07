# Deploy na Hostinger

## 0.13.0 — publicada na main; deploy automático ainda não propagado

- A branch `feature/0-13-0-partner-order-checkout` foi integrada por fast-forward no commit `45562c6ecba9942f7255687602042da592087ad8`; `rollback-before-0.13.0` aponta para `bef129bb5867b444e22642fba5f16add4f282c71`.
- A Migration 034 foi importada manualmente e validada pelo proprietário na Hostinger (MariaDB 12.3.4). Não reexecutar e não executar SQL remoto.
- Após o push, `/api/health`, `/api/runtime-config` e `/manifest.json` responderam HTTP 200, mas informaram `0.12.5`; a Hostinger ainda não confirmou a versão `0.13.0`. Staging, `allowIndexing=false`, noindex e cabeçalhos de segurança permanecem requisitos.

## 0.11.5 — publicação definitiva

- Branch `fix/0-11-5-branding-document-configuration`, commit publicado `bbcfe697c22b3d9d0153687fd965d0d9903ae7bb` na `main`; rollback `rollback-before-0.11.5` aponta para `3d600602d94b344909c9befe38691cf2ac4228fe`.
- Migration 031 foi importada manualmente e validada pelo proprietário: `migration_031_count = 1`, 12/12 colunas presentes. Não reexecutar.
- A homologação funcional autenticada de `/admin/dados-procurador`, modelos documentais, OCR e geração de procurações depende da aplicação online; não declarar essa homologação sem evidência HTTP.
- Os endpoints `https://docmotor.online/`, `/api/health`, `/api/runtime-config` e `/manifest.json` não puderam ser consultados neste ambiente porque o DNS local não resolveu o host. Isso é uma limitação de verificação, não evidência de falha do deploy da Hostinger.
- Preservar staging, `ALLOW_INDEXING=false`, noindex, Mercado Pago TEST e os nove SQLs locais não relacionados.

# Deploy na Hostinger

## 0.12.0 — publicada

- A implementação de representantes comerciais foi integrada à `main` após publicação da branch `feature/0-12-0-commercial-representatives`.
- A Migration 033 foi instalada manualmente pelo proprietário na Hostinger (MariaDB 12.3.4) usando `database/updates/033_commercial_representatives_recovery.sql`. Verify confirmado: registro único, três tabelas, três colunas/FKs de beneficiário, nulabilidade correta, índices únicos, ausência de duplicidades e preservação histórica. Não reexecutar.
- Arquivos canônicos: `database/updates/033_commercial_representatives_precheck.sql`, `migrations/033_commercial_representatives.sql`, `database/updates/033_commercial_representatives_verify.sql` e recovery acima.
- Após a publicação da `main`, os endpoints `/api/health`, `/api/runtime-config` e `/manifest.json` responderam HTTP 200, mas ainda informaram a versão `0.11.39`; o deploy online da `0.12.0` permanece não confirmado.
- O precheck/verify agora conferem MariaDB, tipos/nulabilidade, índices, chaves estrangeiras, duplicidades de documentos/vínculos/carteiras e contagens históricas. A atualização usa `USE u891593158_doc`; operações de índices têm `IF NOT EXISTS`, mas constraints já parcialmente criadas devem ser conferidas pelo verify antes de uma retomada.
- Não executar SQL remoto, pagamentos, saques reais ou APIs pagas. Mercado Pago permanece em TEST; preservar staging, noindex e os nove SQLs locais protegidos.

## 0.10.16 — branch não integrada

- Branch `feature/0-10-16-gnv-fuel-armor`; não houve merge, push para `origin/main` ou deploy desta versão.
- Migration 027 não deve ser importada: ela foi removida por não ter sido aplicada. Homologar as cinco modalidades pelo catálogo administrativo, com confirmação individual e auditoria. Não executar SQL remoto, chamadas pagas à Simples API ou pagamentos reais.
- Preservar staging, `ALLOW_INDEXING=false`, noindex, Mercado Pago TEST e os nove SQLs locais não relacionados.

## 0.10.15 — branch não integrada

- Branch `fix/0-10-15-budget-scroll-email-branding`, baseada na main `535aaf2af721b1a49e4ba2460fb530de64ab7bb7`. Não houve merge, push para `origin/main` ou deploy nesta etapa.
- Não executar migrations, SQL remoto, chamadas à Simples API ou e-mails reais sem autorização específica. Preservar SMTP, armazenamento privado, staging, `ALLOW_INDEXING=false`, noindex, Mercado Pago TEST e os nove SQLs locais não relacionados.
- A confirmação online da Hostinger permanece pendente e não deve ser presumida a partir dos testes locais.

## 0.10.14 — publicada; deploy online pendente de confirmação

- Branch `fix/0-10-14-wheels-operational-homologation` integrada na `main` em `3e36c6a557ab3fda1afa7d1c9a4f1895b58d1c57`; rollback `rollback-before-0.10.14` aponta para `976fc05a05b540ad5a948c7cb29542ca36871ab2`.
- Versão publicada no GitHub: `0.10.14`; o push pode disparar o deploy automático, mas não comprova sua conclusão.
- Não executar a Migration 026, SQL remoto ou chamadas à Simples API. Preservar preços, comissões, pagamentos, SMTP, armazenamento privado e os nove SQLs locais não relacionados.
- Após eventual publicação, validar os fluxos persistentes de Suspensão e Outras Modificações, recuperação, PDF, WhatsApp e os endpoints de diagnóstico.
- Nesta sessão, `/api/health`, `/api/runtime-config` e `/manifest.json` não resolveram `docmotor.online` por DNS. A Hostinger e a versão online devem ser confirmadas manualmente pelo proprietário.

## 0.10.13 — código publicado; deploy aguardando confirmação

- Branch de origem: `fix/0-10-13-wheels-conditional-form`; `main` publicada em `d251211c4aa37a2cbae3e26a38c4d0f6720e41af`. Rollback: `rollback-before-0.10.13` em `be49598b6f85b15dfac18ef1266d9e5dacc8a338`.
- Versão local `0.10.13`; 75 arquivos/471 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados. O build mantém apenas o aviso conhecido do chunk de PDF grande.
- Não houve migration ou SQL remoto. O merge e o push foram realizados; as URLs de healthcheck, runtime-config, manifest e fluxos de rodas e pneus não puderam ser confirmadas online nesta sessão, portanto o deploy Hostinger permanece não comprovado.
- Preservar staging, `ALLOW_INDEXING=false`, noindex, credenciais, preços, comissões e Mercado Pago TEST.

## 0.10.12 — publicação pendente de confirmação online

- Branch: `fix/0-10-12-group-a-operational-rules`.
- A Migration 026 já foi aplicada e validada pelo proprietário; não reexecutar nem executar rollback. Nenhum SQL remoto foi executado pelo agente.
- Validação local: 75 arquivos/468 testes em worker único, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.
- Após o merge autorizado, confirmar `/api/health`, `/api/runtime-config`, `/manifest.json`, `/modificacoes-veiculares` e `/orcamento/outras-modificacoes` na versão `0.10.12`. Sem evidência HTTP da versão, não declarar o deploy concluído.
- Preservar staging, noindex, Mercado Pago TEST, preços, pagamentos, comissões e as nove alterações SQL locais não relacionadas.
- Publicação do código: `main` em `d93b4198b4fce27fda408833eac5ef3f7b18378e`; push remoto confirmado. Healthcheck, runtime-config, manifest e páginas públicas não puderam ser confirmados porque `docmotor.online` não resolveu por DNS nos verificadores disponíveis. Não considerar o deploy online concluído até uma verificação HTTP retornar `0.10.12`.

## 0.10.11 — Grupo A pendente de importação manual

- Migration 026 preparada localmente em `database/updates/026_group_a_modifications_homologation_{precheck,verify,rollback}.sql` e no arquivo de atualização correspondente.
- Importar somente após revisão do proprietário, na ordem precheck → update → verify; não executar pelo startup e não reimportar migrations anteriores.
- A execução real em MariaDB/Hostinger não foi realizada pelo agente. Não declarar orçamento automático homologado antes de confirmar as três linhas do catálogo e testar os fluxos completos.

## 0.10.9 — publicação pendente de confirmação online

- Branch: `fix/0-10-9-consultations-branding`.
- Nenhum SQL remoto ou migration foi executado; a Migration 025 permanece instalada e imutável.
- Validação local concluída: 71 arquivos/443 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Após o merge autorizado, confirmar `/api/health`, `/api/runtime-config`, `/manifest.json` e `/consultas` retornando `0.10.9`. Sem essa evidência, não declarar o deploy confirmado.
- Verificação realizada após o push: `/api/health`, `/api/runtime-config` e `/manifest.json` ainda retornaram `0.10.8`; `/consultas` retornou HTTP 200. A publicação no GitHub não foi refletida online nesta consulta.
- Preservar `APP_ENV=staging`, `ALLOW_INDEXING=false`, noindex e Mercado Pago TEST; homologação visual e WhatsApp continuam sob responsabilidade do proprietário.

## 0.10.8 — branch de homologação

- Publicação preparada com correção do cálculo monetário do painel de consultas; a conversão de reais para centavos é compartilhada entre prévia e persistência. Não houve SQL remoto nem alteração da Migration 025.

- Revisão final validada no commit desta branch; não houve alteração de banco nem execução da Migration 025.
- Branch: `fix/0-10-8-consultations-navigation-ui`; ainda não publicada na `main`.
- Antes de qualquer merge, executar lint, typecheck, testes, build, sintaxe Node.js e `git diff --check`.
- Não executar SQL remoto nem reimportar a Migration 025. Preservar `APP_ENV=staging`, `ALLOW_INDEXING=false`, noindex e Mercado Pago TEST.
- Após eventual deploy autorizado, validar `/consultas`, `/cliente/consultas`, `/parceiro/consultas`, `/admin/consultas`, `/api/consultations/public-catalog`, `/api/health`, `/api/runtime-config` e `/manifest.json`.

## 0.10.6 — performance publicada

- Branch: `feature/0-10-6-performance-optimization`, baseada na `main` `32d9273a52a319cf7a96c12aac1ca7b6d4cec16b6`.
- O código foi integrado na `main` no commit `74270ba5fe61b61975bf400f2a82965069e71107`; rollback `rollback-before-0.10.6` aponta para `32d9273a52a319cf7a96c12aac1ca7b6d4cec16b`.
- Preservar staging, noindex, `ALLOW_INDEXING=false`, Mercado Pago TEST, banco, migrations e credenciais.
- Confirmar HTML/chunks, `/api/health`, `/api/runtime-config`, `/manifest.json` e atualização do cache de assets sem armazenar dados privados offline. O deploy só é considerado confirmado quando os endpoints retornarem `0.10.6`.

## 0.10.5 — crescimento comercial em branch dedicada

- Branch: `feature/0-10-5-commercial-growth`, baseada na `main` `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`.
- A versão 0.10.5 foi integrada na `main` em `fff641f6c86d92ea22394d2b7f5951b762454998` e publicada em `origin/main`. A validação visual deve ocorrer após o deploy efetivo.
- Preservar `APP_ENV=staging`, `ALLOW_INDEXING=false`, noindex, Mercado Pago TEST e ausência de chamadas pagas à Simples API.
- Não executar SQL remoto nem reimportar as Migrations 023/024.
- Validação local concluída nesta revisão: 66 arquivos de teste e 404 testes aprovados, lint/typecheck/build/sintaxe Node.js/`git diff --check` aprovados. `/api/health` e `/api/runtime-config` online retornaram 200 em staging, mas ainda reportam `0.10.4`; `/manifest.json` também reporta `0.10.4`. O deploy automático da 0.10.5 permanece pendente.
- Revisão visual local parcial concluída em navegador real; a rota autenticada `/parceiro/divulgacao` redirecionou para não autorizado sem sessão, portanto não declarar QR Code ou dashboard homologados. A tag `rollback-before-0.10.5` aponta para `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`.
- Correções complementares preparadas somente na branch: clipboard com fallback móvel e confirmação real, compartilhamento nativo tolerante a cancelamento/falha, links inativos não apresentados, CTA contextual de parceiro, catálogo com estados distintos e metadados sociais SSR para as cinco landing pages. Nenhuma alteração de banco ou integração foi feita.
- O teste automatizado do QR Code cobre geração da matriz e PNG com a biblioteca já existente; leitura por câmera, download em dispositivo real, WhatsApp e isolamento entre parceiros devem ser homologados manualmente após deploy.
- Publicação autorizada da 0.10.5: correção final do texto de desmanches validada; preservar staging, noindex, `ALLOW_INDEXING=false` e Mercado Pago TEST.
- Limitação real observada: as novas rotas comerciais retornam HTTP 200, porém o HTML online ainda é o bundle anterior e não contém os metadados SSR da 0.10.5. Não declarar deploy concluído até os diagnósticos reportarem `0.10.5`.

## 0.10.4 — auditoria e Migration 024 em branch dedicada

- Branch: `feature/0-10-4-partner-affiliate-experience`.
- Commit da branch publicado: `e721fb1eaabc7558d8007e3667d08ad8ed9acb60`.
- Rollback: `rollback-before-0.10.4` → `424dec3ea7556cb26f50bf04c6d4bf71aeb42807`.
- Integração autorizada realizada na `main` em `3e1f76fc52fd284dda589f431d9642620987650f`; push para `origin/main` retornou sucesso.
- `/api/health`, `/api/runtime-config` e `/manifest.json` não puderam ser consultados nesta sessão porque `docmotor.online` não resolveu por DNS. Não declarar o deploy da Hostinger confirmado sem essa verificação.
- A Migration 023 foi importada e verificada pelo proprietário: `migration_023_count=1`, tabelas presentes, zero duplicidades, zero referências inválidas e zero eventos órfãos. Não reimportar.
- A Migration 024 foi importada e verificada pelo proprietário: MariaDB 11.8.9, `migration_024_count=1`, `balance_table_present=1`, `environment_columns_present=2`, `duplicate_environment_balances=0` e `test_balances_migrated=0`. Não reimportar nem executar SQL remoto pelo agente.
- Não executar SQL no startup, não importar a Migration 023 sem precheck/verify e confirmação do proprietário.
- Staging, noindex, Mercado Pago TEST e ausência de chamadas reais à Simples API permanecem obrigatórios.
- Não há deploy desta auditoria na main. A homologação visual e funcional deverá ocorrer somente após publicação autorizada.

## 0.10.3 — dashboards premium mobile publicada para homologação

- Commit final da `main`: `3032e561ea94735c95e39bb24bdcabff0f1ab1c8`.
- Rollback: `rollback-before-0.10.3` → `8b60b07b5c5627222059218dba390ba63b575aa2`.
- Push para `origin/main` e tag de rollback publicados. A verificação HTTP desta sessão encontrou a Hostinger ainda servindo a versão 0.10.2; o deploy automático da 0.10.3 ainda não foi refletido online.
- Versão 0.10.3 confirmada em `package.json`, `package-lock.json` e `public/manifest.json`.
- Staging, noindex e Mercado Pago TEST preservados; nenhuma migration, SQL remoto ou chamada paga foi executada.
- A homologação visual e funcional autenticada permanece pendente de conferência pelo proprietário.
- Evidência HTTP: `/api/health` e `/api/runtime-config` retornaram HTTP 200, `environment/appEnv=staging`, `X-Robots-Tag: noindex, nofollow`, mas `version=0.10.2`. `/manifest.json` também respondeu HTTP 200; sua versão online ainda deve ser conferida após a atualização do deploy.

## 0.10.2 — correção mobile da hero e menu publicada

- Branch: `fix/0-10-2-mobile-hero-menu`.
- Hero mobile sem margens laterais, com largura integral e altura automática, seguindo a implementação da `rodape.png`.
- Link contextual “Acompanhar pedido” estilizado especificamente no menu hambúrguer, sem alterar outros acompanhamentos.
- Versão sincronizada no pacote, lockfile e manifest PWA. O projeto não possui Service Worker próprio; o build Vite gera assets com hash para evitar retenção do CSS anterior.
- Não há migrations, SQL remoto, alterações de banco ou chamadas à Simples API nesta correção.
- Commit final da `main`: `4ef11574292331ca2833b58d80b634d64d734bd7`.
- Rollback: `rollback-before-0.10.2` → `f6f9c32144bd107f93100d8fbe2e16f71ffbf98c`.
- Push para `origin/main` confirmado. O deploy automático foi acionado pelo push, mas não foi confirmado diretamente pela Hostinger nesta sessão.
- `/api/health`, `/api/runtime-config` e `/manifest.json` não puderam ser verificados porque `docmotor.online` não resolveu DNS no ambiente do Codex.
- A homologação visual nos viewports 320, 360, 390 e 430 permanece sob responsabilidade do proprietário.

## 0.10.1-B1 — refinamento da hero e acompanhamento mobile

- Branch: `fix/0-10-1-hero-mobile-button`.
- A hero mobile foi alinhada ao comportamento da faixa `rodape.png`: `width: 100%` e `height: auto`, sem corte imposto por altura ou `aspect-ratio`.
- O botão “Acompanhar pedido” usa acabamento azul, bordas arredondadas, sombra de profundidade e estado pressionado.
- Nenhuma migration, SQL remoto, alteração de banco, chamada real à Simples API ou mudança de credenciais faz parte do escopo.
- Validações locais: lint, typecheck, 381 testes, build, sintaxe Node.js e `git diff --check` aprovados.
- Deploy automático e validação HTTP/visual online ainda não foram executados nesta branch; conferir após eventual merge na `main`.

## 0.10.1-B1 — faixa editorial da home publicada para homologação

- Branch: `fix/0-10-1-mobile-app-experience`.
- Commit final da `main`: será registrado após a resolução deste merge.
- Rollback: `rollback-before-0.10.1-mobile-home-footer` → `27cb1f9357b30615b5d0e364017f5dcbecfbb805`.
- A faixa `public/assets/rodape.png` aparece somente na home, antes do rodapé institucional, com altura automática para não cortar informações no mobile.
- O pacote mantém `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex`, Mercado Pago em `TEST` e nenhuma migration/SQL remoto.
- A verificação HTTP e a homologação visual devem ser realizadas após o deploy automático.
- A verificação HTTP de `/`, `/api/health`, `/api/runtime-config` e `/manifest.json` não pôde ser concluída nesta sessão porque `docmotor.online` não resolveu DNS no ambiente local; isso não comprova falha do deploy da Hostinger.
- Nenhuma migration, SQL remoto, alteração de banco, chamada real à Simples API ou mudança de credenciais faz parte do escopo.
- Preservar `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex` e Mercado Pago em `TEST`.

## Etapa 0.10.1-B1 — home institucional publicada para homologação

- Commit final da `main`: `f050e2a`.
- Rollback: `rollback-before-0.10.1-premium-home` → `793e6b5fc6b13c9b958072688ccfb61369c8946e`.
- Push para `origin/main` concluído.
- Validações locais: lint, typecheck, 379 testes, build, sintaxe Node.js e `git diff --check` aprovados.
- O acompanhamento do deploy automático e os endpoints online ainda não foram confirmados nesta sessão; a homologação visual permanece com o proprietário.
- Preservar `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex` e Mercado Pago em `TEST`.

## Hotfix administrativo premium 0.10.1 — publicado

- Commit final da `main`: `285a95d3f8513a76a0309d59a0982371545929b7`.
- Rollback: `rollback-before-0.10.1-admin-orders-fix` → `950a7e7cc858126f1c0a8ca3945653628b5e8008`.
- Push para `origin/main` concluído. A verificação HTTP de `/api/health`, `/api/runtime-config` e `/manifest.json` não foi possível por falha de resolução DNS de `docmotor.online` nesta sessão.
- Preservar `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex` e Mercado Pago em `TEST`.

## Hotfix administrativo premium 0.10.1 — preparado para publicação

- Branch: `hotfix/0-10-1-admin-orders`.
- Correções: endpoint premium de pedidos `/api/orders/admin/list`, filtros de orçamentos e estados de erro/carregamento.
- Não executar SQL ou migrations; nenhuma alteração estrutural foi criada.
- Preservar `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex` e Mercado Pago em `TEST`.
- A verificação online será registrada somente após tentativa HTTP real; a homologação visual continua sob responsabilidade do proprietário.

## Hotfix 0.10.1 — publicado para homologação

- Branch: `fix/0-10-1-homologacao-jornada`.
- Commit final da `main`: `00ea39ded843043a55a057da649410ee8c852f65`.
- Rollback: `rollback-before-0.10.1-a-fix` → `60561651b7f2a40a03ce53a1e1f28572fa8aed37`.
- Push para `origin/main` concluído. O deploy automático não pôde ser confirmado: `docmotor.online` não resolveu DNS nesta sessão e o conector Hostinger não está configurado no ambiente.
- A homologação online permanece pendente; isso não comprova falha do deploy da Hostinger.
- Não executar SQL/migrations, cobranças reais ou chamadas reais à Simples API.

## Versão 0.10.1 — etapa A publicada para homologação

- Branch: `feature/jornada-comercial`.
- Commit publicado na `main`: `5b2253ed5c29e3e25b8498f082df08a1eb0fb532`.
- Rollback: `rollback-before-0.10.1` → `ad618799bd301737f13fff5c8af132f9ef857cfc`.
- Push para `origin/main` e da tag de rollback concluídos.
- O deploy automático da Hostinger não pôde ser confirmado nesta sessão: `docmotor.online` não resolveu DNS no ambiente do Codex. Isso não comprova falha do deploy.
- A versão permanece destinada à homologação manual pelo proprietário.
- Manter `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex` e Mercado Pago em `TEST`.
- Não executar SQL/migrations, cobranças reais ou chamadas reais à Simples API durante a validação.

## Hotfix 0.10.0.3 — publicado para homologação

- Branch: `hotfix/0-10-0-3-finalizacao-pagamentos`.
- Base: `aa954c231f8fe370cfaeaf6f6c2fc92da8d2e3f8`.
- Versão: `0.10.0.3`; commit da `main`: `2de08f2`.
- Rollback: `rollback-before-0.10.0.3` → `aa954c231f8fe370cfaeaf6f6c2fc92da8d2e3f8`.
- Após autorização, publicar e validar `/api/health`, `/api/runtime-config` e `/manifest.json`, mantendo staging, noindex e Mercado Pago em `TEST`.
- A implementação também inclui o Card Payment Brick com container por ID, os mapeamentos financeiros de `PAID`, filtros e indicadores administrativos e a reconciliação de valores pagos do contrato Orders.
- Não foram executados SQL/migrations, cobranças reais ou consultas reais à Simples API durante a publicação.
- Não executar SQL/migrations nem chamadas reais aos provedores durante a homologação.

## Hotfix 0.10.0.2 — publicado; verificação online pendente

- Publicado na `main` em `8eae310a0a6cbd5c1a8cc7fecb06511170d8e985`.
- Rollback: `rollback-before-0.10.0.2` → `c20968013c4cc3f273eb752cf2edd6d700bdc2ed`.
- O deploy foi disparado pelo push para `origin/main`. Acesso a `/api/health`, `/api/runtime-config`, `/manifest.json` e `/` não foi possível neste ambiente porque `docmotor.online` não resolveu DNS.
- Após a propagação, confirmar `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex` e Mercado Pago em `TEST`.

- Branch dedicada: `hotfix/0-10-0-2-pix-orders`.
- Não integrar na `main` sem autorização explícita.
- Após publicação autorizada, verificar `/api/health`, `/api/runtime-config`, `/manifest.json`, staging, noindex e Mercado Pago em `TEST`.
- Não executar migrations/SQL remoto nem pagamentos reais.

## Publicação 0.10.0.1 — deploy pendente de confirmação online

- Commit publicado em `origin/main`: `75fcfbd8cde14a0acd94d4ceb0b66b441594bba6`.
- Rollback: `rollback-before-0.10.0.1` → `16098d004a9b4526feb2b946aa89c0b7ba1a12f4`.
- O push foi realizado para disparar o deploy automático da Hostinger.
- Em 30/11/2026, as requisições para `https://docmotor.online/`, `/api/health`, `/api/runtime-config` e `/manifest.json` falharam por resolução DNS indisponível no ambiente do Codex. Não é evidência de falha da Hostinger; requer conferência manual.
- Confirmar manualmente `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex` e Mercado Pago em `TEST` após a propagação do deploy.

## Complemento 0.10.0.1

- O teste Pix usa exclusivamente credenciais e dados fictícios do ambiente TEST; não executar cobranças reais.
- Após merge, validar uma nova tentativa no pedido `OS-2026-000001`, sem criar orçamento ou contratação duplicada.
- Confirmar QR Code, Pix copia e cola, URL de instruções, expiração e diagnóstico administrativo.

## Hotfix 0.10.0.1 — integrado na main

- Branch dedicada: `hotfix/0-10-0-1-mercado-pago`.
- Não executar migrations, SQL remoto ou chamadas reais ao Mercado Pago.
- Após a disponibilidade do DNS, validar `/api/health`, `/api/runtime-config` e `/manifest.json`, mantendo `APP_ENV=staging`, `ALLOW_INDEXING=false` e headers de segurança.
- URL do webhook: `https://docmotor.online/api/orders/webhooks/mercado-pago`.

## Versão 0.10.0 — publicação na main confirmada

- Merge concluído em `main`; documentação final publicada em `daca52a` e `origin/main` sincronizada com esse hash.
- Rollback preservado: `rollback-before-0.10.0` → `0b701cc818aca347273276b5863231fde2bd2007`.
- Verificação HTTP em 30/11/2026: HTTPS, `/api/health`, `/api/runtime-config` e `/manifest.json` retornaram HTTP 200 e versão `0.10.0`.
- Ambiente online confirmado como `staging`, `allowIndexing=false` e `X-Robots-Tag: noindex, nofollow`; headers `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` e CSP também presentes.
- Não foram executadas migrations, SQL remoto, cobranças reais, transferências bancárias ou chamadas reais à Simples API. Mercado Pago permanece em `TEST`.

## Fase 0.10.0 — revisão final em branch dedicada

- Branch: `feature/0-9-2-contratacao-pagamentos`; commit final da revisão: `27dc81c`. A branch foi publicada no GitHub; a `main` permanece no commit `0b701cc818aca347273276b5863231fde2bd2007`.
- Rollback da versão atualmente implantada: `rollback-before-0.10.0` → `0b701cc818aca347273276b5863231fde2bd2007`.
- As Migrations 017, 018, 019 e 020 foram importadas e verificadas pelo proprietário no MariaDB da Hostinger. Não reimportar e não executar SQL remoto.
- Corrigidos: contratação idempotente após conversão, snapshots legais da versão publicada, contrato da carteira, QR Pix, idempotência de pagamentos por pedido, bloqueio de cobrança após pagamento e reprocessamento de webhook pendente.
- Validação local: lint, typecheck, suíte completa de testes, build, sintaxe Node.js e `git diff --check`. MariaDB, Mercado Pago real, persistência física online e homologação visual não foram executados neste ambiente.
- Após eventual merge autorizado, validar `/api/health`, `/api/runtime-config`, `/manifest.json`, contratação, pagamento de teste, QR Pix, documentos privados e carteira. Produção permanece bloqueada.

## Fase 7 — versão 0.9.2 — histórico

- Branch dedicada: `feature/0-9-2-contratacao-pagamentos`.
- Importar manualmente, nesta ordem, somente após conferência do proprietário: `database/updates/017_orders_payments_precheck.sql`, `database/updates/017_orders_payments.sql`, `database/updates/017_orders_payments_verify.sql`.
- A Migration 017 foi importada e verificada pelo proprietário; não há operação SQL remota autorizada nesta etapa.
- Antes da homologação, manter Mercado Pago em `TEST`, não habilitar produção e não registrar access token ou segredo em logs. O endpoint planejado de webhook é `/api/orders/webhooks/mercado-pago`.
- O SMTP pode ser configurado pelo painel `Administração → Integrações e APIs → SMTP`. A senha é armazenada somente como credencial criptografada; use o botão `Testar envio` com um endereço autorizado e não registre a senha nos chamados ou logs.
- Validar depois da publicação `/api/health`, `/api/runtime-config`, `/manifest.json`, login, recuperação do orçamento, revisão e criação idempotente do pedido. Pagamentos reais não fazem parte desta validação.
- Validação local da branch: 341 testes aprovados, lint, typecheck, build, sintaxe Node.js, `git diff --check` e validador estático da Migration 017. A execução MariaDB real ainda depende do phpMyAdmin da Hostinger.

## Hotfix 0.9.1 — publicação confirmada

- Branch `fix/0-9-0-public-plate-limits` publicada no GitHub e integrada na `main` pelo merge `d8e175f`; commit final da `main`: `1f5e950`. Rollback: `rollback-before-0-9-1` → `7350034`.
- Verificação HTTP realizada em 30/11/2026: `/`, `/api/health`, `/api/runtime-config`, `/manifest.json` e `/robots.txt` retornaram HTTP 200. `/api/health` informou `staging` e versão `0.9.1`; `/api/runtime-config` informou `allowIndexing=false`.
- `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` e CSP foram observados. O domínio não enviou HSTS nesta verificação; isso fica registrado como observação de infraestrutura, sem alterar a configuração nesta missão.
- Não foram executados SQL remoto, migrations, consultas reais à Simples API, limpeza de cache, reset de contadores ou alteração de credenciais. A homologação funcional/visual permanece sob responsabilidade do proprietário.

## Fase 6.2 — versão 0.8.5 — branch dedicada

- Branch: `feature/0-8-5-orcamentos-persistentes`; base: `476bacc452d999a6df2dc1f8fb4fb52084fb9bd4`; a integração na `main` aguarda autorização.
- A Migration 016 foi importada e verificada manualmente pelo proprietário no phpMyAdmin do banco `u891593158_doc` (MariaDB 11.8.9). Resultado: `migration_016_count = 1`, `budget_sequences`, `budgets` e `budget_public_tokens` presentes, sete colunas, duas configurações e zero duplicidades. Não reimportar.
- A versão 0.8.5 foi integrada na `main` pelo merge `ef32eba` e publicada em `origin/main`. A verificação HTTP posterior não resolveu `docmotor.online` neste ambiente; confirmar o deploy no painel Hostinger e testar os endpoints manualmente.
- A aplicação continua em staging, com noindex e headers de segurança. A chave da Simples API permanece somente no backend; nenhum teste local faz chamada real.
- Após a migration e o deploy, validar `/api/health`, `/api/runtime-config`, `/manifest.json`, os três formulários públicos e a recuperação por `/orcamento/recuperar/<token>`. Conferir também os logs de criação/recuperação sem PII ou credenciais.

## Hotfix 0.8.4 — branch preparada

- Branch: `fix/0-8-4-collation-publicacao`; versão `0.8.4`; rollback: `rollback-before-0-8-4` para a main anterior.
- O deploy deve ocorrer somente após autorização de integração. A inicialização executa manutenção conhecida dentro do backend: correção idempotente do legado comercial exato e preparação inicial de `OTHER_MODIFICATIONS` somente quando segura; não executa migrations ou SQL remoto.
- A manutenção usa lock MySQL, transação e auditoria. Não altera preços, comissões, configurações personalizadas, itens arquivados/desabilitados ou credenciais. O serviço ITL/CSV continua despesa externa.
- Após publicação, validar `/api/health`, `/api/runtime-config` e `/manifest.json`, além de `X-Robots-Tag: noindex, nofollow`, `staging`, `APP_DEBUG=false` e headers de segurança. Conferir nos logs privados os eventos `commercial_maintenance_completed` ou `commercial_maintenance_failed`, sem esperar credenciais ou dados pessoais.
- Nesta entrega não foi possível executar MariaDB localmente e não foi realizada validação online; registrar essas limitações na homologação.

## Pré-condição adicional para o deploy 0.8.4

- Antes de integrar na `main` ou iniciar o deploy, confirmar no hPanel/phpMyAdmin o backup do banco `u891593158_doc` realizado pelo procedimento disponível na hospedagem. O backup é obrigatório porque a inicialização corrige dados comerciais legados automaticamente.
- A rotina não executa migrations: usa uma conexão exclusiva para o lock, transação, auditoria e publicação inicial dos serviços `ENGINE_REGISTRATION`, `LOWERED_SUSPENSION` e `OTHER_MODIFICATIONS`. Não altera versões personalizadas, arquivadas, desativadas ou preços/comissões.
- Após o deploy, conferir os logs `commercial_maintenance_completed`/`commercial_maintenance_failed`, os três serviços públicos, seus orçamentos, `/api/health`, `/api/runtime-config`, `/manifest.json`, `staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag` e headers de segurança.
- Se o backup não puder ser confirmado, não publicar na `main`; registrar o impedimento e solicitar a confirmação do proprietário.

## Resultado online da publicação 0.8.4

- Commit na `main`: `626847eeccf36bf2a2f43c479c4e3f78b83c78ca`; rollback: `rollback-before-0-8-4` → `646801c`.
- Deploy automático confirmado após propagação: `/api/health`, `/api/runtime-config` e `/manifest.json` retornaram HTTP 200 e versão `0.8.4`.
- `/api/public/motor/definition`, `/api/public/suspension/definition` e `/api/public/modifications/definition` retornaram HTTP 200, confirmando os três formulários públicos disponíveis para iniciar orçamento.
- Ambiente staging e bloqueio de indexação preservados. Headers observados: `X-Robots-Tag: noindex, nofollow`, `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` e CSP.
- A confirmação foi feita por HTTP externo; não foram consultados logs privados da Hostinger porque o conector não está disponível nesta sessão. A execução da manutenção automática deve ser conferida nos logs após o processo reiniciar.

## Publicação 0.8.3 na main

- Commit publicado em `origin/main`: `b64d9ea681e7a26b91d337f75c9117d30344d804`.
- Rollback: `rollback-before-0-8-3` → `14a7196`.
- O deploy automático deve ser acompanhado no painel da Hostinger. Nesta sessão, o conector Hostinger não estava conectado e `docmotor.online` não resolveu por DNS; portanto, não há evidência técnica para declarar o deploy concluído.
- Após a propagação, validar `/api/health`, `/api/runtime-config`, `/manifest.json`, `X-Robots-Tag: noindex, nofollow`, `staging` e headers de segurança. Depois testar a publicação de um rascunho no painel sem repetir a regularização das cobranças.

## Hotfix 0.8.3 — publicação de serviços

- Branch dedicada: `fix/0-8-3-publicacao-servicos`, commit `27cf3385fafffe473f69e2b15b8aa74a6b64e3d5`; base/rollback: `14a7196` / `rollback-before-0-8-3`.
- O hotfix corrige a rota `PATCH /api/admin/service-versions/:versionId/status`, que deve responder JSON também em falhas de banco, auditoria ou transação. A publicação não executa SQL remoto nem regulariza cobranças.
- Após o deploy, testar no painel `Administração → Serviços e preços`: abrir um rascunho válido, clicar em `Revisar e publicar versão` e confirmar resposta de sucesso. Em falha, conferir `X-Request-ID` e os logs privados da Hostinger pelos eventos `unhandled_request_error`/etapa de publicação.
- Validar `/api/health`, `/api/runtime-config` e `/manifest.json`, mantendo `staging`, `ALLOW_INDEXING=false`, `APP_DEBUG=false`, `X-Robots-Tag: noindex, nofollow` e headers de segurança.
- A homologação funcional e visual continua sob responsabilidade do proprietário; não declarar conclusão por testes locais.

## Hotfix 0.8.2 — regularização comercial legada

- Código integrado na `main` pelo commit `9aa53b7`; rollback `rollback-before-0-8-2` → `841a4a4`. Na conferência de 29/11/2026, os endpoints ainda retornavam `0.8.1`, aguardando atualização automática da Hostinger.
- Não executar SQL remoto nem migrations. No painel, acessar `Administração → Serviços e preços → Revisar cobranças legadas`.
- Conferir a prévia dos nove códigos, valores preservados, status `DRAFT → PUBLISHED`, situação `INFORMED → FIXED`, `DOC_MOTOR` para `TRANSFER_FEE`/`MERCOSUR_PLATE_AUTHORIZATION` e nome `Taxa de modificação` para `TRANSFER_FEE`.
- Confirmar somente após revisar os serviços afetados. A operação não publica Motor, Suspensão ou Outras Modificações.
- Depois, em cada cartão de serviço, revisar a versão, cobranças visíveis e publicar explicitamente o rascunho/versão conforme a validação do backend.
- ITL/CSV deve permanecer sem valor e fora do orçamento.

## Publicação definitiva 0.8.1 — checklist operacional

- Publicação confirmada em 29/11/2026 pelo commit final `76f0954`; rollback `rollback-before-0-8-1` → `af46919`.
- Verificação HTTP confirmada: `/api/health`, `/api/runtime-config`, `/manifest.json` e `/api/services/catalog` responderam corretamente. `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy` e `Permissions-Policy` permaneceram ativos.
- Antes de habilitar cada serviço, confirmar no painel `Administração → Serviços e preços` que existe versão `PUBLISHED`, cobranças próprias ativas, vigentes, visíveis ao cliente e com valor efetivo.
- Para alterar valores ou visibilidade, criar um rascunho, editar o rascunho, revisar a prévia e publicar explicitamente. A API rejeita alterações diretas em vínculos publicados.
- Testar os três orçamentos públicos: `/orcamento/cadastro-de-motor`, `/orcamento/suspensao` e `/orcamento/outras-modificacoes`. Se a configuração comercial estiver incompleta, o endpoint deve responder `SERVICE_COMMERCIAL_UNAVAILABLE`, sem orçamento parcial.
- Após o deploy, verificar `/api/health`, `/api/runtime-config`, `/manifest.json`, `/api/services/catalog` e os headers de segurança. Manter `staging`, `ALLOW_INDEXING=false`, `APP_DEBUG=false` e `X-Robots-Tag: noindex, nofollow`.

## Hotfix final 0.8.1 — aguardando autorização de publicação

- Branch de trabalho: `fix/0-8-1-orcamentos-publicos`; a integração na `main` ainda não foi autorizada nesta etapa.
- A aplicação deve continuar em `staging`, com `ALLOW_INDEXING=false`, `APP_DEBUG=false`, `X-Robots-Tag: noindex, nofollow` e headers de segurança existentes.
- Não executar migrations ou SQL remoto. Não limpar `vehicle_lookup_cache` nem alterar credenciais, preços, comissões ou configurações comerciais persistidas.
- Após autorização e deploy, verificar `/api/health`, `/api/runtime-config`, `/manifest.json`, `/api/services/catalog`, `/api/services/*/editor` e `/api/services/*/simulate` para Motor, Suspensão e Outras Modificações. Confirmar que serviço publicado continua disponível enquanto houver rascunho e que cobranças externas não bloqueiam orçamento nem aparecem como cobrança Doc Motor.
- No painel administrativo, acessar `Administração → Serviços e preços`, criar/revisar rascunho antes de editar valores, validar prévia, publicar explicitamente e confirmar a disponibilidade pública. A conferência visual e online deve ser registrada somente após teste humano real.

## Hotfix 0.8.1 — preparado para homologação

- Branch: `fix/0-8-1-orcamentos-publicos`.
- Commits publicados: `9472809`, `aa11d73`, `b547cd6`, `5b319fb` e `74278df`.
- Base remota verificada: `origin/main` em `af46919`.
- Versão: `0.8.1`.
- Não executar SQL, migrations, limpeza de cache ou chamadas à Simples API para esta entrega.
- Após publicação autorizada, conferir `/api/health`, `/api/runtime-config`, `/manifest.json`, `/api/services/catalog` e as rotas públicas de orçamento. Confirmar `APP_ENV=staging`, `ALLOW_INDEXING=false`, `APP_DEBUG=false`, `X-Robots-Tag: noindex, nofollow` e headers de segurança.
- Se o PWA exibir bundle anterior, realizar recarga forçada e verificar o service worker/cache da hospedagem; não remover dados de banco nem invalidar o cache veicular.
- Homologação visual e confirmação do deploy devem ser registradas somente após conferência humana real.

## Fase 5.3 — versão 0.7.6 publicada

Alteração exclusivamente visual/frontend. Não foram executadas migrations, SQL remoto, limpeza de `vehicle_lookup_cache` ou chamadas reais à Simples API. Publicação confirmada em 29/11/2026 pelo commit `4b33acc`; rollback `rollback-before-0-7-6` → `4cd6ef4`. `/api/health`, `/api/runtime-config` e `/manifest.json` retornaram HTTP 200 e versão `0.7.6`, com `staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex, nofollow` e `robots.txt` com `Disallow: /`. A revisão visual automatizada ficou pendente por limitação do ambiente e deve ser feita manualmente pelo proprietário.

## Hotfix 0.7.5 — publicação confirmada

Alteração exclusiva de backend/frontend e contrato de resposta; não foi executada migration, SQL remoto, limpeza de `vehicle_lookup_cache` ou consulta real à Simples API. Publicação confirmada em 29/11/2026 pela implementação `669fe37`; commit final da `main`: `36a342a`; rollback `rollback-before-0-7-5` → `8c32d46`. `/api/health`, `/api/runtime-config` e `/manifest.json` retornaram HTTP 200 e versão `0.7.5`; runtime em staging, `allowIndexing=false`, `X-Robots-Tag: noindex, nofollow` e `robots.txt` com `Disallow: /`. A origem do cache não aparece no formulário e continua disponível no diagnóstico administrativo.

## Fase 5.2 — versão 0.7.4 publicada

Alteração exclusivamente de código e JSON normalizado existente; não executar migration ou SQL remoto. Após publicação, conferir `/api/health`, `/api/runtime-config`, `/manifest.json`, os cartões de identificação nos dois veículos do formulário de motor e `/api/admin/services/public-availability` com administrador. A integração pública continua desabilitada e o ambiente deve permanecer staging/noindex.

Publicação confirmada: merge `a6b4091`, implementação `b3171f1`, rollback `rollback-before-0-7-4` → `dbdfed2`. Em 29/11/2026, os endpoints públicos retornaram HTTP 200 e versão `0.7.4`; headers observados: `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin` e `Permissions-Policy` restritiva. A homologação visual continua sob responsabilidade do proprietário.

## Fase 5.1 — versão 0.7.3 publicada; aguardando atualização da Hostinger

Não executar SQL nem migrations nesta fase. A Migration 015 já foi aplicada pelo proprietário. A integração da Simples API permanece desabilitada até homologação controlada.

Após o deploy, conferir manualmente `/api/health`, `/api/runtime-config`, `/manifest.json`, `/api/services/catalog` e as rotas `/orcamento/cadastro-de-motor`, `/orcamento/suspensao` e `/orcamento/outras-modificacoes`. Confirmar que apenas serviços ativos, disponíveis ao cliente e com versão `PUBLISHED` aparecem publicamente, que nenhum orçamento é criado ao simular e que o ambiente continua staging/noindex.

Publicação registrada em 29/11/2026: merge `3d36090`, implementação `033d7ac`, correções incrementais `f42f588` e `f334d41`, rollback `rollback-before-0-7-3` → `6a6d219`. O domínio retorna `0.7.3` em `/api/health`, `/api/runtime-config` e `/manifest.json`, mantendo `staging`, `noindex, nofollow` e `robots.txt` bloqueado. As rotas públicas próprias para `MOTOR_V1`, `SUSPENSION_V1` e `MODIFICATIONS_V1` respondem `SERVICE_NOT_AVAILABLE` quando não há serviço publicado para cliente, sem fallback HTML. A homologação visual e administrativa continua pendente.

## Hotfix 0.7.2 — validação de placas publicada

Correção exclusivamente de código no endpoint de consulta veicular. Publicada na `main` pelo merge `c56014e`, implementação `362a956`; rollback `rollback-before-0-7-2` aponta para `5031aa3`. Não executar SQL, não criar migration e não reimportar migrations. Após o deploy, validar `DPS3654`, `DPS3G54`, `DPS-3654`, `dps3654`, `EVL5171`, `EVL5B71`, placas inválidas e bloqueio de motocicletas. A integração deve permanecer desabilitada durante a homologação.

## Hotfix 0.7.1 — Migration 015 aplicada e publicação realizada

O proprietário importou manualmente os três arquivos pelo phpMyAdmin e confirmou: banco `u891593158_doc`, MariaDB `11.8.9`, `schema_migrations_table_present=1`, `migration_015_count=1`, `duplicate_integration_codes=0`, tabela `integration_credentials` presente e inicialmente vazia. Não reimportar a Migration 015 nem a Migration 014.

No painel da Hostinger, configurar `API_CREDENTIALS_ENCRYPTION_KEY` como uma chave aleatória de 32 bytes, preferencialmente 64 caracteres hexadecimais. Não usar a chave da Simples API, senha do banco ou segredo de sessão. A variável deve permanecer somente no ambiente privado do backend; sem ela, o cadastro de novas credenciais será bloqueado.

Depois da importação, acessar `Administração → Integrações e APIs` (`/admin/chaves-api`). A chave cadastrada é criptografada no banco e nunca é retornada. A remoção informa que `SIMPLES_API_KEY` voltará a ser usada, caso exista. A integração continua desabilitada até ativação administrativa explícita.

A versão `0.7.1` foi integrada na `main` pelo merge `5f0943e`, com implementação `2f6ae5a`. Rollback: `rollback-before-0-7-1` aponta para `2963635`. A variável `API_CREDENTIALS_ENCRYPTION_KEY` foi configurada na Hostinger. A homologação administrativa ainda não foi declarada concluída.

## Fase 4.1 — versão 0.7.0 publicada para homologação

A integração foi publicada na `main` pelo merge `c129b75`, a partir da implementação final `9c8262c`. Rollback: `rollback-before-0-7-0` aponta para `6fbfc5cc90cf499869be9f9568ecdb517fa6d409`. A Migration 014 foi importada e verificada pelo proprietário. Não reimportar SQL nem executar SQL remoto pelo Codex. A flag permanece desabilitada e nenhuma consulta real deve ser feita antes da revisão contratual e autorização explícita.

Após eventual importação autorizada, conferir no painel `Integrações e APIs` a chave configurada sem exibição do valor, a flag desabilitada, TTLs e limites. Testar primeiro somente com mocks/local; a homologação online de uma consulta real exige dados fictícios, saldo aprovado e confirmação separada. O endpoint `/api/health` não comprova a importação da Migration 014.

Na verificação pós-publicação de 29/11/2026, os endpoints `https://docmotor.online/`, `/api/health`, `/api/runtime-config` e `/manifest.json` não puderam ser consultados pelo ambiente do Codex porque o DNS retornou “host não conhecido”. Isso não comprova falha da Hostinger; o proprietário deve conferir os endpoints diretamente. O PWA deve ser atualizado com recarga forçada/limpeza de cache somente se a interface anterior persistir.

## Versão 0.6.0 — Fase 3.21

Alteração de código e interface administrativa, sem migration e sem SQL remoto. Publicada na `main` pelo merge `1c86f6f`; rollback `rollback-before-0-6-0` aponta para `b78d04e26ef9619ce32f030a4265b897fc82f84e`. Após o deploy, conferir `/admin/servicos-e-precos` com administrador fictício: o diagnóstico deve exibir os três serviços, cobranças efetivamente persistidas e pendências sem inventar valores. Em `OTHER_MODIFICATIONS`, usar primeiro a prévia e confirmar somente se as cobranças existentes estiverem corretas; a operação cria DRAFT e não publica automaticamente.

O construtor legado permanece em `/admin/configuracao-servicos` para compatibilidade. Se o navegador mostrar a interface anterior, invalidar os assets/cache da Hostinger e recarregar; não há migration ou alteração de banco para resolver cache. Ambiente deve permanecer `APP_ENV=staging`, `ALLOW_INDEXING=false` e `APP_DEBUG=false`. Homologação visual não é comprovada pelo build local.

## Fase 3.20 C.2 — versão 0.5.8 publicada

Commit da `main`: `4debc8e`. Rollback: `rollback-before-0-5-8-20261128` aponta para `e72787e9797a45d89a33476d18ffce0c17a2b058`. Alterações exclusivamente de código e apresentação. Não executar SQL, não importar migrations e não reativar a Migration 013. Após o deploy, conferir os componentes de GNV, combustível e blindagem nos serviços de suspensão e Outras Modificações, mantendo o ambiente staging e o bloqueio de indexação.

## Fase 3.20 C.1 — versão 0.5.7 publicada

Commit da `main`: `fd10815`. Rollback: `rollback-before-0-5-7-20261128` aponta para `271dd1f1dcde742c9602974b5921f1653c8f3c42`. As alterações são exclusivamente de código e apresentação; não executar SQL, não importar migrations e não reativar a Migration 013. Após o deploy, conferir a nomenclatura `Taxa de modificação`, os checklists de cor/envelopamento e rodas/pneus nos dois serviços e a atualização do bundle PWA.

## Fase 3.20 — versão 0.5.6 publicada para homologação

A branch `feature/fase-3-20-outras-modificacoes` foi integrada na `main` pelo merge `7665cab`. O fluxo `MODIFICATIONS_V1` e o catálogo compartilhado não exigem SQL, migration ou importação pelo phpMyAdmin. Não importar a Migration 013. A homologação visual permanece pendente de conferência do proprietário.

Rollback: `rollback-before-0-5-6-20261128` aponta para `eef6d6b6e96a5ea7a3439ac22e1b14115019452e`.

O ambiente permanece staging, com indexação bloqueada. O PWA usa a versão `0.5.6`; se a interface antiga persistir, atualizar os assets/cache da Hostinger e recarregar o navegador.

## Versão 0.5.5 — publicada na main

A versão `0.5.5` foi integrada na `main` a partir da branch `fix/0-5-4-modificacoes-moto-textos`. Não exige migration ou importação pelo phpMyAdmin. Preços, comissões, banco existente e chamadas à Simples API permanecem inalterados.

Após o deploy, atualizar o navegador e, se necessário, limpar o cache da aplicação para confirmar os assets da nova versão. A homologação visual permanece sob responsabilidade do proprietário.

## Acabamento 0.5.4 — histórico da branch publicada em 0.5.5

A branch `fix/0-5-4-modificacoes-moto-textos` continha somente ajustes de formulário e validação de resposta e foi integrada na publicação 0.5.5. Não importar SQL nem executar migration.

Antes de eventual publicação, homologar uma modificação adicional com conformidade Sim, Não e Não sei informar; verificar descrição no resultado/PDF/WhatsApp e os quatro exemplos do aviso de motocicleta.

## Hotfix 0.5.4 — apresentação comercial — publicado

A versão `0.5.4` foi integrada na `main` pelo merge `264e7f7`. A alteração atualiza somente transformação/apresentação de resultados, PDF, impressão e aviso do formulário de motor. Não exige migration, importação phpMyAdmin ou alteração do banco. Preços, regras, comissões e chamadas externas permanecem inalterados.

Após a publicação autorizada, conferir em `docmotor.online` o cadastro de motor com potência igual, redução, aumento até o limite, alterações de cilindrada e combinações de potência/cilindrada. Verificar também suspensão, PDF e WhatsApp. A homologação visual não é comprovada pelo build local.

## Hotfix 0.5.3 — publicado na main

A versão `0.5.3` foi publicada na `main` pelo merge `25cb106`; sincroniza package, lockfile e manifest PWA. O ajuste remove a duplicidade do modal de análise manual e normaliza os dados do motor no backend antes dos cálculos. Não há migration, alteração de banco, SQL remoto ou chamada à Simples API.

O proprietário deve conferir o deploy em `docmotor.online` com dados fictícios. A homologação visual não é considerada concluída pelo build local. O PWA atual não possui service worker registrado; portanto a atualização depende do deploy dos assets e da invalidação/cache HTTP da Hostinger. A verificação HTTP pelo ambiente do Codex ficou pendente por falha de resolução DNS local.

## Hotfix 0.5.2 — regressões nos formulários híbridos — publicado

A branch `fix/0-5-2-regressoes-formularios` foi integrada na `main` pelo merge `4f528ed`. Atualiza somente frontend e contratos de código da suspensão/motor; não exige migration, importação phpMyAdmin ou alteração do banco. A versão do package, lockfile e manifest PWA está em `0.5.2`. Rollback: `rollback-before-0-5-2-20261128` (`6698565722d21afa8f7134a9623d6f59c57c3a28`).

Após o push da `main`, o proprietário deve conferir o deploy em `docmotor.online` usando dados fictícios. A homologação visual não é considerada concluída pelo build local. O PWA atual não possui service worker registrado; portanto a atualização depende do deploy dos assets e da invalidação/cache HTTP da Hostinger, não de uma migration de cache.

## Fase 3.19 — versão 0.5.1

A versão `0.5.1` foi integrada na `main` pelo merge `432bcf2` e publicada no GitHub para o deploy da Hostinger. O rollback é `rollback-before-0-5-1-20261127`, apontando para `8208c7e2943e1de59fbde23dab055a8bf3f8a256`. Não há migration nova, a Migration 013 permanece fora do fluxo ativo e nenhuma operação SQL remota foi executada.

O ambiente deve permanecer em `APP_ENV=staging`, `ALLOW_INDEXING=false`, `APP_DEBUG=false`, com o manifesto PWA em `0.5.1`. A propagação da Hostinger e a homologação visual devem ser confirmadas por HTTP e manualmente em `docmotor.online`; o push no GitHub não comprova sozinho o deploy.

## Fase 3.12

O código está na versão `0.4.8`, publicada na `main` no commit `3373ee5845ca0a25a6091c4f4fa715ec50281cb7`. A Migration 008 e, posteriormente, a Migration 009 foram importadas e verificadas manualmente pelo proprietário; não devem ser reexecutadas. A Migration 009 foi confirmada com cinco campos atualizados, registro único em `schema_migrations` e `migration_009_count = 1`. Rollback: `rollback-before-0-4-8-20261126` (`03d263d738df59e5e683464344b4d3de7caf4528`). O health check local não resolveu `docmotor.online`; a homologação funcional permanece pendente dos testes reais do proprietário.

Baseado na documentação oficial consultada em 25/11/2026: Hostinger Web Apps Node.js suporta planos Business/Unlimited e Cloud; presets React, Vite e Express; Node 18, 20, 22 e 24; deploy via GitHub; variáveis de ambiente no painel; e MySQL com `127.0.0.1`.

### Migration 010 — importação manual pendente

O erro `#1146 vehicle_modifications não existe` foi localizado no precheck antigo, não na criação da tabela: o arquivo consultava o catálogo antes da atualização. Depois, foram corrigidos o contexto de `PREPARE`/`EXECUTE` para phpMyAdmin, a consulta `SELECT id` ambígua na carga de opções e a ausência de aliases `name`/`description` na tabela derivada da carga de regras técnicas (`#1054`). Os três artefatos foram regenerados após a última correção. A ordem obrigatória permanece precheck somente leitura → update → verify. Não executar SQL remoto nem repetir a importação sem confirmar o estado parcial pelo precheck. A execução real em MariaDB não foi validada neste ambiente, pois não há cliente/servidor MariaDB descartável disponível.

O precheck inicial foi aprovado pelo proprietário em 27/11/2026, mas as tentativas seguintes deixaram execução parcial confirmada: cinco tabelas novas presentes, catálogo com 27 registros, uma versão do serviço, `quantity_expression` presente, `migration_010_already_registered = 0` e 5/7 campos específicos presentes. Antes da retomada, executar novamente o precheck atualizado; depois importar o arquivo corrigido e executar o verify. O agente não executa SQL remoto.

A primeira importação falhou posteriormente com `#1052` na subconsulta da carga de opções; o alias foi corrigido para `sv.id`. Como o erro ocorreu depois de DDL e seeds iniciais, executar novamente o precheck antes de uma retomada. A retomada só deve usar o SQL regenerado após o commit da correção.

O precheck de recuperação confirmou cinco tabelas novas, catálogo com 27 registros, uma versão do serviço, `quantity_expression` presente, migration ainda não registrada e 5/7 campos específicos presentes. Esse é o cenário parcial esperado após a falha; a retomada pode usar o SQL completo corrigido, sem excluir estruturas ou registrar a migration manualmente.

Após a correção dos aliases, uma nova tentativa encontrou `#4025` em `technical_rules.conditions`. A regra afetada foi `5A000000-0000-4000-8000-000000000006` (`Checklist compatível`), cujo JSON tinha fechamento incompleto no `all` externo após o `any` aninhado. Os três SQLs foram regenerados; o verify agora também informa a quantidade de regras esperadas cujo `conditions` passa em `JSON_VALID`.

Validação funcional posterior informada pelo proprietário: Migration 010 registrada com sucesso, verify com 53 consultas e estrutura completa (17 campos, 6 cobranças, 7 regras, 27 modificações e 54 vínculos de categoria). Não reimportar a Migration 010. A auditoria local também corrigiu o simulador para aplicar os escopos de categoria/UF persistidos no catálogo; esta alteração é de código e não exige nova migration.

## Configuração desta aplicação

1. Conectar o repositório GitHub na opção Node.js Web App.
2. Selecionar branch `main`, preset Vite/React para build ou Express para runtime conforme o fluxo exibido.
3. Node 20 (compatível com o desenvolvimento atual).
4. Build command: `npm run build`.
5. Entry file para runtime: `server/index.js`.
6. Adicionar variáveis pelo painel, nunca no repositório.
7. Validar o domínio, HTTPS e o caminho de fallback SPA.

8. Manter `NPM_CONFIG_INCLUDE=dev` no ambiente de build para garantir que ferramentas de compilação presentes em `devDependencies` estejam disponíveis durante o deploy.

## Variáveis de homologação

Configure diretamente no painel da Hostinger, sem versionar valores:

```text
NODE_ENV=production
APP_ENV=staging
ALLOW_INDEXING=false
APP_DEBUG=false
NPM_CONFIG_INCLUDE=dev
PORT=(fornecida pela Hostinger, quando aplicável)
DATABASE_URL=(MySQL da Hostinger; necessária para a Fase 2)
DB_POOL_SIZE=5
SMTP_HOST=...
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=...
SMTP_PASSWORD=...
SMTP_FROM=...
```

Não preencher senhas neste repositório ou nesta documentação. A instalação inicial da Fase 2 deve ser feita pelo phpMyAdmin conforme `database/README.md`, sem executar `node scripts/migrate.mjs` ou `node scripts/provision-admin.mjs` nesta etapa.

## Publicação da versão 0.4.6

- A branch `feature/fase-3-10-fluxo-resultado-pdf` foi integrada na `main` pelo merge `aa20697`; a atualização documental foi registrada em `c6a81e4`.
- A tag `rollback-before-0-4-6-20261126` aponta para o commit anterior da `main` (`3448cba`).
- A versão esperada após o deploy é `0.4.6`; o manifest PWA também está em `0.4.6`.
- Não há Migration 008, migrations automáticas no startup, SQL remoto ou reimportação da Migration 007 nesta publicação.
- A confirmação de deploy exige `/api/health` com `environment: staging`, `allowIndexing: false` e versão `0.4.6`; o push no GitHub isoladamente não comprova a propagação da Hostinger.
- A tentativa HTTP local de 26/11/2026 não resolveu `docmotor.online`; a homologação funcional permanece pendente de rede/DNS funcional e conferência manual do proprietário.

## Fase 3.11 — Migration 008 verificada

- A versão `0.4.7` está na branch `feature/fase-3-11-homologacao-simulador` e sua publicação foi autorizada.
- A causa da falha de motocicleta foi confirmada na configuração persistida de `engine.identification_mode`; os arquivos `008_motorcycle_visibility_consistency_precheck.sql`, `008_motorcycle_visibility_consistency.sql` e `008_motorcycle_visibility_consistency_verify.sql` foram gerados pelo comando oficial e importados/verificados manualmente pelo proprietário.
- Não executar novamente a Migration 008, não executar migrations anteriores, não usar `node scripts/migrate.mjs` e não executar SQL pelo backend. Evidências: `migration_007_registered=1`, `migration_008_count=1`, três updates concluídos, uma linha inserida e `motorcycle_mode_not_required=1`.
- A Migration 008 não altera preços, regras comerciais, usuários ou configurações de atendimento; apenas torna a aplicabilidade declarativa da identificação do motor consistente.
- A branch foi integrada na `main` pelo merge `365980a`; rollback local/remoto registrado na tag `rollback-before-0-4-7-20261126` apontando para `1b420c4`. Confirmar a propagação pelo `/api/health`; o push não é evidência suficiente de deploy.

## Fase 3 — implantação em duas etapas

O proprietário confirmou a importação da Migration 002 e das 23 tabelas no banco correto. Não reimportar a 002. Para esta missão, usar somente: (1) `database/updates/003_complete_engine_service_seed_precheck.sql`; (2) `database/updates/003_complete_engine_service_seed.sql`; (3) `database/updates/003_complete_engine_service_seed_verify.sql`. Só depois da confirmação da 003 o código do painel que depende dessas configurações poderá ser publicado na `main`.

A versão `0.3.0` foi publicada na `main` pelo commit `4f22ceb` (documentação final em `020b443`) e propagou na Hostinger. A validação HTTP confirmou `/api/health`, `/api/runtime-config`, `/api/services/catalog`, manifest, robots, headers, assets e `401` nas rotas administrativas sem sessão. Não importar migrations novamente.

Os arquivos manuais devem ser gerados localmente por `node scripts/generate-hostinger-sql.mjs u891593158_doc database/updates`. Eles iniciam com `USE \`u891593158_doc\`;` e `SELECT DATABASE()`, qualificam tabelas da aplicação e não dependem de SSH ou CLI MySQL. A 002 já foi aplicada; para a configuração complementar, usar somente a sequência da 003: precheck, `003_complete_engine_service_seed.sql`, depois verify. Não importar novamente a 002.

Não executar migrations no startup, não usar SSH como requisito e não importar o SQL Fase 3 em produção sem conferência do banco selecionado. Em caso de falha parcial, preservar o erro do phpMyAdmin e interromper a sequência.

## Checklist de testes online

### Hotfix 0.4.4 — diagnóstico do editor

- Não importar migrations nem executar SQL remoto.
- Após o deploy, abrir o construtor de serviços com uma sessão administrativa fictícia e registrar o `X-Request-ID`.
- Se ainda falhar, consultar os logs privados e localizar o primeiro evento ausente entre `editor.queries_completed`, `editor.*_mapped`, `editor.validation_completed`, `editor.response_built` e `editor.response_serialized`.
- O evento `editor_processing_failed` contém a etapa, `errorName`, mensagem original, código e stack; não deve ser exposto ao cliente.
- A homologação só será considerada concluída após carregar o construtor, simular e gerar o PDF comercial na Hostinger.

### Hotfix 0.4.5 — validação declarativa

- Não importar migrations nem executar SQL remoto; a correção é exclusivamente de código.
- Confirmar no `/api/health` a versão `0.4.5` após a propagação.
- Abrir o editor do serviço de cadastro de motor; o campo `motorcycle.compatibility_declaration` deve carregar sem `TypeError`.
- Depois, executar os cenários do simulador e gerar o PDF comercial com dados fictícios. A homologação permanece pendente até o proprietário confirmar esses três fluxos.

## Fase 3.4 — cadastro e mensagens

A versão `0.3.3` foi integrada na `main`. A Migration 004 foi importada manualmente no banco `u891593158_doc` e verificada pelo proprietário em MariaDB `11.8.9-MariaDB-log`. Não executar migrations no startup nem repetir a importação.

Após o deploy, confirmar por HTTP `version=0.3.3`, `APP_ENV=staging` e `allowIndexing=false`. A publicação do commit não é evidência de propagação da Web App.

Tentativa pós-publicação do commit `44ca973` nesta sessão: `Invoke-WebRequest` não resolveu `docmotor.online` em nenhuma das rotas testadas. Resultado registrado como propagação pendente, não como falha confirmada da Hostinger.

Em falha na aprovação administrativa, registrar o `X-Request-ID` devolvido pela API e consultar os logs privados da aplicação; o log estruturado informa código/estado SQL sem credenciais ou PII.

Na última tentativa automatizada local, `Invoke-WebRequest` não resolveu `docmotor.online`; essa limitação não é evidência de indisponibilidade da Hostinger. A conferência deve ser repetida de uma rede com DNS funcional.

Confirmar também que erros como `DOCUMENT_TYPE_MISMATCH`, `INVALID_DOCUMENT`, `REGISTRATION_CONFLICT`, `INVALID_CREDENTIALS`, `AUTHENTICATION_REQUIRED` e `INTERNAL_ERROR` aparecem em português claro na interface, sem expor os códigos.

## Fase 3.3 — correção do fluxo de parceiros

A versão `0.3.1` não exige migration. As migrations 001, 002 e 003 permanecem instaladas e não devem ser reexecutadas. Os commits `b99ed33` e `1d1bdeb` foram integrados na `main` e propagaram na Hostinger; `/api/health` retornou `version=0.3.1` e o bundle final `index-qbH4Hyei.js` foi entregue.

Validação funcional mínima, com contas fictícias e sessão autorizada:

- `/cadastro-parceiro` persiste empresa, responsável, vínculo `OWNER` e status `PENDING`.
- `/area-do-parceiro` leva anônimos ao login, pendentes ao `/aguardando-aprovacao` e ativos ao `/parceiro`.
- `/api/partner/status` retorna somente os dados da própria empresa e é inacessível sem sessão de parceiro.
- O administrador pesquisa/filtra parceiros e aprova, recusa, suspende ou reativa com confirmação e motivo quando aplicável.
- A alteração de status é refletida no usuário vinculado e registrada em auditoria.

Não considerar o push no GitHub como deploy concluído sem confirmar a versão no `/api/health`.

- [ ] Deploy da branch `main` concluído na Hostinger.
- [ ] `GET /api/health` retorna `status: ok`, `environment: staging` e a versão esperada.
- [ ] Header `X-Robots-Tag` contém `noindex, nofollow`.
- [ ] `/robots.txt` retorna `Disallow: /`.
- [ ] Página inicial carrega com banner de homologação.
- [ ] Fallback SPA funciona em uma rota amigável.
- [ ] Logo e imagens carregam sem 404.
- [ ] Links de WhatsApp abrem a mensagem correta, sem envio automático.
- [ ] Não há erros no console nem overflow em 360px e desktop.
- [ ] Nenhum dado real de cliente foi utilizado.

## Evidência técnica desta homologação

Os endpoints podem ser validados por `curl.exe` ou `Invoke-WebRequest`; não dependem de navegador automatizado. A conferência visual permanece manual quando o controle do navegador não estiver disponível.

Se o domínio continuar entregando `robots.txt` antigo, MIME `text/plain` no manifest ou não mostrar os novos headers após um push em `main`, verificar o histórico de deployments/auto-deploy no painel Hostinger e executar um redeploy manual. Não considerar o commit publicado como deploy concluído sem essa evidência HTTP.

## Limitações relevantes

Requests têm timeout de 120 s; não há WebSockets de entrada nem workers sempre ativos. Cron jobs existem, rodam em UTC e têm limite de 30 minutos. Uploads privados e documentos pessoais não devem ficar em `public` nem no cache offline. Limites específicos de upload e recursos variam por plano e precisam ser conferidos no painel contratado antes da Fase 8.

Se o código publicado estiver em `0.2.1`, mas um login com payload válido retornar `INTERNAL_ERROR`, verificar o histórico de deploy: o commit pode estar no GitHub sem ter sido aplicado pela Web App. Após o redeploy, consultar o diagnóstico de conexão; a instalação da estrutura deve seguir o procedimento manual pelo phpMyAdmin. Falhas de banco devem aparecer como `503 DATABASE_NOT_READY`.

## Migration 011 — Fase 3.14

A Migration 011 é incremental e necessária porque a regra persistida de `OTHER_STATE` para `LOWERED_SUSPENSION` não existia na Migration 010, além de atualizar os rótulos dos checklists. Não executar SQL remoto a partir do Codex. Depois da revisão e autorização, importar no phpMyAdmin, nesta ordem: `database/updates/011_suspension_form_usability_precheck.sql`, `database/updates/011_suspension_form_usability.sql` e `database/updates/011_suspension_form_usability_verify.sql`. O precheck e o verify usam somente SELECTs estáticos; não usam PREPARE/EXECUTE. O precheck deve mostrar `schema_migrations_table_present = 1` e `migration_011_registered = 0`; se a tabela-base não existir, interromper. Após o update, o verify deve retornar `migration_011_count = 1`, a regra `MANUAL_REVIEW` de prioridade 1 e uma única linha em `schema_migrations`.

## Diagnóstico temporário de conexão MySQL

## Publicação 0.4.10

A Fase 3.14 foi integrada na `main` pelo merge `f649d70c86e52a0f4fd15bb6617b149a35cf38ed`. O ponto de rollback é `rollback-before-0-4-10-20261127`, apontando para `cfffc8eaf055cb63633ae41d138e29af495169af`. As Migrations 011 e 012 foram aplicadas e verificadas manualmente pelo proprietário. A verificação HTTP pós-publicação retornou falha de resolução DNS (`curl: (6) Could not resolve host: docmotor.online`) neste ambiente; isso não comprova falha do deploy da Hostinger.

## Fase 3.15 — branch de desenvolvimento

A versão `0.4.11` foi integrada na `main` pelo merge `4778456` após as validações locais. O rollback é `rollback-before-0-4-11-20261127`, apontando para `addc007a5d4bfe3954ae3dd4949adffa9cca7f34`. A alteração é de navegação, parametrização de páginas e documentação; não há Migration 013 nem SQL remoto. A Hostinger deve atualizar a partir da `main`; a homologação funcional continua manual.

### Cache e PWA na publicação 0.4.11

O repositório não contém registro de Service Worker ativo nem cache offline de rotas autenticadas. O `public/manifest.json` deve ser sincronizado para `0.5.0`; não é necessário revogar um Service Worker anterior. Se a interface antiga permanecer após o deploy, conferir o horário de propagação, recarregar sem cache e limpar somente o cache HTTP do domínio no navegador. Não armazenar dados privados ou documentos em cache offline.

A versão 0.5.0 foi publicada na `main`. O health check online não foi confirmado pelo Codex nesta sessão porque a resolução DNS local de `docmotor.online` falhou; a validação funcional deve ser feita manualmente na Hostinger.

## Migration 012 — correção semântica aplicada

A auditoria da Migration 011 confirmou que os textos dos checklists foram atualizados, mas as regras 002 e 006 persistidas anteriormente ainda tratavam `YES`/`NO` como se a pergunta tivesse sentido negativo. A Migration 012 corrigiu essas condições: contato confirmado (`YES`) ou desconhecido (`UNKNOWN`) exige análise manual; ausência de contato (`NO`) é o valor favorável quando os demais requisitos são atendidos. O proprietário informou a aplicação e verificação bem-sucedidas no banco remoto. Não reexecutar a Migration 012 ou migrations anteriores. Os três arquivos são `database/updates/012_suspension_checklist_semantics_precheck.sql`, `database/updates/012_suspension_checklist_semantics.sql` e `database/updates/012_suspension_checklist_semantics_verify.sql`.

Na inicialização do `server/index.js`, a aplicação executa o diagnóstico privado usando o mesmo pool de `server/database.js`. Os resultados aparecem nos logs da aplicação Node.js da Hostinger: painel da Web App → logs/runtime logs da aplicação → reiniciar/redeploy → procurar por `[database-diagnostic]`.

O diagnóstico executa somente `SELECT 1 AS connected`, `SELECT DATABASE() AS database_name` e `SHOW TABLES`. Não cria tabelas, não executa migrations e não cria administrador. A senha, a URL completa e o conteúdo de `DATABASE_URL` nunca são registrados.

Status possíveis: `DATABASE_CONFIG_MISSING`, `DATABASE_CONFIG_INVALID`, `ECONNREFUSED`, `ETIMEDOUT`, `ENOTFOUND`, `ER_ACCESS_DENIED_ERROR`, `ER_BAD_DB_ERROR`, `DATABASE_CONNECTED`, `DATABASE_CONNECTED_EMPTY_SCHEMA` e `DATABASE_CONNECTED_SCHEMA_EXISTS`. Para schema vazio ou existente, o log inclui apenas o banco selecionado, o resultado de conectividade e a quantidade de tabelas.
# Migration 007 instalada e Fase 3.9 publicada

O proprietário confirmou a instalação e verificação da Migration 007 no banco `u891593158_doc`. Não reimportar a migration, não executar SQL remoto e não iniciar a Fase 4. A Fase 3.9 foi publicada na `main` pelo commit `fa90ef0539bce813a613151d90ab6fd0684fe02b`; rollback: `rollback-before-fase-3-9-20261126`. A homologação funcional online ainda depende de evidência HTTP e testes manuais do proprietário.

## Hotfix 0.4.3

O hotfix do editor deve ser publicado somente após `lint`, `typecheck`, testes, build e sintaxe Node.js. A publicação não exige nova migration. Após o deploy, validar no painel administrativo o carregamento do editor, a simulação e a geração do PDF; registrar falhas SQL pelos logs privados usando o `X-Request-ID` retornado pela aplicação.

Para o estado parcial confirmado, não excluir as colunas `manual_whatsapp`, `manual_team_name` ou `manual_message_template`; a Migration 007 usa `ADD COLUMN IF NOT EXISTS` e `ON DUPLICATE KEY UPDATE` para permitir a recuperação segura.

# Fase 3.14 — procedimento de homologação

A versão `0.4.10` foi integrada na `main`; a Migration 010 e as incrementais 011/012 estão instaladas no banco remoto conforme confirmação do proprietário. Não executar SQL, não reimportar migrations e não consumir a Simples API. A homologação manual dos dois simuladores, PDF, impressão e WhatsApp ainda deve ser realizada na Hostinger.

## Fase 3.16 / Migration 013

A versão 0.5.0 não inclui a Migration 013. Ela permanece suspensa e fora do fluxo ativo de instalação, geração SQL e deploy. Não executar SQL remoto nem importar essa migration. Os campos documentais da suspensão serão implementados no componente React próprio da próxima fase, sem migration para perguntas visuais.

O precheck e o verify são somente leitura. Não executar SQL remotamente pelo agente, não reimportar migrations anteriores e não integrar a branch na `main` antes de confirmar que o verify retornou os dois campos, seis opções e o registro da migration.
## Versão 0.5.9 — Fase 3.20 C.3

Publicação realizada na `main` pelo merge `40903cb`, preparada para homologação na Hostinger. A alteração é somente de aplicação: não exige importação SQL, não cria migration e não executa chamadas à Simples API. Após o deploy, limpar/invalidar o cache do PWA e conferir o `manifest.json` com versão `0.5.9`; a homologação visual deve ser feita diretamente em `docmotor.online`.
## Versão 0.5.10 — Fase 3.20 C.4

A alteração foi integrada na `main` pelo merge `6677d74` e é somente de aplicação; não exige importação SQL. Após o deploy, conferir a versão `0.5.10` no manifest, limpar/invalidar o cache do PWA e testar os fluxos de suspensão e `MODIFICATIONS_V1` como administrador e parceiro. Não executar migrations nem SQL remoto.
# Atualização 0.5.11

- Publicada na `main` pelo merge `d921a89`; a implementação está em `5a1dd1e` e o rollback é `rollback-before-0-5-11-20261128` (`53baaad`).
- Deploy normal da aplicação Node.js; nenhuma migration ou SQL remoto faz parte desta versão.
- Após o deploy, invalidar o cache do PWA apenas se a interface anterior permanecer carregada: fechar abas instaladas, atualizar o navegador e conferir o novo `manifest.json`/service worker.
- O parceiro somente terá acesso a Outras Modificações após o serviço estar ativo, disponível ao parceiro e com uma versão publicada contendo configuração comercial.
## Fase 0.10.0 — Migration 018

### Estado confirmado pelo proprietário

As Migrations 017, 018, 019 e 020 foram importadas e verificadas com sucesso no MariaDB da Hostinger. Não reimportar, não modificar o histórico e não executar SQL remoto como parte desta consolidação.

A branch `feature/0-9-2-contratacao-pagamentos` foi publicada no commit `36cc0431dfe3ed2449375a2dfcdf618e60ecd053`. A referência `rollback-before-0.10.0` aponta para `0b701cc818aca347273276b5863231fde2bd2007`, estado da `main` atualmente implantada. A `main` não foi alterada.

O diretório `PRIVATE_DOCUMENTS_DIR` deve apontar para armazenamento persistente disponibilizado pela hospedagem. A presença das tabelas não comprova, sozinha, a persistência dos arquivos entre deploys; esse ponto exige teste funcional online.

Pagamentos reais permanecem bloqueados em staging. A configuração de produção só pode ser aceita pelo backend quando o ambiente for `production` e `ALLOW_PRODUCTION_PAYMENTS=true`, após homologação legal e financeira.

O procedimento de importação abaixo é histórico e não deve ser repetido nesta versão. Antes de usar a contratação em uma instalação nova, a ordem é: `database/updates/018_legal_documents_and_acceptance_precheck.sql`, `database/updates/018_legal_documents_and_acceptance.sql` e `database/updates/018_legal_documents_and_acceptance_verify.sql`.

Após a confirmação, o administrador acessa `/admin/documentos-legais`, cria um rascunho com o texto integral, revisa e publica explicitamente. A publicação arquiva a versão anterior do mesmo tipo e não altera pedidos já existentes.

A Migration 019 deve ser importada somente depois da 018, na ordem `019_operational_documents_precheck.sql`, `019_operational_documents.sql` e `019_operational_documents_verify.sql`. Ela cria o checklist persistido do pedido e documentos privados; o diretório configurado em `PRIVATE_DOCUMENTS_DIR` não deve estar dentro de `dist` nem ser servido pelo Express.

A Migration 020 depende da 019 e cria a carteira e o ledger. Importar `020_partner_wallet_precheck.sql`, `020_partner_wallet.sql` e `020_partner_wallet_verify.sql`. Saques são apenas solicitações e pagamentos manuais administrativos; nenhum banco é acionado automaticamente.
# Etapa 0.10.1-A — fundação premium publicada no GitHub

A branch `feature/0-10-1-premium-foundation` foi integrada à `main` no merge `399b5c09c487e42f633ace2a50215fd8e468a523` e publicada no GitHub. O deploy automático da Hostinger não pôde ser confirmado nesta sessão porque `docmotor.online` não resolveu DNS. Não houve SQL remoto nem reimportação das Migrations 021/022.

Rollback de código: `rollback-before-0.10.1-premium-foundation` → `64c53ff7e166bca97b95a49f9f3f1a5f2b8e0968`. O rollback não deve reativar a geração antiga por sequência sem compatibilidade com os números já alinhados.

Pendência conhecida: o rollback histórico da Migration 021 contém marcador temporário superior a `VARCHAR(32)` e não deve ser utilizado sem correção e revisão.

Antes de publicar, revisar e executar manualmente pelo phpMyAdmin os artefatos da Migration 021 somente após backup e autorização específica: `database/updates/021_budget_order_number_alignment_precheck.sql`, `021_budget_order_number_alignment.sql`, `021_budget_order_number_alignment_verify.sql` e, se necessário, `021_budget_order_number_alignment_rollback.sql`.

## Recuperação da Migration 021

Com a 021 já registrada e o estado real contendo três pedidos desalinhados, não reimporte a 021. A recuperação 022 foi executada e verificada pelo proprietário: `migration_022_count = 1`, `orders_not_aligned = 0` e `duplicate_active_numbers = 0`. Não executar novamente a 022.

## Ajustes da home premium — branch de homologação

A branch `fix/0-10-1-premium-home-adjustments` foi integrada à `main` no commit `6dfe57bd8fa97430e10635e3763a3b3261b262a4`, acionando o deploy automático. Não há migration, SQL remoto, alteração de preços, checkout, pagamentos ou integração externa nesta entrega. Validar visualmente a hero, cards, FAQ, remoção da seção de confiança e o menu mobile em cliente anônimo e cliente autenticado.

## 0.10.3 — dashboards premium mobile

A entrega deve ser publicada primeiro na branch `feature/0-10-3-premium-app-dashboards`; esta etapa não autoriza merge na `main`. O build é servido pelo mesmo deploy Node/Vite existente, sem migration, SQL remoto ou alteração de configuração de banco.

Após eventual publicação autorizada, verificar `/api/health`, `/api/runtime-config` e `/manifest.json`, mantendo `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex` e Mercado Pago em `TEST`. A homologação visual dos dashboards deve ser feita nos viewports 320, 360, 390 e 430, com sessão de teste apropriada para cada perfil; não registrar como concluída sem conferência humana.
# Versão 0.10.7 — central de consultas

Publicação concluída na `main` em `746ff38ea5497e992ae8445b2d9a001b0a14c3c1`. O rollback `rollback-before-0.10.7` aponta para `9bff02f13507fbf0c604912fdf02330ffd144c4f`. O proprietário confirmou a importação manual e o verify da Migration 025 no banco `u891593158_doc` em 02/12/2026, MariaDB 11.8.9, com 89 consultas, 89 ativas, 27 UFs e sem duplicidades; o agente não executou SQL remoto nem reimportou a migration. O deploy foi confirmado por HTTP: `/api/health`, `/api/runtime-config` e `/manifest.json` retornaram `0.10.7`, com `staging`, `allowIndexing=false` e `X-Robots-Tag: noindex`. A homologação visual/WhatsApp permanece manual.
# 0.10.10 — instruções de homologação

- A correção foi validada localmente na branch `fix/0-10-10-modifications-homologation`; o fluxo não altera banco, migrations, preços, comissões ou carteira.
- Configuração comercial completa deve calcular os valores persistidos. Configuração incompleta, item não homologado, resposta negativa/desconhecida, outro estado ou combinação sem confirmação deve permanecer em análise manual, sem total e sem contratação/pagamento.
- Esta versão deve ser publicada somente na branch `fix/0-10-10-modifications-homologation` até autorização explícita para integração.
- Não há SQL ou migration para importar nesta entrega. A Migration 010 permanece histórica e não deve ser reexecutada.
- Após o deploy, testar `/modificacoes-veiculares` e `/orcamento/outras-modificacoes` no ambiente staging, além dos fluxos autenticados equivalentes.
- Revisar os 27 itens em `/admin/catalogo-modificacoes`; itens `A_CONFIRMAR`, incompatíveis ou incompletos devem resultar em análise manual.
- Preservar `ALLOW_INDEXING=false`, noindex, Mercado Pago `TEST`, credenciais, preços, comissões e regras técnicas.
# 0.10.11 — verificação operacional

Configure na Hostinger, sem versionar valores secretos:

- `SMTP_HOST=smtp.hostinger.com`
- `SMTP_PORT=465` e `SMTP_TLS_MODE=SSL_TLS`, ou porta `587` com `SMTP_TLS_MODE=STARTTLS`
- `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` e opcionalmente `SMTP_FROM_NAME`
- `PRIVATE_DOCUMENTS_DIR=/home/u891593158/domains/docmotor.online/private_uploads`

Depois do deploy, o administrador deve abrir Integrações e APIs → SMTP, confirmar a origem mascarada da senha, executar o teste autorizado de envio e conferir Integrações e APIs → Armazenamento privado. O diagnóstico testa criação, leitura e escrita de um arquivo temporário sem dados pessoais.

Documentos privados não devem estar em `public_html`, `dist`, `hbuilds` ou diretórios temporários. A persistência só é considerada comprovada após upload, novo deploy e recuperação autenticada do documento.

Para homologar documentos: envie um arquivo solicitado pelo pedido, confirme o registro em `/api/orders/:id/documents`, faça um novo deploy sem alterar `PRIVATE_DOCUMENTS_DIR` e recupere o arquivo por `/api/orders/:id/documents/:documentId/download` autenticado. Teste também com outro cliente e outra empresa; ambos devem receber `DOCUMENT_NOT_FOUND`/`ORDER_NOT_FOUND` conforme o escopo, sem acesso ao arquivo.

Não mova arquivos antigos automaticamente. Antes de qualquer migração manual, execute apenas um dry-run externo que liste `storage_key`, tamanho e SHA-256, valide que cada caminho resolve dentro de `PRIVATE_DOCUMENTS_DIR`, rejeite symlinks e compare a soma dos hashes; somente depois de revisão administrativa copie os arquivos preservando o `storage_key`, permissões 0700/0600 e faça nova verificação. Não apague a origem durante o dry-run.
- **0.10.14 — recuperação de senha:** antes da homologação, conferir `/recuperar-senha` com e-mail, CPF formatado, CNPJ formatado e CNPJ alfanumérico usando contas de teste separadas. Confirmar que a mensagem permanece uniforme para inexistente, conta desabilitada e colaborador não responsável; verificar recebimento no e-mail do cliente e do responsável `OWNER`. Não usar e-mails reais em testes automatizados. O endereço do link deve vir de `PUBLIC_APP_URL`/`APP_URL`; confirmar essa configuração no ambiente, sem confiar no cabeçalho `Host`.
