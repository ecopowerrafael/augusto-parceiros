# Status do projeto

## 0.20.13 — Identidade pública separada da marca

- `publicSiteName` representa o nome público indexável; `siteName` continua representando a marca comercial e o domínio não é alterado.
- Para uma configuração existente com `siteName = Despachante.Autos` e sem `publicSiteName`, a normalização efetiva usa `Despachante de Veículos`. O painel permite persistir um nome público personalizado sem migration.
- O HTML inicial usa `og:site_name = Despachante de Veículos`; o JSON-LD usa `WebSite.name = Despachante de Veículos` e `alternateName = Despachante.Autos`. PWA, ícones e logo permanecem independentes.

## 0.20.12 — SEO comercial da home

- O preset Despachante.Autos usa `Despachante Online | Despachante de Veículos em SP` e a meta description solicitada somente na rota `/`.
- O H1/subtítulo são aplicados como fallback de instalação apenas quando os campos da home ainda são os defaults legados; valores salvos pelo administrador não são sobrescritos.
- Canonical, Open Graph e JSON-LD institucional continuam sendo gerados no HTML inicial pelo servidor. Nenhuma migration ou SQL remoto foi executado.

## 0.20.11 — Correção da jornada de transferência

- `VehicleTransferTutorial` não fica mais vazio: possui estados explícitos de carregamento, erro e configuração incompleta, além de renderizar procurador, link oficial, tutorial e confirmação persistida.
- O endpoint do pedido informa o estado da tarefa operacional existente (`PENDING`, `SUBMITTED` ou `VALIDATED`) sem criar configuração paralela.
- O acompanhamento de `VEHICLE_TRANSFER` exibe a próxima pendência real de procuração/dados do comprador em vez de `Aguardando documentos` genérico.
- Validações autenticadas de navegador dependem de um ambiente local com sessão e configuração administrativa; não foram executadas em produção nem houve SQL remoto, pagamento ou deploy Hostinger.

## 0.20.10 — Fluxo de transferência veicular

- Branch dedicada: `feature/0-20-10-vehicle-transfer-workflow`; promoção prevista exclusivamente para `release/despachante-autos`.
- `VEHICLE_TRANSFER` agora usa jornada própria pós-pagamento, com abas de procuração digital e dados do comprador, sem bloquear por documentos genéricos ou endereço do requerente.
- Dados do comprador são gravados na estrutura operacional existente, com autorização, CSRF, auditoria e tarefa de conferência; alterações após emissão da ATPV-e ficam sob revisão administrativa.
- Não foi criada migration: a estrutura `service_order_operational_data` existente comporta o novo grupo operacional. SQL remoto, pagamentos e deploy não foram executados.

## 0.20.9 — SEO Authority 2.0

- A central pública `/ferramentas` reúne simuladores de transferência, motor, potência, oficinas, parceiros e representantes. Os componentes de remuneração são os já existentes e usam endpoints distintos para honorários de parceiros e comissão de representantes.
- A rota é exclusiva do preset Despachante.Autos, indexável somente quando `ALLOW_INDEXING=true`, com canonical e sitemap derivados da configuração SEO. O HTML inicial contém a explicação pública sem textos ocultos ou conteúdo específico para robôs.
- Não houve alteração de banco, valores financeiros, comissões, pedidos, main ou Doc Motor. O acervo editorial anterior foi preservado; os 20 conteúdos comerciais já aprimorados em 0.20.8 continuam sendo a primeira frente de autoridade desta versão.

## 0.20.8 — Refatoração qualitativa da central editorial

- Base local: `a29e1300231fa1822fdb3549c99565d4448f99e4`; promoção prevista exclusivamente para `release/despachante-autos`.
- Os 20 artigos já existentes de Negócios e oportunidades automotivas receberam formato editorial explícito, seções personalizadas, tabelas quando pertinentes, CTAs e simuladores distintos de parceiros e representantes. Nenhum artigo novo foi criado.
- O renderizador mantém fallback documental para os 130 artigos anteriores e passa a aceitar blocos com parágrafos, listas, tabelas, imagens e CTAs intermediários; a validação de conteúdo passou a suportar campos extensos por estrutura, preservando limites por item.
- A autoria dos 20 conteúdos retrabalhados é institucional e a revisão é editorial interna; não há alegação de vínculo oficial com órgãos públicos.
- Auditoria dos 130 artigos anteriores: foram preservados sem reescrita automática. A fila de prioridade é: (1) artigos com estrutura documental inadequada ao intento, (2) FAQs repetitivas ou predominantemente negativas, (3) referências e links a conferir, (4) conteúdos regionais que exigem evidência operacional. O relatório está em `docs/EDITORIAL-AUDIT-0.20.8.md`; não são inventadas métricas de posicionamento.
- Acervo mantido: 150 artigos publicados e 767 FAQs totais. URLs, canonical, sitemap, `lastmod` baseado em datas persistidas, áreas privadas e personalizações permanecem preservados. Nenhuma migration ou SQL remoto foi criado/executado.

## 0.20.7 — Expansão SEO comercial

- Base: `4ba1c90ca0317f8e131fe019c5f8b7aa5f05dde0`; publicação prevista exclusivamente em `release/despachante-autos`.
- Adicionadas as páginas públicas `/franquia-de-despachante` e `/representantes-comerciais`; `/seja-representante` e seu formulário direto permanecem preservados e fora do sitemap.
- Publicados 20 artigos e 100 FAQs em Negócios e oportunidades automotivas. O catálogo local contém 150 artigos e 767 FAQs totais, incluindo FAQs das categorias.
- CTAs apontam para cadastros, serviços e simuladores existentes; comissão de representante usa o endpoint próprio e não o endpoint de honorários de parceiros.
- Auditoria local cobre slugs, metadados, sitemap, canonical, fontes oficiais, roteamento SPA e isolamento do preset; não são inferidas métricas de posicionamento.
- Nenhuma migration, SQL remoto, alteração financeira ou mudança em `main`/Doc Motor foi realizada.

## 0.20.6 — Quinto e último lote editorial

- Base: `4c3873642bd3a2bcf77008b5112823a9702affa4`; promoção exclusiva prevista para `release/despachante-autos`.
- O acervo passa a 130 artigos e pelo menos 650 perguntas/respostas, com 20 novas pautas de despachante, vistorias e documentação especial.
- Os registros entram publicados diretamente, com SEO individual, data editorial, escopo, referências oficiais, FAQs, links relacionados e CTA contextualizado.
- A auditoria consolidada verifica títulos, descrições, slugs únicos, referências, HTML inicial, canonical, sitemap e exclusão de rascunhos/áreas privadas; não são inferidas métricas de posicionamento.
- Nenhuma migration, SQL remoto, alteração financeira ou mudança em `main`/Doc Motor foi realizada.

## 0.20.5 — Quarto lote: licenciamento e restrições

- Base: `8d4048712782916ecab98e0c4829ebeca24607b8`; promoção exclusiva prevista para `release/despachante-autos`.
- O acervo passa a 110 artigos e pelo menos 550 perguntas/respostas, com 20 novas pautas de licenciamento, débitos, bloqueios e restrições.
- Os registros entram publicados diretamente, com SEO, data editorial, escopo, referências oficiais, FAQs, links relacionados e CTA contextualizado.
- O texto não fixa valores, prazos, prescrição, descontos ou liberação; direciona cada pendência ao órgão responsável e preserva a consulta manual.
- Nenhuma migration, SQL remoto, alteração financeira ou mudança em `main`/Doc Motor foi realizada.

## 0.20.4 — Terceiro lote: suspensão e modificações

- Base: `92cedd75104d4fca2859381d367067cdd58a805b`; promoção exclusiva prevista para `release/despachante-autos`.
- O acervo passa a 90 artigos e pelo menos 450 perguntas/respostas, com 20 novas pautas de suspensão e modificações veiculares.
- Os registros entram publicados diretamente, com SEO, data editorial, escopo, referências oficiais, FAQs, links relacionados e CTA contextualizado.
- Os textos não inventam altura, potência, cilindrada, taxa, prazo ou aprovação; apontam a Resolução CONTRAN 916/2022, CTB, Senatran e Detran-SP conforme o tema.
- Nenhuma migration, SQL remoto, alteração financeira ou mudança em `main`/Doc Motor foi realizada.

## 0.20.3 — Segundo lote: transferência, compra e venda

- Base: `b72be61b3bb6025958d53e22541a5e45def10cdb`; branch de trabalho continua dedicada à publicação editorial e a promoção será somente em `release/despachante-autos`.
- O acervo passa a 70 artigos e pelo menos 350 perguntas/respostas: 30 artigos iniciais, 20 de motor e 20 de transferência.
- Os novos artigos entram publicados diretamente, com SEO individual, data editorial, referências oficiais, escopo SP, FAQs, links relacionados e CTA para o serviço existente.
- O conteúdo esclarece que o honorário inicial corresponde à comunicação de venda, não à transferência completa; recibo verde e situação desconhecida permanecem fora do fluxo inicial de contratação.
- Nenhuma migration, SQL remoto, alteração financeira ou mudança em `main`/Doc Motor foi realizada.

## 0.20.2 — Primeiro lote de conteúdo técnico de motor

- Branch: `feature/0-20-1-content-publication`, evolução da publicação 0.20.1.
- O primeiro lote adiciona 20 artigos publicados diretamente e 100 perguntas/respostas; o acervo total passa a 50 artigos e 250 perguntas/respostas.
- Os 20 artigos possuem autoria, revisão, referências HTTPS oficiais, escopo, data editorial e metadados SEO; defaults só preenchem campos vazios.
- O sitemap usa as páginas públicas indexáveis e emite `lastmod` quando há data real; áreas privadas e conteúdos não indexáveis permanecem excluídos.
- Nenhuma migration ou execução SQL foi necessária.

## 0.20.1 — Publicação direta do acervo editorial

- Branch: `feature/0-20-1-content-publication`, baseada no commit 0.20.0 `202ec5090d5f04a790263f08a4b4fc10f35a5182`.
- O acervo inicial contém 30 artigos e 150 perguntas/respostas; todos entram publicados e indexáveis conforme `ALLOW_INDEXING` e seus flags individuais.
- Sitemap dinâmico inclui conteúdos publicados/canônicos e `lastmod` apenas para datas persistidas reais; áreas privadas continuam fora e com noindex.
- Nenhuma migration é necessária: não houve alteração estrutural ou SQL remoto.

## 0.20.0 — SEO estratégico e autoridade editorial

- Branch: `feature/0-20-0-seo-authority`, baseada em `release/despachante-autos` no SHA local `c9f23adc87db3ed809e78c8ef293148a11a83be4`.
- Mapa editorial versionado em `shared/seo-authority-map.json`, sem criação de páginas municipais fictícias ou alteração de slugs.
- `/api/admin/seo-authority` calcula o diagnóstico por dados reais do acervo e permanece restrito a administradores ativos; Search Console é apenas preparado, sem métricas simuladas.
- Validações locais: 11 testes SEO/knowledge, branding guard, typecheck e lint aprovados. Chromium local validou HTML inicial, H1 dentro do root, canonical, noindex e ausência de overflow em 1440px e 390px para home, páginas regionais e guias.
- `npx vite build --minify false` foi aprovado. O `npm run build` padrão excedeu a memória disponível ao empacotar o chunk OpenCV; não houve erro de TypeScript ou Vite.
- Nenhum SQL remoto, deploy, consulta à Hostinger ou alteração em `main`/`release/despachante-autos` foi executado.

## 0.19.4 — Elegibilidade do recibo de transferência

- Homologação local concluída em MariaDB portátil 12.3.4: Migration 045 importada e reimportada sem duplicação, com invariantes de preço, pedidos, procuradores e tutoriais preservadas.
- Chromium local validou os três recibos nos fluxos cliente/parceiro em 1440px e 390px; recibo digital é contratável, recibo verde é inelegível e “não sei” encaminha para análise.
- Evidências em `docs/homologacao/0.19.4/`. Não houve SQL remoto, consulta à Hostinger, deploy ou alteração em `main`/`release/despachante-autos`.

## 0.19.3 — Gestão de serviços

- Em Serviços e preços, abra Configurar para gerenciar cada serviço. Na transferência, Fluxo operacional permite editar instruções de consulta manual para tarefas futuras. Procurações reúne dados, tutorial e prévia.
- A rota direta /admin/servicos/transferencia/configuracoes permanece administrativa e fora da indexação. A Migration 044 foi validada pelo proprietário na instalação Despachante.Autos. Sem nova migration.
- Evidências locais em docs/homologacao/0.19.3. Banco descartável com dados de teste, sem validação em produção.

## 0.19.2 — Transferência condicional e procuração eletrônica

- Branch: `fix/0-19-2-transfer-seo`, baseada em `8e819768087f310ea8e86a3613687bd0da13531c`; `main` e `release/despachante-autos` permanecem inalteradas.
- `SALE_DOCUMENT` agora depende da resposta do campo `transfer.document_type`; emissões necessárias ficam como tarefa operacional `TRANSFER_SALE_DOCUMENT_ISSUANCE`, sem documento fictício ou aprovação automática.
- Preparada a configuração privada `vehicle_transfer_settings` e o tutorial `vehicle_transfer_tutorial_steps`, com acesso autenticado, CSRF, validação de imagens, isolamento por pedido e confirmação auditada do cliente.
- Migration 044 e seis SQLs manuais foram preparados para `u891593158_doc` e `u891593158_despachante`; não houve SQL remoto, pagamento ou deploy.
- Homologação online e importação da Migration 044 continuam pendentes; a validação local deve incluir a suíte direcionada, build e capturas Chromium.

## 0.19.1 — Transferência de veículo

- Branch: `feature/0-19-1-vehicle-transfer`, baseada no SHA local da versão 0.19.0 solicitada; `main` e `release/despachante-autos` não foram alteradas.
- Serviço declarativo com formulário compartilhado, honorário inicial configurável para comunicação de venda, disponibilidade inicial em SP, bloqueio por ausência de Gov.br prata/ouro e consulta manual de débitos persistida no snapshot.
- A Migration 043 foi preparada com SQLs manuais para `u891593158_doc` e `u891593158_despachante`; nenhum SQL remoto, pagamento real ou deploy foi executado.
- Validação oficial usada como referência: [Procurador no Detran-SP](https://servicos.sp.gov.br/fcarta/E1D0F0ED-684A-4496-B716-F56FFE1D253A) e [Transferência de propriedade de veículo](https://servicos.sp.gov.br/fcarta/859FFA63-4EEB-472A-843B-F9595D5AAA32). O conteúdo novo permanece em rascunho até revisão editorial.

## 0.19.0 — Central de conhecimento veicular

- Branch: `feature/0-19-0-knowledge-center`, baseada na versão 0.18.12 de `release/despachante-autos`.
- Entrega local: 12 categorias, 30 artigos prioritários completos e 150 perguntas/respostas em estado editorial de rascunho; a publicação depende de autor, revisor e conferência das fontes.
- Rotas públicas e HTML sem JavaScript foram validados localmente em Chromium desktop/mobile. O painel `Conteúdo e SEO` foi capturado com o componente real e CSS global.
- A Migration 042 foi preparada e validada em MariaDB portátil 12.3.4; os SQLs são para importação manual e não foram executados remotamente.
- Validações locais: testes direcionados, suíte de SEO, autenticação administrativa, concorrência de publicação, typecheck, lint, branding guard, build e `git diff --check`.
- Nenhuma alteração foi feita em `main` ou `release/despachante-autos`; não houve deploy, consulta online, pagamento ou operação financeira.

## 0.18.12 — Comissão do simulador de representantes

- `RepresentativePublicLandingPage` consulta apenas `/api/public/representative-program` e reutiliza `commissionAmountCents` para o cabeçalho e `RepresentativeEarningsCalculator`.
- A fórmula foi validada com comissão de R$ 75,00: R$ 4.500,00, R$ 9.000,00, R$ 13.500,00, R$ 27.000,00, R$ 54.000,00 e R$ 351.000,00 acumulados no cenário de crescimento direto.
- Testes direcionados: 11/11 aprovados. Capturas locais desktop/mobile e relatório em `docs/homologacao/0.18.12-representative-earnings/`.
- Nenhum SQL, pagamento, consulta online, deploy ou alteração na `main` foi executado.

## 0.18.11 — Simulador acumulado na página correta

- `RepresentativePublicLandingPage` reutiliza `EarningsCalculator` em `/seja-representante#simulador`; a implementação de `/parceiros` continua usando o mesmo componente e contrato público de comissão.
- Teste de regressão cobre a rota correta, 12 colunas do gráfico, 12 linhas da tabela, projeção acumulada, meta de 22 parceiros por mês e crescimento opcional dos serviços diretos.
- Capturas Chromium locais desktop/mobile serão registradas em `docs/homologacao/0.18.11-representative-earnings/`. Nenhum SQL, pagamento, deploy ou alteração na `main`/Doc Motor foi executado.

## 0.18.10 — Limpeza de assets institucionais

- As dez imagens institucionais legadas removidas localmente ainda não estavam no release `bc18cc1`; foram mantidas excluídas e incluídas nesta versão, sem restauração.
- `BrandLogo`, defaults, manifestos, favicon, PDF local e scripts de homologação não dependem mais de `public/assets/brand` ou `public/icons`; assets cadastrados continuam sendo lidos de `/media/brand/`.
- Package, lockfile, CHANGELOG e STATUS estão versionados em `0.18.10`. Validação final inclui build, referências, manifest, service worker, branding guard e testes direcionados.

## 0.18.9 — Central CRM de orçamentos

- Branch `fix/0-18-9-partner-menu`, preservando o menu do parceiro e o sitemap corrigidos no mesmo branch.
- `/parceiro/orcamentos` usa a referência visual `orcamentos-crm.html` com dados reais de `/api/budgets`, escopo autorizado por parceiro, indicadores transparentes, filtros, ordenação da página, paginação, detalhe lateral e ações existentes.
- O filtro `financialStatus` foi conectado ao endpoint compartilhado de orçamentos para CLIENT/PARTNER sem alterar regras financeiras ou schema; a contagem usa o mesmo vínculo autorizado.
- Chromium local em 1440×900 e 390×844 confirmou a tabela/cards, painel de detalhes, seleção de novo orçamento e ausência de overflow horizontal. Capturas em `docs/homologacao/0.18.9-partner-budgets/`.
- Suíte completa: 932 testes aprovados em 131 arquivos. Typecheck, lint, build, branding guard, testes direcionados, captura Chromium e diff-check aprovados. Nenhum SQL remoto, merge, deploy, pagamento ou consulta online foi executado.

## 0.18.9 — Menu de serviços do parceiro

- Branch `fix/0-18-9-partner-menu`, baseada em `0d75b59d933cb033ce622d4f0ad986513a0cac38`.
- `roleNavigation('PARTNER')` agora entrega `Início`, Cadastro de motor, Regularizar suspensão e Outras modificações nessa ordem; o desktop e o drawer mobile/PWA consomem essa mesma fonte.
- Teste direcionado verifica a ordem e a preservação dos itens restantes. Nenhuma regra, permissão, rota ou estrutura de banco foi modificada.
- O sitemap usa a rota Express antes dos arquivos estáticos e agora inclui páginas públicas sem override de indexação somente quando `ALLOW_INDEXING=true`; `false` explícito, páginas privadas e instalações staging continuam fora.
- `/parceiros` mantém a landing existente e recebeu somente o simulador acumulado: 10 parceiros/mês por padrão, cenários de 3/6/12 meses, 12 meses detalhados, crescimento opcional de serviços diretos e meta de 22 parceiros/mês. A comissão permanece dinâmica via `/api/budgets/partner-earnings`.
- Teste direcionado 6/6, typecheck, lint, build e Chromium local 1440×900/390×844 aprovados. Capturas em `docs/homologacao/0.18.9-partner-earnings/`. A limpeza de assets 0.18.10 permaneceu fora do commit.

## 0.18.8 — Redesign profissional de representantes

- Branch `fix/0-18-8-representative-design`, baseada em `36c8acdc8a4e7a29aaaf1154114df69cc7fc542a`.
- As rotas públicas `/seja-representante` e `/seja-representante/cadastro` receberam composições independentes inspiradas nos modelos fornecidos; as demais páginas não foram alteradas.
- `/api/public/representative-program` expõe somente a comissão pública vigente para o simulador. O cadastro continua usando os endpoints e controles existentes, com perfil `REPRESENTATIVE/PENDING`, Google e aceite explícito.
- A marca é renderizada por `BrandLogo`, sem filtros de silhueta; o CSS é escopado aos prefixos `rep-program-*` e `rep-signup-*`. As páginas seguem fora de menus/sitemap e com `noindex,nofollow`.
- Chromium local: quatro capturas reais (landing/cadastro em desktop e mobile), sem overflow; checkboxes calculados em `17px × 17px`. Typecheck, lint e build aprovados. Nenhum SQL, pagamento, migration, merge ou deploy foi executado.

## 0.18.7 — Cadastro exclusivo de representantes

- Branch `feature/0-18-7-representative-registration`, baseada em `6d5887138bb7bea99b84d97d61beb633cfd55b09`.
- `/seja-representante` e `/seja-representante/cadastro` são acessíveis somente por URL direta, fora do menu, rodapé e sitemap, com `noindex,nofollow`.
- O cadastro público reutiliza o fluxo de representante, cria `REPRESENTATIVE/PENDING`, mantém CPF/CNPJ opcional no início, aceita Google e não autoaprova.
- A central administrativa recupera os botões de novo usuário/cliente/parceiro/representante com modal contextual, empresa, comissão e status, preservando auditoria e estruturas existentes.
- Chromium local capturou `/admin/usuarios`, `/admin/clientes`, `/admin/parceiros`, `/admin/representantes`, `/seja-representante` e os quatro modais em 1440×900 e 390×844, sem overflow. O logo da landing recebeu limite responsivo isolado.
- MariaDB portátil 12.3.4 executou `scripts/test-user-management-db.mjs` via helper descartável: seis conversões, rollback, concorrência, financeiro, Google, sessões e autorização aprovados. Nenhum SQL remoto, pagamento ou deploy foi executado.

## 0.18.6 — Gestão de usuários e CRM comercial

- Branch `feature/0-18-6-user-management`, baseada em `38f141119d36fd383462d23879e9450bc857fc10`.
- Criada a central compartilhada de usuários com filtros por perfil/status/período, busca por dados cadastrais e vínculos, paginação, ficha administrativa, edição, status, recuperação e auditoria.
- Conversões CLIENT/PARTNER/REPRESENTATIVE são transacionais, preservam `user_id`, perfis antigos, empresas, carteiras, ledger, saques, indicações e sessões revogadas. ADMINISTRATOR não pode ser convertido.
- A saída de parceiro exige outro responsável parceiro ativo ou transferência explícita; vínculos de representante podem ser transferidos com histórico encerrado, sem apropriação ou comissão retroativa. Comissão personalizada e CPF/CNPJ usam validações/configurações existentes; concorrência exige a função esperada e falha sem sobrescrever a primeira conversão.
- Migration 042 não é necessária: `users`, perfis, empresas, vínculos, carteiras, sequências e `audit_logs` já existem nas estruturas aplicadas. As conversões criam apenas o perfil/associação faltante dentro da transação.
- Typecheck, lint, build, branding guard, teste direcionado e integração descartável MariaDB `12.3.4-MariaDB` aprovados. A suíte completa fechou com 929 testes aprovados em 130 arquivos, sem testes ignorados. A distribuição portátil reutilizável fica em `.local/mariadb-12.3.4/mariadb-12.3.4-winx64`; cada execução usa banco descartável em loopback e não acessa banco remoto.
- Capturas locais da central, detalhes e conversão em 1440×900, 1920×1080 e 390×844 estão em `docs/homologacao/0.18.6-user-management/`.

## 0.18.5 — Entrada unificada pelo Google

- Branch `fix/0-18-5-google-auto-login`, base `9a1e770632e64d9b4de4205680f409b4d677b1a4`. O proprietário confirmou a aplicação manual da 041 no Despachante.Autos com `MIGRATION_041_OK`. Sem nova migration, alteração de credenciais ou mudança nas regras financeiras.
- [Matriz de vinculação e roteiro local](AUTENTICACAO-E-PERMISSOES.md). Cliente novo aceita os termos no fluxo de entrada. Cadastros comerciais mantêm análise. Clientes vinculados retomam o orçamento pendente.
- MariaDB 12.3.4 descartável, com HTTP local, tokens assinados de teste, SMTP em memória e dez pares de cadastros simultâneos. Validados conflito entre identidades, recusa de contas bloqueadas, rollback em falha de auditoria e preservação de indicações.
- Chromium com fixtures locais em desktop, Android emulado e modo PWA simulado. Pendente de homologação da nova jornada com conta Google e entrega de e-mail reais.

## 0.18.4 — Login Google e cadastro simplificado

- Branch `feature/0-18-4-google-auth`, base `ce756a7183f812003cfe9c1b2c5dfe6b3f062f87`. Cadastro inicial de cliente sem CPF ou telefone obrigatórios, complementação na contratação e vínculo Google mediante confirmação de titularidade. Aprovação comercial e atribuições anteriores preservadas.
- A suíte passou com 922 testes em 129 arquivos. Migration 041, reimportação, autenticação HTTP e indicações verificadas em MariaDB 12.3.4 e MySQL 8.0.46 descartáveis. Tokens de teste assinados localmente com certificados de teste. Nenhum banco remoto atualizado.
- [Roteiro, SQLs por instalação e capturas](0.18.4-google-auth.md). Pendente de importação manual e homologação com Client ID autorizado, conta Google real, Android físico e PWA instalada. Indexação, entrega de notificações e processamento financeiro permanecem inalterados.

## 0.18.3 — Compatibilidade do BI com MariaDB

- Branch `fix/0-18-3-admin-bi-mariadb`, base `a97ad59def8b57701fb341cb1394360ad1c903f9`. O alias de conversão nos rankings provocava erro 1064 no MariaDB 12.3.4. [Diagnóstico e reprodução](0.18.2-admin-bi.md).
- HTTP 200 local para `/api/admin/bi?period=month&sort=revenue` no MariaDB 12.3.4 com 20 tabelas derivadas das migrations até 040 e no MySQL 8.0.46 com esquema mínimo. Dados sintéticos. Uma falha induzida na consulta de carteira preservou os demais resultados nos dois servidores.
- 911 testes aprovados em 128 arquivos. Typecheck, lint, build e branding guard aprovados. Playwright local em 390, 801, 1024, 1440 e 1920 px, incluindo resposta parcial no desktop. Sem migration ou mudanças financeiras. A requisição original de produção não foi consultada.

## 0.18.2 — CRM e BI administrativo

- Branch `feature/0-18-2-admin-business-intelligence`, base `abae2ef3e08bca7f0d75aa380b0b3b2483f0c762`. Sem migration ou alteração do motor financeiro.
- Suíte local com 910 testes aprovados em 128 arquivos. Agregações executadas em MySQL 8.0.46 descartável. Capturas com dados sintéticos e critérios em [BI administrativo](0.18.2-admin-bi.md).
- Sem validação na instalação remota. Confirmar cobertura das tarifas, custos de consultas em volume real e compatibilidade do servidor de destino antes da promoção.

## 0.18.1 — Correção visual na branch dedicada

- Branch `fix/0-18-1-notification-layout`, baseada em `d22103a5fab7adb2e917a4511fd186aa0f552dc0`.
- O compositor administrativo usa diálogo compacto com estilos isolados, canais selecionados por padrão e layout responsivo; backend, fila, consentimento e transportes não foram alterados.
- Chrome local em 1440×900 e 390×844 com sessão administrativa e API simuladas. Após o build, reproduzir com `node scripts/capture-notifications.mjs`. Capturas em `docs/homologacao/0.18.1/`. Recursos externos bloqueados, fontes locais de fallback e nenhum envio real.
- 49 testes direcionados, typecheck, lint, build, branding guard e verificação do diff aprovados.

## 0.18.0 — Preparação de lançamento em branch dedicada

- Branch `feature/0-18-0-production-launch`, baseada em `04a8fea01e1157e4a77a375dc583f9ba87b8437e`.
- `/admin/notificacoes` ganhou editor fechado por padrão, indicadores e estilo próprio; a prévia respeita os canais selecionados.
- A ativação de `ALLOW_INDEXING=true` e `NOTIFICATIONS_LIVE_DELIVERY=true` permanece uma decisão operacional da instalação, não foi aplicada pelo código.

## 0.17.9 — Central de comunicação em branch dedicada

- Branch `fix/0-17-9-notification-center`, baseada em `6c3ba795f6df212d86cdb058e9b75b9b29aa3554`.
- O painel exibe métricas reais da fila e dos transportes; campanhas persistidas despertam o worker sem bloquear a requisição.
- Preferências promocionais permanecem separadas das categorias operacionais.

## 0.17.8 — Ativação Push em branch dedicada

- Branch `fix/0-17-8-notification-experience`, baseada em `2332675d5c2a15f8a3e4c140de5abf1c9b6d5f05`.
- A ativação usa a estrutura existente de VAPID, Service Worker, subscriptions e preferências; não houve migration nem alteração financeira.
- Permissão nativa somente após clique explícito; adiamento não repete o modal a cada navegação.

## 0.17.7 — Simplificação operacional em branch dedicada

- Branch `fix/0-17-7-operational-experience`, baseada em `fcc571dc1934eca217df910b7a4079048591f505`.
- A vitrine de mídias usa `/parceiro/midias-divulgacao` para parceiros e `/representante/divulgacao` para representantes.
- O endpoint documental preserva RECEIVE/APPROVE legados e adiciona `RECEIVE_AND_APPROVE` em transação única, sem criar arquivo fictício.
- Pagamentos, saques, notificações reais, SQL remoto, migrations, merge e deploy não foram executados.

## 0.17.6 — Integração de mídias e publicação comercial em branch dedicada

- Branch `fix/0-17-6-commercial-prices`, baseada em `4151b6a7841546632165c3f01c0f7ad9afd8ac73`.
- Divulgação de parceiros e painel do representante reutilizam o catálogo autenticado de mídias publicadas, exibindo até três prévias personalizadas e acesso ao catálogo completo.
- A integridade da clonagem de versões compara cobranças efetivas, preservando a exclusão intencional de itens inativos/arquivados e recusando perdas dos demais componentes.
- A publicação de preços fecha o diálogo em falha, mantém os valores digitados e impede chamadas concorrentes.
- Pagamentos reais, SQL remoto, migrations, saques, disparos, merge e deploy não foram executados.

## 0.17.5 — Central de marketing premium em branch dedicada

- Branch `feature/0-17-5-marketing-premium`, baseada em `7605dc7a4f363761d550aa9c227dc2d5b9308955`.
- A central `/admin/midias-divulgacao` usa editor modal em três etapas, indicadores, filtros, busca e cards compactos; mídias existentes permanecem preservadas.
- A miniatura pública agora reutiliza a composição personalizada do QR do download, sem compartilhar cache entre usuários.
- O diagnóstico financeiro continua somente-leitura; reconhecimento de créditos históricos exige aprovação, lastro e a rotina financeira transacional existente.
- SQL remoto, pagamentos, disparos e deploy não foram executados.

## 0.17.4 — Correção da central de mídias em branch dedicada

- Branch `fix/0-17-4-marketing-media-regressions`, baseada em `e5b8471c9da5c9ebff043ede6bb2c2dbf7111985`.
- O endpoint administrativo agora entrega URLs privadas para original e thumbnail; o editor usa a imagem original como fundo e preserva a escala de coordenadas da arte.
- A entrega personalizada valida QR legado string/objeto, gera PNG somente quando necessário e informa Content-Type/Content-Disposition consistentes.
- O catálogo não baixa respostas JSON como imagens: valida HTTP e MIME e usa Web Share API com arquivo real ou download controlado.
- Validados `server/marketing-media.test.js` (4 testes), typecheck e diff-check; a validação HTTP autenticada real e a homologação online permanecem pendentes, pois nenhum deploy ou acesso ao banco remoto foi executado.

## 0.17.3 — Correções de rotas e auditoria financeira em branch dedicada

- Branch `fix/0-17-3-production-regressions`, baseada em `4101d08ca7d9ec4bd29520f9b1dcc161105c574a`.
- As rotas protegidas `/admin/midias-divulgacao`, `/parceiro/midias-divulgacao`, `/representante/divulgacao` e `/admin/notificacoes` foram incluídas no registro que autoriza a entrega do SPA; a autorização continua no painel autenticado.
- `StatusPage` passa a usar `brand.siteName`, eliminando o texto comercial fixo.
- O diagnóstico `docs/diagnostico-financeiro-jose-0.17.3.sql` contém somente SELECTs qualificados para `u891593158_despachante`; não houve SQL remoto, alteração financeira, merge ou deploy.
- A auditoria confirmou no código que carteira, extrato, saques e relatório filtram o ambiente derivado de `APP_ENV`; créditos TEST antigos ficam ocultos em produção, mas sua existência/exclusão ainda requer conferência somente-leitura. Nenhuma regularização foi executada.

## 0.17.2 — Central de mídias e divulgação em branch dedicada

- Branch `feature/0-17-2-marketing-media`, baseada em `c81afe55de76d72ddffb9144255d3f01cb253ee5`.
- O catálogo `/admin/midias-divulgacao` usa armazenamento privado persistente e a mesma política de sessão/CSRF do painel administrativo.
- Parceiros e representantes recebem somente mídias publicadas para seu público; o download compõe o QR no backend com o vínculo da conta autenticada.
- Migration 040, precheck, verify, instalador consolidado e gerador portátil foram preparados para importação manual. A execução MariaDB real, SQL remoto, pagamentos, disparos e deploy permanecem pendentes.
- O editor de QR agora calcula coordenadas na resolução original, limita arraste/redimensionamento à arte e sincroniza campos numéricos e JSON. A suíte completa foi estabilizada em 894/894 testes, sem regressões atribuídas à 0.17.2.
- A leitura independente do QR foi aprovada para a arte 1055×1491. Os SQLs Hostinger de 039/040 foram regenerados e seus verifies reforçados; nenhuma migration foi executada remotamente.

## 0.17.1 — Indicação direta de clientes por representantes

- Implementação em `feature/0-17-1-representative-direct-referrals`, baseada em `dbda0b4769f8eecfcbbda443acc0a6ac18d8ba20`.
- A atribuição direta usa `representative_client_referrals`, uma entidade separada das indicações de parceiros. O vínculo é único por cliente, protegido por janela de atribuição e não substitui vínculo existente.
- Orçamentos de clientes indicados diretamente carregam a comissão configurada do representante no snapshot; a liberação continua dependente de pagamento confirmado e conclusão, usando a idempotência existente do ledger.
- `/repNNNN` apresenta escolha; `/repNNNN/cliente` e `/repNNNN/parceiro` preservam o código durante a navegação. O link legado continua funcionando.
- Migration 039, precheck, atualização e verify portáveis foram preparados. A importação manual deve ocorrer após o precheck e antes da ativação das rotas; não houve SQL remoto, pagamento, disparo real, merge ou deploy.

## 0.17.0 — Central de notificações implementada na branch dedicada

- Branch feature/0-17-0-notifications na base db8cfe7cbf02d1bb05add8e46a4f960f4456b3d4. Projeta fontes transacionais existentes em fila independente. Substitui e-mails documentais diretos pela fila.
- Implementados sino, preferências, subscriptions por sessão, leases/backoff, administração segmentada e templates HTML. Transporte começa simulado e eventos TEST permanecem simulados.
- Migration 038 e instalador preparados para importação manual. Validação estática não comprova execução MariaDB. Arquitetura, variáveis e roteiro em 0.17.0-notifications.md.
- Revisão final local concluída: 60 testes direcionados, typecheck, lint, build, branding guard e diff-check aprovados. A execução MariaDB real, dispositivos físicos e transportes externos continuam pendentes de homologação do proprietário; não houve SQL remoto, disparos, pagamentos ou deploy.
- Complemento: VAPID e segredo de descadastro usam `integration_credentials` criptografado, com geração concorrente/idempotente e teste administrativo restrito à própria conta. Não houve alteração retroativa da Migration 038.
- A divergência Open Graph da 0.16.16 permanece pendente, fora do escopo desta versão.

## 0.16.16 — Manifesto multimarca

- A auditoria do Despachante.Autos em 0.16.15 encontrou `Last-Modified` e ausência de `X-Request-ID` em `/manifest.json`, inclusive com query de verificação. `/manifest.webmanifest` apresentava `X-Request-ID` e `Cache-Control: no-store, no-cache, must-revalidate`. O primeiro corpo correspondia ao arquivo estático distribuído no build.
- O novo build remove o arquivo estático e ambos os caminhos usam a mesma leitura da marca publicada, versão do pacote e política de cache. `id`, `start_url` e `scope` resolvem para a raiz da instalação. A referência do HTML a `/manifest.webmanifest` permanece.
- A grafia `Deachante.Autos` foi encontrada nos valores publicados de título SEO e compartilhamento, sem ocorrência no código da base. A personalização pode ser corrigida em **Personalização → SEO** e permaneceu intacta nesta versão.
- Após a promoção autorizada, comparar o corpo e os cabeçalhos dos dois manifestos na Hostinger. A configuração de cache do servidor remoto permanece fora desta revisão.
- Na auditoria pública do Despachante.Autos em 0.16.15, o robots.txt bloqueou todos os agentes, e o HTML declarou 1200 × 630 para um PNG de 1600 × 900 e 2.170.166 bytes. As sondas desktop, WhatsApp e Facebook receberam GET/HEAD 200, `image/png`, o mesmo conteúdo e cache imutável para a imagem. A home, o programa de parceiros e as páginas comerciais renderizaram uma única tag por propriedade analisada. O representante chegou ao cadastro com `ref`, e o formato legado `/ref<código>` manteve o redirecionamento para a home. O acesso a partir da infraestrutura da Meta e o cache do WhatsApp seguem pendentes de verificação.
- A correção lê as dimensões e o tipo do arquivo identificado na configuração publicada. Permite apenas os caminhos públicos necessários para prévias sociais enquanto a indexação global está desativada. Após a promoção, conferir uma coleta nova no Depurador de Compartilhamento da Meta e testar no WhatsApp. Para renovar também a URL de uma imagem em cache, publicar outra imagem pelo editor SEO. O upload gera um identificador novo. Dimensão recomendada de 1200 × 630 px.
- O cálculo público de ganhos usa cenários ilustrativos baseados no catálogo, visibilidade por modalidade, simuladores híbridos e comissão padrão da instalação. O resultado é uma estimativa e não aplica condições individuais, cria orçamentos, movimenta valores ou consulta provedores.
- Chrome headless comparou as cinco páginas de parceiros em 1440, 360, 390 e 430 px. As novas páginas renderizaram as 11 perguntas sem imagens quebradas ou overflow horizontal. Marca, imagens e catálogo vieram das respostas públicas do Despachante.Autos. As capturas usaram valores de teste na calculadora.

## 0.16.15 — Open Graph multimarca

- A revisão visual restaurou a home comercial da 0.16.14, incluindo título, destaque, subtítulo, banners, cards e FAQ. O painel SEO limita home, catálogo, consultas e páginas de parceiros a metadados e indexação, com compartilhamento no bloco de Open Graph. Campos editoriais antigos dessas páginas são descartados na normalização.
- `/guias` reúne as três páginas de atendimento e regularização do Despachante.Autos, os quatro guias existentes e motor sem nota fiscal. As novas páginas combinam editorial próprio com os serviços disponíveis no catálogo publicado. Os canonicals e as tags sociais são servidos no head, e o editorial é renderizado no React.
- A comparação entre os builds 0.16.14 e 0.16.15 com a mesma configuração, catálogo e imagens públicos do Despachante.Autos produziu capturas idênticas do conteúdo principal da home em 1440 e 390 px. A única adição visual é o link discreto no rodapé. O teste de regressão cobre também um destaque comercial não vazio em presença de configurações SEO legadas.

- Implementação na branch `fix/0-16-15-social-sharing`, baseada em `5b0871845a48f982294d911b3bfe4206ef9f6746`; sem merge, deploy, SQL remoto ou pagamentos.
- A seção SEO do painel de personalização passa a configurar título, descrição e imagem social no JSON de branding. O slot social aceita somente PNG/JPEG, enquanto os demais assets preservam seus formatos já homologados.
- O HTML inicial público agora contém Open Graph/Twitter completos, incluindo dimensões, tipo, site, canonical e URLs absolutas derivadas de `config.publicBaseUrl`, sem confiar no cabeçalho Host da requisição.
- A validação local cobre metatags brutas, fallback de páginas de parceiros, isolamento da URL pública confiável e compatibilidade dos assets institucionais existentes. A validação online com crawlers sociais permanece pendente até publicação da branch.
- O complemento mantém a versão 0.16.15. O preset editorial é selecionado pelo domínio canônico configurado, e os ajustes de cada página ficam no JSON publicado da sua instalação. Para editar, abra Personalização → SEO, selecione a página, salve o rascunho e publique. A preferência individual começa desmarcada e depende de `ALLOW_INDEXING=true`. Cadastro público, fluxos autenticados e URLs operacionais mantêm `noindex`.
- Motor sem nota fiscal ganha página própria no Despachante.Autos e reutiliza o formulário de motor. Motor divergente é abordado no cadastro de motor e potência em modificações. Transferência sem recibo, baixa definitiva, leilão e gravame são guias informativos com acesso ao catálogo, pois não têm orçamento próprio confirmado. O Doc Motor mantém sua home e o redirecionamento legado de motor sem nota fiscal.
- O servidor entrega metatags e JSON-LD no head. Os componentes React renderizam todo o editorial uma única vez. O teste local de navegador é reproduzível com `node scripts/verify-seo-rendering.mjs https://despachante.autos` após o build e com um Chromium disponível no Playwright.
- Validação local em Chrome headless a 390 e 1440 px, cache desativado, latência de 350 ms, download de 125 kB/s e CPU 4× mais lenta. Cinco combinações de marca e rota, em duas larguras cada, exibiram o primeiro H1 dentro do root com CSS aplicado, sem overflow horizontal. Os testes HTTP usaram o servidor Express com fixtures de persistência para confirmar canonicals, redirecionamentos com indicação, sitemap e proteção de páginas privadas.

## 0.16.14 — identificação do veículo na contratação

- Implementação na branch `fix/0-16-14-vehicle-identification`, baseada em `be76f78d3121dadaed762114fde1d0e9a80b4b47`; publicação somente na branch, sem merge, deploy, SQL remoto ou pagamentos.
- O bug da revisão contratual vinha da renderização usar exclusivamente `vehiclePlate`, embora `vehicle_target.category` já estivesse preservado em `budgets.input_snapshot`. O formatter compartilhado agora compõe categoria amigável, modelo e placa sem tornar nenhum campo obrigatório.
- Endpoints de pedido/listagem expõem somente `vehicle_category`/`vehicle_model` derivados do snapshot, sem devolver o snapshot completo nas listagens. Financeiro, snapshots históricos e schema permanecem inalterados.
- O dashboard do representante recebe `referralUrl` canônico do backend e o painel administrativo recebe o convite de cadastro pela mesma resolução pública; copiar, visualizar, WhatsApp, compartilhamento nativo e checagem de parceiro preservam o `ref` sem hardcode de domínio.
- A URL curta `/rep<número>` é resolvida no backend para o `referral_code` persistido, com fallback ao link longo enquanto a Migration 037 não for importada; a migração não foi executada remotamente.
- A Migration 037 foi revisada para precheck seguro antes da coluna existir e verify integral de tipo, índice, sequência, unicidade e registro. A ordem compatível é publicar o código 0.16.14 (compatível com 0.16.13 pelo fallback), importar 037 manualmente e então validar pelo verify.
- Validação online e homologação visual continuam pendentes; os testes locais serão registrados no commit da branch.

## 0.16.13 — homologação final de produção

- Implementação na branch `fix/0-16-13-production-readiness`, baseada em `28b15b04d2f09b71479b73f89fbcfe5b90142a9e`; publicação limitada à branch, sem merge, deploy, SQL remoto, pagamentos ou alteração de credenciais.
- A contratação usa o texto de viabilidade somente para orçamentos `AVAILABLE`; resultados que exigem análise adicional preservam a orientação anterior e os contratos históricos não são alterados.
- Os shells móveis de orçamento, resultado, contratação e checkout agora são condicionais ao viewport móvel; o desktop preserva sua composição própria e o mobile continua usando os componentes homologados.
- A interface de pagamento deriva as mensagens e o CTA do ambiente retornado pelo backend. A permissão para pagamentos PRODUCTION continua condicionada a `APP_ENV=production` e `ALLOW_PRODUCTION_PAYMENTS=true`; nenhuma cobrança foi executada nesta etapa.
- A consulta final dos artefatos da Migration 036 foi corrigida de `executed_at` para `applied_at`, conforme o schema existente; a migration não foi reexecutada.
- A validação online da Hostinger e a homologação com credenciais de produção permanecem pendentes; a auditoria local não substitui essa conferência.

## 0.16.12 — simplificação do gerenciamento de serviços e preços

- Implementação na branch `fix/0-16-12-service-pricing-management`, baseada em `fa4fe7c6d32a393db10eb53a17274d5647fb4500`; sem merge, deploy ou SQL remoto.
- A configuração ativa deixou de declarar `MERCOSUR_PLATE_AUTHORIZATION`. O avaliador também ignora referências legadas recebidas em memória, impedindo a cobrança em novos orçamentos sem alterar snapshots históricos.
- A Migration 036 foi preparada em `database/updates/036_remove_mercosul_plate_authorization_{precheck,verify}.sql` e `database/updates/036_remove_mercosul_plate_authorization.sql`; fontes portáteis e o gerador Hostinger foram atualizados para instalações independentes.
- O editor `/admin/servicos-e-precos` agora apresenta valores e vínculos no mesmo fluxo, cria rascunho automaticamente ao editar versão publicada e oferece seleção/limpeza em massa de categorias e UFs.
- Testes direcionados, typecheck, lint, build, branding guard e `git diff --check` foram executados; capturas reais autenticadas do painel ainda dependem de navegador e ambiente administrativo disponíveis.

## 0.16.11 — branding na divulgação de parceiros

- Implementação na branch `fix/0-16-11-partner-referral-branding`, baseada no `f875edb`; ainda sem merge ou deploy.
- `/api/partner/referral` passa a devolver `referralUrl` construído com `config.publicBaseUrl`; a interface usa `brand.siteName/shortName` nos textos, QR Code, WhatsApp, compartilhamento e clipboard.
- A atribuição `/ref<codigo>`, permissões e regras de comissões permanecem inalteradas. Homologação online das duas marcas continua pendente.

## 0.16.10 — motivos reais de recusa e ajuste da Hero desktop

- Implementação local na branch `fix/0-16-10-payment-rejection-details`, baseada na versão 0.16.9; sem merge, deploy, SQL, migration, cobrança ou alteração de credenciais.
- O adapter da Orders API preserva campos sanitizados da resposta raiz, de `transactions.payments[]`, `errors/cause` e `x-request-id`. Recusas confirmadas são `REJECTED`; resultados 5xx, timeout e inconclusivos permanecem `PENDING`.
- A Hero desktop não usa mais altura mínima exagerada nem aspect-ratio vertical forçado; a imagem mantém proporção natural. As regras mobile existentes permanecem específicas.
- A homologação com cartões de teste e capturas reais da Hero continua pendente de execução no ambiente autorizado.

## 0.16.9 — modal para falhas técnicas de pagamento

- Implementação na branch `fix/0-16-9-payment-error-modal`; falhas técnicas/comunicação usam diálogo centralizado com overlay, foco, ESC e bloqueio de scroll, sem recarregar a página ou criar cobrança adicional.
- O aviso inline técnico e a mensagem `A tentativa foi preservada.` foram removidos; recusas reais continuam com sua apresentação específica.
- Validação online, merge e deploy permanecem pendentes; nenhum pagamento, SQL, migration ou credencial foi alterado.

## 0.16.8 — homologação financeira multimarcas

- Implementação local na branch `fix/0-16-8-payment-homologation`, baseada na `main` 0.16.7; não houve merge, deploy, SQL, migration, pagamento ou alteração de credenciais.
- O painel administrativo recebe a URL do webhook a partir de `config.publicBaseUrl`, derivada de `PUBLIC_APP_URL`; `assertSameOrigin` deixou de aceitar um domínio Doc Motor fixo, preservando instalações independentes.
- A integração existente foi mantida em Mercado Pago Orders API (`POST /v1/orders`) com Card Payment Brick v2. O código OTHE é tratado como recusa somente quando retornado pelo provedor e armazenado em diagnóstico sanitizado; não foi feita chamada real nesta sessão.
- Recusas são persistidas por tentativa como `REJECTED`, sem liberar pedido, documentos ou comissões. Timeouts e respostas inconclusivas permanecem `PENDING` e seguem para reconciliação. O teste do Brick cobre mensagem específica e recarga do formulário.
- A homologação com credenciais TEST e cartão oficial, inclusive a causa efetiva do caso OTHE, permanece pendente de execução manual no ambiente autorizado; nenhuma credencial foi alterada.

## 0.16.7 — refinamento visual da personalização multimarcas

- Branch dedicada baseada na versão 0.16.6 homologada; sem merge, deploy, SQL ou migration nesta etapa.
- `home.highlightText` é opcional e normalizado no backend, permitindo corrigir o Hero sem alterar configurações antigas. O admin pode editar ou deixar o destaque vazio.
- Hero e prévias de assets usam limites de largura/altura, quebra segura e preservação de proporção; todos os slots institucionais usam a mesma composição de prévia.
- O runtime aplica os tokens publicados aos aliases administrativos e os manifestos dinâmicos usam a mesma função canônica para versão e identidade.
- A validação online das duas instalações e a captura visual autenticada do painel permanecem dependentes da execução local/browser e da homologação posterior; nenhum dado histórico foi alterado.


## 0.16.6 — otimização mobile da página de serviços

- Implementação local na branch `fix/0-16-6-brand-media-hardening`, baseada na `main` 0.16.5.
- `/servicos` usa composição mobile compacta: título de 22–24px, subtítulo de 14px, margens de 12px, grid de duas colunas, imagens 16:9 e botões com altura mínima de 44px.
- Os cards preservam o catálogo publicado e usam `Consultar valores` para serviços de orçamento; consultas mantêm seu CTA específico.
- A página elimina a marca fixa no eyebrow e utiliza o `BrandProvider` nos metadados, sem alterar o armazenamento/entrega de imagens.
- Capturas reais do build local foram registradas em `docs/homologacao/0.16.6-mobile-services/`; a disponibilidade do catálogo/runtime local deve ser considerada na leitura da evidência.
- A auditoria global de branding corrigiu a origem confirmada do logo legado em `/parceiros`: `PartnerGrowthPages`, metadados públicos, autenticação e e-mails operacionais agora resolvem a marca publicada. Defaults Doc Motor, identificadores técnicos e fixtures/documentos históricos foram preservados por allowlist justificada.
- O guard percorre `src`, `server` e `public` e bloqueia novas referências visuais fixas fora da allowlist. Capturas locais em `docs/homologacao/0.16.6-branding-audit/` comprovam DOM, `currentSrc`, `naturalWidth`, visibilidade e ausência de overflow nas duas configurações, em 390px e 1440px.
- A evidência é local com fixtures de configuração/assets; a homologação online real do domínio Despachante.Autos permanece necessária. Não houve SQL, migration, pagamento, merge ou deploy.
- Não houve SQL, migration, pagamento, merge ou deploy.

## 0.16.5 — mídia institucional pública

- Implementação na branch `fix/0-16-5-public-brand-media`, baseada em `5600907e043ca9783bb01bc0069b003c192035f6`.
- A nova rota pública `/media/brand/:filename` usa o mesmo diretório institucional persistente, permite somente GET/HEAD, retorna 404 para arquivos ausentes e preserva as validações contra traversal e symlinks.
- URLs legadas `/api/brand-assets/:filename` continuam funcionando; configurações antigas são normalizadas para `/media/brand/` e novos uploads retornam a rota nova.
- O upload administrativo continua autenticado e protegido por CSRF; documentos privados não são publicados.
- A inicialização cria e valida `PRIVATE_DOCUMENTS_DIR/brand-assets`; `BRAND_ASSETS_DIR` legado permanece apenas como fallback de leitura temporário. Uploads novos sempre usam o diretório canônico.
- O procedimento `npm run migrate:brand-assets` executa auditoria por padrão; com `--apply`, copia somente arquivos ausentes, não remove fontes e não sobrescreve conflitos, preservando nomes e URLs.
- Homologação online sem cookies deve ser executada após a publicação da branch; não houve SQL, migration, pagamento ou deploy nesta etapa.

## 0.16.4 — responsividade da identidade mobile

- Implementação local na branch `fix/0-16-4-mobile-brand-assets`, baseada em `4a9aa618ab11954842e198d1292514a6c322ff3b`.
- O Hero mobile agora usa containers com `min-width: 0`, largura máxima de 100%, imagem proporcional sem corte, quebra segura de textos e CTAs distintos.
- O diagnóstico real ainda identifica HTTP 401 nos assets institucionais do domínio; essa falha pertence ao deploy/middleware online e não foi mascarada por fallback para Doc Motor.
- Não houve SQL, migration, pagamento, merge ou deploy.

## 0.16.3 — integração da identidade multimarcas no runtime

- Complemento na branch `fix/0-16-3-brand-runtime-integration`: o cabeçalho mobile agora seleciona `logoDark`; filtros `invert`/`multiply` foram removidos dos logos de marca para preservar cores, transparência e proporções também no drawer e nos shells de autenticação.
- Evidência local efetivamente executada com Chrome headless, servidor HTTP estático sobre o build aprovado e fixtures reais de assets para Doc Motor e Despachante.Autos. Foram avaliados 360, 390, 768, 1440 e 1920 px, cold load e reload; `naturalWidth`/`naturalHeight` foram positivos, imagens visíveis e `horizontalOverflow = false`. Capturas: `docs/homologacao/0.16.3-mobile-brand/`.
- A evidência não substitui homologação autenticada nos dois domínios Hostinger; não houve merge, deploy, SQL ou migration nesta etapa.
- Implementação na branch `fix/0-16-3-brand-runtime-integration`, baseada em `9958b95de542fcf97f12872b3a1b8457709bbac9`; sem SQL, migration, merge ou deploy.
- A home, o rodapé, o orçamento público, shells autenticados e metadados passaram a consumir a identidade publicada pelo `BrandProvider`; heroes e banner de rodapé têm fallback estático somente quando não há asset configurado.
- A prévia administrativa de banners agora usa composição horizontal própria, sem sobreposição e sem a ação de reutilização do logo principal.
- A resposta `/api/runtime-config` e o carregamento do provider usam `no-store`; a persistência e a atualização real entre instalações ainda dependem da homologação online nos dois domínios.

## 0.16.2 — correção do upload de assets institucionais

- Implementação na branch `fix/0-16-2-brand-asset-upload`, baseada no commit `4230ecc2ae54d79a3076e1d8a444e9a17acb222a`; sem merge, deploy ou alteração de banco.
- Corrigida a comparação da assinatura PNG em `server/brand-config.js`, preservando validação binária de PNG/JPEG/WebP, limite de 5 MB, CSRF, autorização, isolamento e auditoria.
- O painel usa a área desktop disponível com cartões e prévias horizontais proporcionais; o layout mobile permanece responsivo.

## 0.16.1 — assets institucionais por instalação

- Implementação na branch `fix/0-16-1-brand-assets-management`; não integrada à `main` nem à `release/despachante-autos` e não publicada na Hostinger.
- A central `/admin/personalizacao` agora associa individualmente logo principal, logo escuro, logo de rodapé, heroes desktop/mobile, banner de rodapé, favicon, ícones PWA e imagem SEO. O fluxo mantém rascunho, publicação, versionamento e auditoria da Migration 035.
- O armazenamento resolve `BRAND_ASSETS_DIR`, depois `PRIVATE_DOCUMENTS_DIR/brand-assets`, e só usa `.brand-assets` em desenvolvimento. O endpoint público serve exclusivamente esse diretório; novos uploads raster têm validação de assinatura e não há exclusão física de arquivos referenciados por históricos.
- Testes locais finais: 5 testes direcionados de marca aprovados, typecheck, lint, build, branding guard e `git diff --check` aprovados; o build mantém apenas o aviso existente de chunks grandes. Persistência após reinicialização, permissões reais e isolamento entre instalações permanecem dependentes da homologação na Hostinger.

## 0.16.0 — plataforma multimarcas

- Implementação local na branch `feature/0-16-0-multi-brand-platform`; não integrada à `main` e não publicada na Hostinger.
- A configuração de marca usa a Migration 035 (`brand_configurations`), importada manualmente e homologada pelo proprietário no MariaDB 12.3.4. Resultado confirmado: `migration_035_count = 1`, `COLUMNS_OK`, `PRIMARY_KEY_OK`, `INDEXES_OK`, duas FKs, `STRUCTURE_OK` e `NO_DUPLICATE_PUBLISHED`. A validação estática confere as nove colunas, defaults, dois índices por composição, InnoDB, collation e duas FKs antes do registro; enquanto a tabela estiver ausente, a API usa a identidade padrão Doc Motor.
- O precheck/verify da Migration 035 também expõe `extra`, chave primária e normaliza `CURRENT_TIMESTAMP()`/`CURRENT_TIMESTAMP`; colunas opcionais aceitam `NULL` textual não delimitado sem retirar aspas de um literal textual.
- O painel administrativo está em `/admin/personalizacao`; salva rascunhos e publica versões com CSRF, autorização administrativa e auditoria.
- O gerador `scripts/generate-hostinger-sql.mjs` aceita outro banco e gera um instalador consolidado portátil, incluindo a Migration 035, sem reescrever `database/install.sql` quando o alvo não é `u891593158_doc`.
- Testes locais de marca, promoção, sintaxe, migration, typecheck, lint, build, branding guard e diff-check foram aprovados. A separação entre instalações, domínios, credenciais, dados financeiros e documentos privados é uma decisão de implantação; esta branch não altera a instalação atual. Homologação real em MariaDB, navegador e Hostinger permanece pendente.

## 0.15.5 — simplificação do orçamento de suspensão

- `suspension.prior_authorization` permanece no payload como `NO`, sem controle visual ou declaração adicional do cliente; a definição autoritativa publicada não foi alterada.
- `suspension.already_done` continua sendo solicitado normalmente.
- A numeração de Documentação, Rodas e Outras modificações é recalculada quando o checklist de suspensão não aparece.

## 0.15.4 — correções dos formulários de serviços

- A rota pública de orçamento não renderiza mais `MobileServiceQuoteView` no desktop; o cabeçalho mobile permanece exclusivo de `MobileQuoteScreen` em viewport móvel.
- `SUSPENSION_FIELDS` e `SUSPENSION_OPTIONS` voltaram a expor `suspension.already_done` e `suspension.prior_authorization`, evitando `REQUIRED_FIELD` sem controle correspondente no formulário.
- A alteração é compartilhada por cadastro de motor, suspensão e outras modificações no mesmo ponto de composição, sem mudança de regras comerciais, financeiro, OCR, banco ou pagamentos.

## 0.15.3 — correção do cabeçalho desktop

- A rota de acompanhamento renderiza diretamente a composição desktop e usa `MobileHeader` somente no ramo mobile. O cabeçalho “ACOMPANHAMENTO / Regularização” e a seta isolada não são mais emitidos fora do container desktop.
- A correção não altera a interface mobile, documentos, uploads, regras comerciais, pagamentos, OCR, OpenCV ou banco. Validação visual real depende do navegador/homologação local ou online.

## 0.15.2 — experiência mobile nativa por jornada

- Branch `fix/0-15-2-native-mobile-service-experience`: as rotas reais passaram a compartilhar composições de orçamento, resultado, contratação, checkout, pagamento e acompanhamento, com CSS mobile estrutural e preservação da lógica existente.
- A captura documental permanece no extrator e no `DocumentCapture` existentes; não houve SQL, migration, Recovery, pagamento real, alteração de OCR, financeiro, perfis ou documentos históricos.
- A validação visual comparativa e a homologação online ainda são pendências desta branch; capturas e métricas devem ser registradas em `docs/homologacao/0.15.2/` antes da publicação da branch.
- A revisão estrutural criou a camada própria `src/mobile` para orçamento, resultado e documentos. Quatro testes novos da camada passaram; a captura visual adicional foi tentada com Playwright, mas o Vite local não respondeu ao navegador/HTTP e isso permanece como limitação explícita.
- Auditoria posterior removeu o fluxo documental paralelo: `MobileDocumentsScreen` é adaptador do `OperationalDocumentsClientPanel`, com `DocumentCapture`, upload canônico, checklist e permissões compartilhados. O bottom sheet usa entradas distintas para câmera, galeria e arquivos; não há `:has()` para alternar formulário/resultado.
- O resultado mobile exibe um único status, detalhes recolhidos inicialmente e ações secundárias com ícones. A validação funcional direcionada permanece local; a captura visual adicional segue pendente porque o preview Vite não respondeu ao Playwright.
- A referência visual fornecida em `docs/design/mobile-reference/` foi integrada sem dados demonstrativos na produção: orçamento de motor, resultado, documentos e bottom sheet usam estado, catálogo, cliente HTTP/CSRF, checklist e handlers existentes. Capturas comparativas em 390×844 foram geradas com servidor HTTP local e fixtures controladas em `docs/homologacao/0.15.2-reference-compare/`; MariaDB, autenticação real e homologação Hostinger continuam pendentes.
- A expansão final da branch mantém a mesma arquitetura compartilhada nas rotas de catálogo, orçamento, contratação, checkout, pagamento confirmado e acompanhamento; a composição móvel usa valor/CTA prioritários, tabs de estado e documentos incorporados sem navegação paralela. As nove capturas finais em `docs/homologacao/0.15.2-final-compare/` foram geradas após o build com servidor HTTP estático local e fixtures; todas permaneceram em `390x844` sem overflow horizontal. Não houve pagamento, upload, autenticação real, MariaDB ou validação na Hostinger.
- Refinamento final validado em `docs/homologacao/0.15.2-final-compare-v2/`: checkout Pix compacto, CTA de documentos priorizado quando aplicável e painéis Resumo/Documentos/Andamento/Mais efetivamente separados. Foram geradas 14 capturas em 390x844 e 360x844; sem overflow horizontal e com um único painel visível por aba. A evidência é local, com fixtures, sem autenticação/MariaDB/Hostinger/pagamentos reais.

## 0.15.1 — experiência mobile de serviços

- A branch `feature/0-15-1-mobile-service-experience` adiciona primitives compartilhados de apresentação mobile e os aplica ao catálogo, orçamento, checkout, pedidos e acompanhamento, mantendo a lógica existente no backend e nos componentes de fluxo.
- A modernização não altera OCR, OpenCV, captura, perfis, documentos, pagamentos, saques, comissões ou banco. Não houve SQL remoto, migration, Recovery ou pagamento real.
- A validação visual local executou Chrome headless com fixtures HTTP fictícias: o capturador original cobriu 24 capturas nas larguras 320, 360, 375, 390, 412, 430, 768 e 1440px; o capturador ampliado cobriu 29 rotas reais em 360 e 390px, totalizando 58 capturas adicionais, sem overflow horizontal. Autenticação real, MariaDB, Mercado Pago e documentos reais continuam pendentes; a dificuldade da CNH em imagem permanece fora do escopo.
- Foram aprovados 55 testes direcionados em sete arquivos, lint, branding guard, sintaxe Node.js, typecheck, build e diff-check. O typecheck/build foi desbloqueado por correção mínima de união de tipos Canvas em `src/orders/document-extraction.ts`, sem alteração do comportamento do OCR. O build mantém apenas o aviso conhecido de chunks grandes.

## 0.15.0 — captura documental inteligente local

- A correção adaptativa foi medida com `npm run benchmark:ocr` em Chrome headless local: CRLV PNG 3/3, ECV PNG 1/1, PDF digital 6/6, PDFs somente imagem/híbrido/multipágina 3/3 cada, fotos inclinada/perspectiva/desfocada 1/1, CNH JPEG 2/3 por RG ausente, total 29/30 campos exatos, sem incorretos ou falsos positivos.
- O raster agora tenta a imagem original antes do fallback OpenCV/Canvas. O chassi original é preservado em divergência, o candidato alternativo é marcado para conferência e o parser do número do motor remove apenas o resíduo isolado `DO`; prefixos documentais continuam preservados.
- O RG não foi promovido automaticamente no fluxo genérico: a ausência ocorre igualmente na main e permanece dependente de região/perfil calibrado ou conferência humana. Não há evidência suficiente para ampliar o contrato esperado nesta versão.
- Branch `feature/0-15-0-intelligent-document-capture`, baseada na main `3abe344d77463bf631bc9d22ec759499a30115b9`; publicação somente na branch dedicada, sem merge ou deploy nesta etapa.
- `DocumentCapture` oferece arquivo/galeria e câmera traseira sem áudio para administração e conferência documental. O acesso à câmera exige contexto seguro; quando indisponível, a jornada permanece utilizável por arquivo, galeria ou WhatsApp.
- O extrator compartilhado continua sendo a única autoridade de reconhecimento. Imagens JPEG/PNG/WebP usam uma cópia de trabalho local com orientação decodificada, redimensionamento conservador e diagnóstico de brilho/contraste/nitidez; PDF.js, Tesseract, perfis calibrados e validações existentes permanecem inalterados.
- `@techstark/opencv-js` `5.0.0-release.1` (Apache-2.0) foi adicionado com versão fixa e carregamento lazy. A pipeline tenta contornos, quadrilátero/perspectiva, CLAHE, Laplaciano e Otsu/adaptativo; Canvas permanece como fallback local verificável e não bloqueia uploads válidos.
- A validação real do runtime OpenCV foi executada no Node.js; benchmark de OCR em câmera/documentos reais, comparação de acerto por campo e homologação visual ainda dependem de navegador e fixtures/documentos homologados.

## 0.14.19 — conclusão direta de saques

- Branch `fix/0-14-19-withdrawal-direct-completion`, baseada no commit `2cda2df473312dc7f61c64530dd84d8d126ff49f`; publicação somente na branch dedicada até autorização posterior.
- A central administrativa usa uma única ação de liquidação manual: `REQUESTED → PAID`; registros legados `APPROVED` continuam pendentes e podem ser concluídos individualmente. Recusa/cancelamento permanecem disponíveis com justificativa.
- A baixa da reserva, débito disponível, lançamento `WITHDRAWAL_PAID`, responsável, data e auditoria ocorrem na transação já existente, com `FOR UPDATE` e idempotência. Nenhuma transferência bancária é acionada.
- O acompanhamento compartilhado reduz o fluxo visual para Solicitação → Concluído; o status legado é apresentado como “Em processamento — solicitação legada”. Nenhum pedido ou saque real foi alterado nesta implementação.

## 0.14.18 — acompanhamento de saques e sincronização

- Branch `fix/0-14-18-withdrawal-status-tracking`, baseada na main `7adf32a8d1f68978f773a317aa6da07548e12f55`; publicação somente na branch dedicada.
- O backend expõe histórico paginado e filtrável de `withdrawal_requests` para o parceiro e o representante, sempre limitado ao beneficiário autenticado e ao ambiente financeiro atual.
- O componente compartilhado mostra “Meus saques”, andamento solicitado → aprovado → pago, chave mascarada, datas e justificativas; saques ativos são atualizados periodicamente sem WebSocket.
- A aprovação administrativa muda a aba para “Aguardando pagamento” e atualiza indicadores após recarregar a fonte persistida. Nenhum saldo, ledger, comissão, honorário ou estado financeiro foi alterado por esta versão.

## 0.14.16 — sistema definitivo de saques manuais

- Branch de trabalho: `fix/0-14-16-manual-withdrawal-engine`, baseada na main `c7d7de908fa10e90e32828828b83c279d2b09163`; publicação somente na branch dedicada até autorização posterior.
- TEST não bloqueia a solicitação: parceiro e representante usam o mesmo modal, com saldo disponível, chave Pix, beneficiário e confirmação. TEST/PRODUCTION permanecem segregados no backend e identificados discretamente.
- O administrador usa `/admin/saques` para aprovar, recusar, cancelar e confirmar o pagamento manual. Nenhuma ação chama banco, Mercado Pago ou API de transferência.
- A reserva, liberação, baixa, locks, idempotência, auditoria e ledger existentes foram preservados; honorários externos continuam fora do saldo sacável e saques não reduzem ganhos históricos.

## 0.14.15 — homologação do ciclo de saques

- Implementação em `feature/0-14-15-withdrawal-homologation`, baseada na main `142940f065e8db937a3c0f8190d955996f65ae02`; sem merge ou deploy nesta etapa.
- A carteira TEST permite solicitar e reservar valores, e o administrador pode aprovar, rejeitar, cancelar ou confirmar pagamento simulado. O fluxo nunca chama banco, provedor de pagamento ou API externa; produção mantém confirmação manual.
- Parceiros e representantes usam o ambiente retornado pelo backend, com filtragem de ambiente no histórico. O painel administrativo apresenta resumo, filtros, beneficiário, ambiente e ações específicas para TEST/produção.
- A transição atualiza reserva, saldo e `WITHDRAWAL_PAID` em uma única transação, com lock da solicitação/carteira, chave idempotente, auditoria e proteção contra saldo negativo. Rejeição/cancelamento liberam somente a reserva.
- O Verify 0.14.14 foi corrigido para consultas SELECT independentes, qualificadas e sem temporárias: `database/updates/0.14.14_external_settlement_reconciliation_verify.sql`. Não reexecutar o recovery nem SQL remoto.
- Validação final e homologação visual/financeira online ainda pendentes nesta branch; TEST continua sem valor real.

## 0.14.14 — reconciliação histórica de honorários externos

- Branch `fix/0-14-14-external-settlement-reconciliation`, baseada na main `e33a1ee05ca867da72f8ed2bbd786154b3ce3264`.
- Diagnóstico real confirmou `OS-2026-000030` como `MISSING_EXTERNAL_SETTLEMENT`: pedido pago em `PARTNER_NET_PAYMENT`, snapshot de R$ 160,00 retidos, ambiente TEST, sem crédito indevido na carteira e com comissão do representante preservada.
- A recuperação valida pagamento aprovado/processado, BRL, valor do snapshot, empresa, ambiente e ausência de cancelamento/liquidação. A data declarada usa `order_events.PAYMENT_CONFIRMED.created_at`; o momento de recuperação permanece em `created_at` e auditoria.
- O proprietário confirmou no MariaDB real uma liquidação `EXTERNAL_SETTLED` de 16000 centavos, `AUTOMATIC_RECOVERY`, pedido `OS-2026-000030` em `EXTERNAL_SETTLED`, dashboard com R$ 320,00 em ganhos, R$ 160,00 externos e R$ 160,00 disponíveis. O erro 2014 exibido pelo phpMyAdmin após a execução não impediu essas confirmações independentes.
- A conferência final pelo Verify permanece registrada como etapa pendente. O recovery específico de importação única está em `database/updates/0.14.14_external_settlement_reconciliation_os_2026_000030.sql`; os três SQLs genéricos continuam manuais e não foram executados pelo agente.

## 0.14.13 — dashboard financeiro do parceiro

- Branch `feature/0-14-13-partner-financial-dashboard`, baseada na main `1403abead93d9774f213a56d356b36f8a69fce75`. Publicação somente na branch, sem merge/deploy.
- O proprietário informou homologação financeira em TEST: crédito do parceiro pelo link do cliente, retenção de honorários no pagamento líquido sem duplicar carteira e comissão do representante na conclusão. Essa evidência é do proprietário; nenhuma dessas operações foi executada remotamente pelo agente nesta missão.
- `GET /api/wallet/report` projeta ledger, liquidações externas, saques e snapshots existentes, com agregações no backend, empresa resolvida pela sessão, ambiente efetivo do servidor e paginação. Não altera crédito, liquidação, comissão, pagamento ou estado do pedido.
- Dashboard e carteira usam `PartnerFinancialDashboard`, design system compartilhado, gráficos locais e períodos em America/Sao_Paulo. Saldo sacável = saldo contábil menos reservas atuais; os honorários externos compõem ganhos e não saldo. Capturas fictícias demonstram R$ 320 ganhos e R$ 160 disponíveis.
- Evidências, critérios de cálculo e limitações em `docs/HOMOLOGACAO-FINANCEIRO-PARCEIRO-0.14.13.md`. Sem alteração de banco; migrations 033/034 e todos os arquivos protegidos preservados. Homologação do novo demonstrativo com MariaDB/Hostinger e dados autenticados permanece pendente.
- Validação cumulativa: 116 testes únicos em nove arquivos aprovados; lint, typecheck, branding guard, build, sintaxe Node.js e diff-check aprovados. Chrome local com fixtures em desktop 1440×1100 e mobile 390×1000, sem overflow horizontal. Agregações do banco simuladas, sem comprovação de execução MariaDB; permanece o aviso conhecido de chunks grandes no build.

## 0.14.12 — autonomia administrativa de status

- Branch `fix/0-14-12-admin-status-transitions`, baseada na main `492350a3fbd68cd052b598f0b6006bcb47a86207`. Entrega somente na branch, sem merge/deploy.
- Causa confirmada: a matriz sequencial da 0.14.11 limitava o administrador ao próximo passo; pedidos pagos anteriores não eram reconciliados na consulta administrativa, e o atalho de reconciliação do pagamento líquido cuidava somente dos honorários externos.
- A matriz administrativa permite saltos diretos dos pedidos pagos, incluindo `COMPLETED`; estados financeiros e terminais continuam protegidos. A política automática permanece separada.
- `reconcilePaidOperationalStatus` altera somente `AWAITING_PAYMENT` com financeiro já `PAID`, registra evento/auditoria na mesma transação e é reutilizada na confirmação, webhook, conciliação e acesso ao detalhe administrativo. Pedidos existentes serão recuperados ao abrir o detalhe após publicação autorizada; nenhum pedido remoto foi alterado durante o desenvolvimento.
- O checklist autoritativo de pagamento, documentos/assinaturas e tarefas é devolvido ao modal e revalidado sob lock na conclusão. Recebimentos externos aprovados são considerados; a API exige `confirmCompletion=true`. Os créditos existentes permanecem atômicos, baseados no snapshot e idempotentes.
- Evidências e roteiro em `docs/HOMOLOGACAO-STATUS-ADMIN-0.14.12.md`. Preservadas as pendências anteriores, especialmente homologação financeira e execução com MariaDB real. Sem migration, SQL remoto, pagamento ou conclusão de pedidos reais.
- Validação direcionada cumulativa: 79 testes únicos em oito arquivos aprovados, com worker único e sem paralelismo entre arquivos. Lint, typecheck, build, sintaxe Node.js e diff-check aprovados; o build mantém somente o aviso conhecido de chunks grandes. Modal e regras validados em testes locais; homologação visual autenticada permanece pendente.


## 0.14.11 — central administrativa de pedidos

- Implementação validada na branch `feature/0-14-11-admin-order-management`, baseada na main confirmada `c1935a71b31f579af8ebd409c9472ade028de03f`. Publicação restrita à branch; sem merge/deploy autorizado.
- Causa confirmada da apresentação contraditória: os três caminhos de confirmação financeira alteravam `financial_status` sem avançar `AWAITING_PAYMENT`. Agora preservam estados posteriores e avançam o estado inicial para `DOCUMENTATION_PENDING`.
- A conclusão usa a transação e os créditos de parceiro/representante existentes, com lock do pedido, transições válidas e retorno idempotente. Exige pagamento, requisitos documentais conferidos (inclusive versões assinadas) e tarefas encerradas.
- Documentos recebidos fora da plataforma podem ser registrados e aprovados administrativamente com observação e confirmação da assinatura aplicável; usam solicitações, eventos e auditoria existentes, sem upload fictício ou alteração de schema.
- Central administrativa conectada a checklist, tarefas, ficha operacional persistida, snapshots financeiros, pagamentos e extrato do pedido. Dados e valores ausentes são apresentados explicitamente sem inventar pagamentos/tarifas/margens.
- 103 testes únicos em 13 arquivos aprovados cumulativamente com um worker; lint, typecheck, branding guard, build, sintaxe Node.js e diff-check aprovados. Capturas reais em Chrome com dados fictícios: desktop 1440×1100 e mobile 390×1000, sem overflow horizontal. Evidências e limitações em `docs/HOMOLOGACAO-ADMIN-PEDIDOS-0.14.11.md`. Todas as pendências financeiras, documentais e visuais anteriores continuam válidas; o pedido de referência não foi alterado remotamente.


## 0.14.10 — round-trip de calibração e geração PDF

- Implementação preparada na branch `fix/0-14-10-pdf-calibration-roundtrip`; sem merge na `main`, deploy ou SQL remoto nesta etapa.
- A normalização dos novos rascunhos grava `NORMALIZED_TOP_LEFT`, baseline explícito, transformações e geometria efetiva. Configurações antigas sem baseline continuam sendo lidas pelo caminho legado até nova edição.
- A prévia administrativa usa a configuração corrente do editor sem persistir alterações; a geração administrativa e operacional retornam diagnóstico sanitizado com id, código, versão, sistema, hash da configuração, hash da matriz e coordenadas, sem valores pessoais.
- O round-trip local alterou campos de topo, meio e rodapé, simulou persistência/publicação e conferiu posições no PDF real com PDF.js. Foram aprovados 28 testes direcionados em 5 arquivos; lint, typecheck, branding guard e build também passaram sobre o estado final.
- A homologação com MariaDB real, navegador autenticado e documento real permanece pendente. Modelos publicados, documentos assinados/históricos, OCR, regras financeiras, staging, noindex e Mercado Pago TEST foram preservados.

## 0.14.9 — correção estrutural do calibrador PDF

- Implementação preparada na branch `fix/0-14-9-pdf-calibration-coordinate-layout`, sem merge na `main`, deploy ou SQL remoto nesta etapa.
- Causa confirmada: o canvas era renderizado em escala de zoom, mas o CSS o reduzia novamente para `width: 100%`; adicionalmente, a prévia usava o topo da caixa enquanto a geração usa baseline explícito. O editor e o gerador agora compartilham `NORMALIZED_TOP_LEFT`, a página real do PDF e o mesmo baseline.
- O botão de salvar foi movido para uma toolbar compacta; o editor usa coluna aproximada de 70/30, superfície rolável, zoom efetivo e etiquetas somente no campo selecionado por padrão.
- A ação administrativa “Restaurar calibração oficial” cria uma nova versão DRAFT com a matriz atual e a configuração oficial corrigida; versões publicadas não são alteradas.
- A calibração oficial também fixa CEP em `x=0,78/largura=0,16` e chassi em `x=0,18/largura=0,52`, após os rótulos impressos. A demonstração foi regenerada em `docs/homologacao/0.14.9/declaracao-teste.pdf` e renderizada em PNG para inspeção local; a homologação visual autenticada na Hostinger permanece pendente.

## 0.14.8 — refinamento dos CTAs documentais e do calibrador

- Publicação preparada na branch `fix/0-14-7-document-cta-calibration-polish`, derivada da versão 0.14.7.
- O botão Gov.br é o CTA principal quando disponível, com arte proporcional no desktop/mobile; os demais controles usam hierarquia secundária e composição responsiva compartilhada por CLIENT/PARTNER.
- O calibrador usa contornos visuais menores e de baixo impacto, preservando a geometria salva e o caminho de compatibilidade dos modelos antigos.
- Não houve alteração de regras, OCR, pagamentos, migrations, SQL remoto, credenciais ou dados históricos.

## 0.14.7 — calibração precisa de formulários PDF oficiais

- Implementação na branch `fix/0-14-7-pdf-form-calibration`; sem merge na `main`, deploy ou SQL remoto nesta etapa.
- O gerador `PDF_FORM` usa baseline explícito para novas calibrações, métricas de altura da fonte e ajuste `YEAR_LAST_TWO` para o campo do ano impresso após o prefixo `20`. Templates antigos sem baseline permanecem no caminho de compatibilidade e versões publicadas continuam imutáveis.
- O editor administrativo oferece prévia com/sem guias, zoom, coordenadas com precisão interna, fonte mínima, alinhamento, ajuste fino, resize, aviso de sobreposição e valores fictícios alinhados ao gerador. A prévia definitiva continua sendo o PDF produzido pelo endpoint administrativo.
- O botão textual de assinatura foi substituído pelo asset `public/assets/assinar-govbr.png` no componente compartilhado de documentos, para cliente e parceiro, com alt text, hover e responsividade.
- Refinamento adicional: o CTA Gov.br agora ocupa a posição visual principal com escala proporcional; ações de visualizar, baixar, editar e enviar assinatura usam hierarquia secundária/terciária. As caixas do calibrador usam contorno visual insetado e mais discreto, preservando a geometria salva e a compatibilidade legada.
- Validação visual autenticada com o formulário oficial e homologação online permanecem pendentes; não foram executados SQLs, migrations, pagamentos ou APIs pagas.

## 0.14.6 — endereço e dados documentais compartilhados

- Implementação na branch `fix/0-14-6-document-workflow-shared`; sem merge na `main`, deploy ou SQL remoto nesta etapa.
- O endereço do pedido usa fluxo em duas etapas: CEP e busca explícita, seguida de revisão/edição dos campos, complemento opcional e número ou `S/N`. Requisições CEP antigas não podem sobrescrever uma edição posterior.
- A ficha operacional completa é devolvida a CLIENT/PARTNER autorizados, e os dados confirmados durante a conferência são persistidos com metadados de origem e auditoria. Procuração e declaração reutilizam esses dados; novas versões preservam o histórico, e documentos já enviados assinados ficam bloqueados para edição.
- Foram adicionados testes direcionados para falha/edição manual, busca pendente, resposta CEP obsoleta, edição pré-assinatura e conflito documental. A validação visual autenticada e a execução com banco real permanecem pendentes; não houve migration nem pagamento real.

## 0.14.5 — jornada documental progressiva compartilhada

- Implementação na branch `fix/0-14-5-progressive-document-workflow`; sem merge na `main`, deploy ou SQL remoto nesta etapa.
- `server/operational-documents.js` é a fonte única da disponibilidade documental. CLIENT, PARTNER e colaboradores autorizados reutilizam `OperationalDocumentsClientPanel`, com permissões e textos de orientação como únicas diferenças de perfil.
- A procuração permanece invisível até CRLV e identificação recebidos; a declaração permanece invisível até CRLV, identificação e ECV quando aplicável. A nota fiscal é exibida imediatamente quando `engine.has_invoice` exige `ENGINE_INVOICE`.
- O backend bloqueia chamadas diretas de geração e ajuda quando as dependências ainda não estão atendidas. O checklist mantém exigências futuras, mas `pendingCount` e `nextAction` consideram apenas etapas liberadas.
- Validação direcionada concluída: 51 testes em 5 arquivos, executados em processos independentes com um worker, além de lint, typecheck, build, branding guard, sintaxe Node.js e `git diff --check`. O build mantém apenas o aviso já conhecido de chunks grandes; homologação visual e autenticada permanece pendente.

## 0.14.4 — calibrador multipágina

- Implementação na branch `fix/0-14-4-multipage-document-calibration`; ainda sem merge na `main`, deploy ou SQL remoto.
- A pré-visualização administrativa deixou de ser sobrescrita pela última página renderizada. Páginas PDF são superfícies `PDF_PAGE` independentes, com página 1 selecionada inicialmente e navegação compacta. Regiões novas guardam o número da página e permanecem separadas ao alternar a visualização.
- O extrator compartilhado filtra regiões por página, preserva a prioridade do PDF.js e usa OCR apenas no recorte/página aplicável. Regiões legadas sem `page` mantêm o comportamento retroativo.
- Validação local concluída: 4 arquivos e 45 testes direcionados aprovados com worker único, além de lint, typecheck, build, branding guard, sintaxe Node.js e `git diff --check`. O build mantém apenas o aviso já conhecido de chunks grandes; homologação visual com laudo ECV real permanece pendente do proprietário.

## 0.14.3 — publicação de perfil ECV e validação do número do motor

- Implementação somente na branch `fix/0-14-3-ecv-profile-publishing-validation`; sem merge na `main`, deploy ou SQL remoto.
- Erros de domínio do gerenciador de perfis agora são convertidos em respostas HTTP 400/404/409 com mensagens acionáveis. Critérios de compatibilidade continuam obrigatórios para publicação, com revisão manual a partir de rótulos encontrados na amostra.
- O número do motor do laudo usa validação contextual compartilhada entre extração calibrada e geração documental. Frases de divergência, rótulos, observações e texto institucional não são aceitos; valores alfanuméricos com separadores são preservados quando plausíveis.
- O proprietário deve testar a publicação de um perfil `ECV_REPORT`, o reprocessamento do laudo do pedido `OS-2026-000030` e a geração da declaração em staging/TEST. Nenhum pedido real ou pagamento foi utilizado.

## 0.14.2 — OCR do laudo ECV e declaração condicional

- Implementação somente na branch `feature/0-14-2-ecv-ocr-origin-declaration`; sem merge na `main` ou deploy.
- O catálogo documental reconhece `ECV_REPORT` e permite calibrar/publicar perfis por layout no mesmo gerenciador existente. O cliente e o parceiro leem o laudo recebido localmente e somente então podem confirmar o número do motor e gerar a declaração.
- A declaração exige ECV recebido/aprovado, preserva a revisão humana e nunca reaproveita automaticamente o número antigo do CRLV. Pedidos sem laudo permanecem com a pendência documental e podem solicitar ajuda.
- O formulário separa identificação, pessoa jurídica condicional, nome social opcional, endereço, veículo e motor. O backend filtra CNPJ/razão social/administrador quando pessoa física e o PDF oficial permanece inalterado.
- Validação local concluída: 101 arquivos e 650 testes Vitest aprovados cumulativamente com um worker, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`. Não foi criada migration, não houve SQL remoto, pagamento real ou uso de pedidos reais. Perfis ECV, homologação visual e testes online continuam pendentes de validação pelo proprietário em staging/TEST.

## 0.14.1 — modelos oficiais documentais em PDF

- Implementação na branch `feature/0-14-1-official-pdf-templates`; sem merge na `main` ou deploy.
- O painel `/admin/modelos-documentos` preserva modelos textuais e permite carregar a matriz oficial `Declaração de Procedência Lícita do Motor — Anexo III — Detran-SP` como `DRAFT`. O PDF original é armazenado no espaço privado e recebe somente overlays; publicação continua explícita e auditada.
- A calibração usa coordenadas normalizadas, pré-visualização local do PDF e os campos do formulário oficial: identificação do requerente, endereço, número do motor instalado, marca/modelo, placa, chassi e data/local da declaração. Nome social e dados de pessoa jurídica são opcionais; RENAVAM não faz parte deste modelo.
- A geração reutiliza dados confirmados do pedido e bloqueia divergências materiais de placa, proprietário, tipo de veículo ou número do motor para revisão administrativa. Não foi criada migration, não houve SQL remoto, pagamento real ou uso de pedidos reais.
- Homologação visual da matriz e validação com pedido real permanecem pendentes; a plataforma continua em staging/TEST.

## 0.14.0 — checklist condicional de procedência do motor

- Implementação na branch `feature/0-14-0-automatic-origin-declaration`; sem merge na `main` ou deploy.
- Para pedidos de motor, a resposta persistida no orçamento é a fonte da exigência: `YES` cria `ENGINE_INVOICE` com a orientação de upload da nota fiscal; `NO` cria `ENGINE_ORIGIN_DECLARATION` e não cria a exigência de nota. `ENGINE_NO_INVOICE` mantém a compatibilidade histórica como resposta sem nota.
- A declaração usa somente modelo `LEGAL_DECLARATION` publicado e compatível, dados confirmados pelo cliente/parceiro e a mesma geração privada/idempotente já usada pelos documentos operacionais. O conteúdo jurídico continua sendo responsabilidade da configuração administrativa; sem modelo publicado não há geração.
- Pedidos antigos são recuperados por backfill idempotente no acesso ao pedido, sem apagar solicitações/arquivos, alterar snapshots financeiros ou recalcular preços/comissões. A próxima ação e os contadores são derivados novamente da checklist persistida após upload, geração ou endereço salvo.
- Migration 032 e demais estruturas existentes são preservadas; não foi criada migration, não houve SQL remoto, pagamento real ou chamada paga. Homologação visual, funcional e com pedidos de teste permanece pendente.

## 0.13.4 — fluxo documental operacional do parceiro

- Implementação na branch `fix/0-13-4-partner-operational-documents`; ainda sem merge na `main` ou deploy.
- Pedidos de parceiro mantêm `partner_company_id` e usam solicitações com `recipient_user_id` nulo como escopo operacional da empresa. A autorização continua exigindo membro ativo da empresa parceira ativa; destinatários explícitos permanecem individuais.
- Listagem, upload, download, OCR, geração/envio de procuração e solicitação idempotente de ajuda usam o mesmo escopo. O backfill é idempotente e só cria requisitos ausentes, sem apagar dados, alterar snapshots ou reatribuir pedidos antigos.
- A API fornece checklist explícito (`PENDING`, `COMPLETE`, `UNAVAILABLE` ou `NOT_REQUIRED`); endereço e ausência de linhas visíveis não produzem falso estado concluído. A homologação real da Hostinger, do pedido `OS-2026-000030` e da interface permanece pendente nesta branch.
- Versão atualizada para `0.13.4`; sem migration nova, SQL remoto, pagamento real ou alteração de regras financeiras.

## 0.13.3 — contabilização automática de honorários externos

- Implementação na branch `fix/0-13-3-automatic-external-honoraria`; ainda sem merge na `main` ou deploy.
- O caminho `PARTNER_NET_PAYMENT` liquida a honorária retida somente após pagamento confirmado, em transação, a partir do snapshot financeiro persistido. A chave `partner-net-honoraria:{orderId}` e a restrição única por pedido impedem duplicidade em webhook, reconciliação, reprocessamento e concorrência.
- Pedidos pagos anteriores podem ser recuperados pelo endpoint existente de reconciliação, sem depender da visita do parceiro ao checkout. Registros existentes e estados `EXTERNAL_REVIEW_REQUIRED` são preservados.
- A contabilização não cria crédito em carteira/ledger do parceiro; comissão de representante continua dependente de `COMPLETED`. Cancelamento, estorno e chargeback mantêm a liquidação para revisão e a rastreabilidade existente.
- O checkout não oferece mais registro manual de honorários; exibe expectativa, espera ou contabilização automática e mantém uma única ação de acompanhamento após o pagamento.
- Testes direcionados, lint, typecheck, build, branding guard, sintaxe Node.js e `git diff --check` devem ser executados sobre o estado final. Pagamentos reais, SQL remoto e homologação online não foram realizados nesta branch.

## 0.13.2 — contratação do parceiro e refinamento dos orçamentos

- Implementação na branch `fix/0-13-2-partner-checkout-validation-layout`; ainda sem merge na `main` ou deploy.
- Campos opcionais vazios do cliente não são enviados ao endpoint do parceiro; o backend também normaliza espaços e retorna mensagens de validação em português com indicação do campo.
- A contratação saiu da linha da tabela e passou a abrir em modal no desktop e painel responsivo no mobile, com os modos de pagamento, resumo financeiro persistido e ação principal única.
- `PARTNER_NET_PAYMENT` segue diretamente para o checkout existente; `PARTNER_CUSTOMER_PAYMENT_LINK` exibe link seguro e ações de pagamento após a criação.
- Testes direcionados, lint, typecheck, build, branding guard, sintaxe Node.js e `git diff --check` foram aprovados. A validação visual nas larguras 360, 390, 430, 768, 1024 e 1440 permanece pendente porque o navegador local não inicializou.

## 0.13.1 — correção do checkout compartilhado do parceiro

- Implementação em andamento na branch `fix/0-13-1-partner-checkout-routing`; ainda sem merge na `main` ou deploy.
- O resultado de orçamento usado por parceiro reutiliza `PartnerBudgetActions` para os modos `PARTNER_CUSTOMER_PAYMENT_LINK` e `PARTNER_NET_PAYMENT`, e o checkout usa `PaymentMethodPanel` compartilhado com o fluxo autenticado.
- O parceiro pode retomar pedido pendente por link autorizado ou pela rota `/parceiro/pedido/:id/pagamento`; o acompanhamento pós-pagamento não aponta para rotas de cliente.
- O snapshot financeiro permanece vindo do backend; honorários externos exigem confirmação explícita e não geram crédito de carteira. Não houve alteração de migration, SQL remoto, pagamento real ou API paga.
- Testes direcionados, lint, typecheck, build e branding guard ainda precisam ser executados sobre o estado final desta branch.

## 0.13.0 — contratação pelo parceiro e pagamento por link

- Publicada na `main` pelo fast-forward da branch `feature/0-13-0-partner-order-checkout`, commit `45562c6ecba9942f7255687602042da592087ad8`; rollback `rollback-before-0.13.0` aponta para `bef129bb5867b444e22642fba5f16add4f282c71`.
- O parceiro pode iniciar uma contratação a partir de orçamento autorizado nos modos `PARTNER_CUSTOMER_PAYMENT_LINK` e `PARTNER_NET_PAYMENT`. A identificação do cliente é armazenada em snapshot, sem associação automática a uma conta apenas por CPF/CNPJ.
- O modo por link usa token opaco com hash persistido, expiração, escopo do pedido e limite de requisições. O modo líquido registra a honorária externa sem creditar carteira ou ledger.
- O pagamento, webhook, idempotência, ambiente TEST/LIVE e reconciliação reutilizam a integração existente. A comissão do representante permanece em snapshot e somente é liberada pelo fluxo operacional de `COMPLETED`.
- A revisão da Migration 034 corrigiu o Verify para `information_schema.key_column_usage`, adicionou diagnóstico de tipos/charset/collation, FKs, composição efetiva dos índices e contagens históricas. O registro em `schema_migrations` só ocorre quando as cinco FKs e os três índices únicos esperados estão presentes; nenhuma recuperação parcial remove dados.
- Os vínculos de pedido das tabelas de pagamento e honorária externa usam `ON DELETE RESTRICT`, preservando o histórico comercial/financeiro contra exclusão física do pedido. Cancelamentos, estornos e chargebacks de `PARTNER_NET_PAYMENT` marcam a liquidação externa para revisão, sem lançar ou reverter saldo do parceiro automaticamente.
- Pedidos antigos permanecem com snapshots e comissões intactos; os defaults `NOT_APPLICABLE` só se aplicam a novas colunas quando ausentes e não recalculam créditos. A identificação do cliente continua sendo somente snapshot: o parceiro não recebe senha nem há associação automática por CPF/CNPJ; acompanhamento posterior depende de conta/fluxo autorizado.
- A Migration 034 foi importada manualmente e homologada pelo proprietário na Hostinger, em MariaDB 12.3.4: registro único, duas tabelas, 22 colunas, tipos/nulabilidade/defaults, cinco FKs, três índices únicos, `ON DELETE RESTRICT`, nenhuma duplicidade e preservação de cinco pedidos/nove pagamentos históricos.
- A verificação online final retornou HTTP 200 em `/api/health`, `/api/runtime-config` e `/manifest.json`, todos informando a versão `0.13.0`; staging, `allowIndexing=false` e noindex permanecem preservados.

## 0.12.5 — refinamento da experiência premium

- Implementação em andamento na branch `fix/0-12-5-premium-interface-polish`; sem merge ou deploy.
- `DashboardFrame` permanece responsável pelo shell, enquanto `PageHeader` é o único cabeçalho das quatro jornadas do representante; a responsabilidade é explícita via `hideHeading`.
- Ações rápidas, indicadores, filtros e formulários foram compactados responsivamente. O saque permanece condicionado ao ambiente e ao saldo retornados pelo backend e abre sob demanda.
- Não houve alteração de banco, comissões, snapshots, ledger, carteiras, pagamentos, OCR, documentos ou modelos jurídicos. Homologação visual autenticada permanece pendente.

## 0.12.4 — experiência SaaS premium do representante

- Implementação em andamento na branch `feature/0-12-4-premium-saas-experience`; sem merge ou deploy.
- O design system agora possui `PageHeader`, `SectionHeader` e `MetricCard`, complementando os componentes compartilhados existentes (`Button`, `Card`, `StatusBadge`, `EmptyState` e `LoadingState`).
- As telas do representante foram compostas para mobile e desktop com dados reais de período, parceiros, carteira e saques próprios; séries mensais continuam em estado informativo até existir endpoint com histórico agregado.
- Nenhuma regra de crédito, comissão, saldo, saque, OCR, documento ou banco foi alterada.

## 0.12.3 — padronização global e painel do representante

- Implementação concluída na branch `feature/0-12-3-representative-dashboard-design-system`; sem merge ou deploy.
- O shell autenticado usa botões azuis com texto/ícones legíveis, variantes secundárias e foco consistente; o rótulo do representante é exibido corretamente.
- As rotas do representante diferenciam início, parceiros, carteira e conta, reutilizando `/api/representative/dashboard` e `/api/representative/wallet`.
- Não houve alteração de banco, regras financeiras, carteira, comissões, pagamentos ou documentos protegidos.

## 0.12.2 — correções da gestão de representantes

- Correções preparadas na branch `fix/0-12-2-representative-management-errors`; sem merge ou deploy.
- A listagem agora distingue carregamento, erro, sucesso vazio e resultados; falhas registram request ID, etapa, código SQL e SQLSTATE sem expor SQL ou PII.

## 0.12.1 — gestão administrativa de representantes

- Em implementação na branch `fix/0-12-1-representative-management`; sem merge ou deploy.
- O painel administrativo expõe cadastro direto, aprovação/suspensão, comissão padrão/individual, pesquisa, filtros, detalhes, parceiros vinculados e resumo da carteira/extrato.
- A Migration 033 permanece instalada e não será alterada ou reexecutada.

## 0.12.0 — representantes comerciais

- Implementação publicada na `main` a partir da branch `feature/0-12-0-commercial-representatives`; homologação estrutural da Migration 033 foi confirmada manualmente pelo proprietário na Hostinger (MariaDB 12.3.4).
- Cadastro direto/por referência, aprovação administrativa, vínculo representante–empresa, snapshot de comissão e painel de representante reutilizam as camadas existentes.
- Créditos usam a carteira/ledger atuais e somente são gerados em `COMPLETED`, com idempotência por pedido/beneficiário; saques TEST continuam bloqueados.
- Migration 033 foi instalada pelo proprietário usando o SQL de recuperação e verificada: registro único, três tabelas, três colunas e FKs de beneficiário, nulabilidade, índices únicos, ausência de duplicidades e preservação das contagens históricas. Não reexecutar.
- Revisão adicional: `partner_wallet_balances` permite carteira sem empresa parceira, com unicidade por beneficiário/ambiente; vínculos ativos usam unicidade por empresa via coluna gerada, preservando histórico encerrado.
- O valor padrão da comissão de representante fica em `commission_settings.representative_default_amount_cents` e pode ser alterado pelo administrador sem recalcular snapshots anteriores. O painel valida CPF/CNPJ antes de abrir o cadastro e o backend mantém a validação final/UNIQUE.

## 0.11.35 — geração de procuração e integridade documental

- Corrigido o fluxo do cliente que falhava ao registrar a procuração porque `service_order_documents.uploaded_by` recebia `NULL`; o ator autenticado agora é persistido conforme o schema existente.
- A transação bloqueia o pedido durante a confirmação final e reconsulta a geração anterior, evitando PDFs/registros duplicados em solicitações concorrentes.
- Falhas de banco são registradas internamente por endpoint, etapa, request ID, código e SQLSTATE, sem expor detalhes SQL ou dados pessoais ao cliente.
- CPF é normalizado com validação de dígitos e formato brasileiro no cliente, backend e valores usados pelo gerador. Homologação online com MariaDB real, SMTP e documentos reais permanece pendente do proprietário.

## 0.11.34 — simplificação do reconhecimento documental

- O fluxo padrão da CNH apresenta e valida somente nome completo e CPF; o endereço é aproveitado da ficha do pedido e não é extraído por OCR.
- Regiões históricas de RG, órgão emissor, UF e MRZ não são destruídas, mas ficam fora do processamento padrão; o diagnóstico administrativo continua permitindo testes explícitos legados.
- A procuração inicial foi preparada para exigir nome, CPF, endereço, placa, RENAVAM, marca/modelo, procurador e dados do processo, sem exigir RG, chassi ou anos universais. Versões publicadas existentes não são alteradas automaticamente; o administrador deve criar e publicar uma nova versão pelo gerenciador.
- Homologação com documentos reais e geração online de PDF continuam pendentes do proprietário. O CRLV de seis campos não foi alterado.

## 0.11.33 — validação de campos da CNH Digital

- A validação agora remove apenas resíduos externos do nome e rejeita RG, órgão emissor e UF sem estrutura documental; candidatos inválidos não são preenchidos automaticamente.
- CPF mantém dígitos verificadores e recebe tentativa PSM 13 controlada; o diagnóstico registra as dimensões efetivas do recorte. A precisão com documento real continua pendente de homologação do proprietário.

## 0.11.32 — otimização regional da CNH Digital

- O OCR regional da CNH utiliza pré-processamento local adaptativo para regiões pequenas e configurações específicas de PSM por campo, sem alterar superfícies ou o calibrador.
- CPF usa whitelist numérica e validação de dígitos; nome, identidade composta e MRZ utilizam estratégias próprias e tentativas controladas.
- O diagnóstico mostra original, recorte tratado, dimensões, estratégia, confiança, texto e motivo de rejeição. Não houve reconhecimento com documento real nesta validação automatizada; a homologação do proprietário continua necessária.

## 0.11.31 — integração de superfícies documentais ao calibrador

- O calibrador operacional e o gerenciador de perfis exibem e selecionam página completa e imagens documentais incorporadas, mantendo regiões independentes por superfície.
- O extrator resolve a superfície por identidade semântica com compatibilidade para identificadores de origem antigos, recorta a região correspondente e expõe o recorte processado pelo Tesseract.
- Regiões sem superfície correspondente são reportadas nominalmente e não contam como aplicadas; a homologação real da CNH Digital e a precisão dos campos continuam pendentes do proprietário. O CRLV versão 4 permanece preservado.

## 0.11.30 — calibração sobre imagens originais da CNH

- O diagnóstico administrativo permite selecionar imagens documentais incorporadas pelo PDF.js, com dimensões, classificação e pré-visualização isolada.
- Regiões de `OWNER_IDENTIFICATION` podem ser associadas a uma superfície por `surfaceId`; o extrator recorta o Blob original e envia esse recorte ao mesmo worker Tesseract local.
- O diagnóstico mostra o recorte efetivo enviado ao OCR, preservando processamento local e sem persistir documentos ou texto bruto.
- A calibração real com CNH Digital do proprietário, a precisão dos campos e a confirmação no navegador continuam pendentes. O CRLV versão 4 permanece sem alterações.

## 0.11.29 — imagens incorporadas da CNH Digital

- O extrator local inspeciona objetos de imagem do PDF.js para `OWNER_IDENTIFICATION`, preservando dimensões, transformação e classificação estrutural.
- Candidatos de imagem documental podem ser enviados ao mesmo worker Tesseract; QR Code e elementos institucionais não entram no OCR pessoal.
- O diagnóstico mostra as imagens detectadas e a confiança estrutural como incerta quando não há confirmação semântica.
- A homologação com CNH-e real e a comparação objetiva de precisão continuam pendentes; o CRLV homologado não foi alterado.

## 0.11.28 — seleção operacional de perfis documentais

- A publicação exige `requiredTextPatterns` e regiões; perfis incompletos permanecem preservados, mas não são usados automaticamente.
- O administrador pode definir um perfil publicado como padrão por tipo documental e propor critérios a partir das regiões existentes.
- A jornada prioriza o padrão, testa compatibilidade estrutural e usa alternativas compatíveis; sem compatibilidade, mantém fallback genérico explícito.
- O diagnóstico administrativo exibe perfil selecionado, padrão, critérios, quantidade de perfis avaliados, regiões e motivo do fallback.
- A validação funcional com os perfis reais da Hostinger continua pendente até homologação do proprietário.

## 0.11.27 — integridade dos critérios de perfis documentais

- O gerenciador administrativo usa uma única fonte de verdade para regiões e `requiredTextPatterns` quando o calibrador está incorporado.
- O salvamento compara os critérios enviados com a resposta persistida e bloqueia a publicação se houver perda; perfis publicados sem critérios permanecem fora do matching automático.
- A atualização pode complementar perfis existentes sem refazer a calibração. A validação online com MariaDB real e documentos reais continua pendente.

## 0.11.26 — compatibilidade automática de perfis documentais

- O gerenciador preserva critérios de compatibilidade, regiões e nome ao integrar o calibrador; a jornada usa perfis publicados somente quando os critérios atendem ao documento.
- A CNH pode usar uma região composta para RG, órgão emissor e UF, mantendo campos individuais para layouts distintos.

## 0.11.25 — ciclo de vida da pré-visualização do calibrador

- A pré-visualização local do calibrador mantém URLs temporárias válidas durante a calibração, libera recursos na substituição, remoção e desmontagem e ignora leituras assíncronas obsoletas.
- A seleção de regiões fica desabilitada até a imagem carregar; falhas de renderização são informadas sem alterar o motor OCR.

## 0.11.19 — leitura calibrada por campo

- Branch dedicada `fix/0-11-19-calibrated-field-extraction`, baseada na main `2a7d9785c242e43034ad77c2ab4f9891a429c33a7`; a main não foi alterada nesta etapa.
- Regiões calibradas usam seus campos explícitos para validar valores sem rótulos, priorizando PDF.js e usando OCR regional somente quando necessário.
- O painel acumula regiões testadas e diferencia texto digital, OCR, valor final, origem, confiança e rejeição; não há persistência compartilhada de perfis.

## 0.11.18 — interação do calibrador documental

- Branch dedicada `fix/0-11-18-calibration-interaction`, baseada na main `224abfb067afefb8e1b3c20e66bfba4e497dc8d7`; a main não foi alterada nesta etapa.
- O calibrador usa uma superfície única para coordenadas normalizadas, permite seleção sobre a imagem, zoom, movimentação, redimensionamento, cancelamento e múltiplas regiões independentes.
- Perfis locais exportam/importam todas as regiões válidas sem imagens ou dados pessoais; a persistência compartilhada continua pendente de homologação.

## 0.11.17 — calibração visual documental

- Branch dedicada `feature/0-11-17-document-layout-calibration`, baseada na main `246398dd4e933845a1944d7fc77881a8677862a7`; a main não foi alterada.
- O painel `Diagnóstico de leitura documental` agora permite ativar calibração, selecionar regiões normalizadas sobre a página renderizada, mover/redimensionar/excluir a seleção e testar a leitura regional pelo extrator compartilhado.
- Os campos disponíveis cobrem CNH (nome, CPF, RG, órgão, UF e MRZ) e CRLV (placa, RENAVAM, chassi, marca/modelo e anos). Exportação/importação contém apenas geometria e parâmetros; não há persistência de perfil no banco existente.
- O extrator aceita uma região de calibração temporária, prioriza texto PDF.js dentro da área e usa OCR local para o recorte. A estratégia genérica continua sendo usada sem perfil.
- Validação executada: 18 testes direcionados, lint e typecheck aprovados. Build final ainda será executado.
- Limitações: não houve Chromium nem documentos reais do proprietário; perfis ainda não são compartilhados/persistidos entre administrador e jornada do cliente. Não foram executados SQL remoto, migrations ou APIs pagas.

## 0.11.16 — precisão documental e prevenção de falsos positivos

- Branch dedicada `fix/0-11-16-document-field-accuracy`, baseada na main `e45626e568a83ba402d15abb00b548914ab99c16`; a main não foi alterada nesta etapa.
- Nomes exigem estrutura alfabética compatível e deixam vazios identificadores, datas e números. Marca/modelo rejeita assinaturas e textos institucionais, incluindo DETRAN, SENATRAN, SERPRO e `ASSINADO DIGITALMENTE`.
- A MRZ exige bloco de três linhas compatível com TD1; a primeira linha não é usada como nome, a terceira fornece o nome quando validada e a origem `MRZ` é preservada.
- PDF.js tem precedência para um candidato digital único e válido, preservando ano-modelo e chassi diante de OCR divergente. A CNH usa regiões separadas de nome, CPF, RG e MRZ sobre a imagem detectada.
- O painel de diagnóstico mostra páginas reais, quantidade de recortes, origem dos campos e oferece cópia anonimizada de coordenadas/categorias/motivos.
- Validações executadas: 17 testes direcionados, lint e typecheck aprovados. Build final ainda será executado.
- Limitações: não houve navegador Chromium nem documentos reais do proprietário; reconhecimento real da CNH, qualidade dos recortes e homologação visual permanecem pendentes. Não foram executados SQL remoto, migrations ou APIs pagas.

## 0.11.15 — precisão espacial documental

- Branch dedicada `fix/0-11-15-document-parser-accuracy`, baseada na main `3509ccc8a92c3225c635f740b8006eb45da2e3c1`; a main não foi alterada.
- O CRLV passou a associar valores por coluna, ordem e proximidade do rótulo, sem selecionar indiscriminadamente a próxima linha completa. Rótulos compostos e textos institucionais são rejeitados como valores.
- A CNH Digital usa limites detectados da imagem principal para os recortes frontal, pessoal e MRZ, excluindo QR Code e área branca. O texto MRZ mantém quebras de linha; nenhum CPF ou RG é inferido a partir dele.
- Validação direcionada executada no extrator: 14 testes aprovados em 1 arquivo. Lint, typecheck e build ainda devem ser executados antes do commit final.
- Limitações reais: não houve navegador Chromium disponível nesta etapa, nem OCR de CNH/CRLV real do proprietário. Não foram executados SQL remoto, migrations, APIs pagas, nem alterados os nove SQLs e três PDFs protegidos.

## 0.11.14 — interpretação documental estruturada

- Branch dedicada `fix/0-11-14-structured-document-parser`, baseada na `main` `48161e086e1f9c6630170ecf5791ff79e4538795`; a `main` não foi alterada nesta etapa.
- O diagnóstico confirmado da versão 0.11.13 indicou que o PDF.js e o Tesseract produziam texto, mas a interpretação linear não associava rótulos e valores corretamente. A correção preserva elementos posicionados, linhas, regiões, candidatos e motivos de rejeição para interpretar CRLV/CNH por proximidade e validação.
- A prioridade é PDF.js estruturado, seguida por OCR local estruturado somente quando faltarem campos esperados. Divergências não são resolvidas silenciosamente: permanecem para conferência manual.
- Para CNH Digital, o fluxo define regiões normalizadas de identificação frontal e MRZ para OCR local complementar; a região de QR Code não é interpretada nem enviada a serviço externo. A combinação continua sujeita à conferência humana.
- Testes direcionados executados: 17 aprovados em 3 arquivos, incluindo fixtures PDF fictícias reais de CRLV em múltiplas colunas e identificação com rótulos compostos, além do plano de regiões da CNH. A suíte completa ainda não foi repetida nesta etapa.
- Ainda pendentes: execução em Chromium, validação de OCR com documentos reais do proprietário, homologação visual autenticada e confirmação online na Hostinger. Não foram executados SQL remoto, migrations, APIs pagas ou alterações nos nove SQLs/PDFs protegidos.

## 0.11.12 — estabilidade do OCR local

- Branch `fix/0-11-12-ocr-runtime-stability`, baseada na `main` `0207eb0a03ed276eec51f166d5a57ef36aede365`; a `main` não foi alterada nesta etapa.
- Causa confirmada no código: Tesseract.js `7.0.0` podia resolver recursos por worker/URLs relativas e o projeto publicava apenas uma variante antiga do core, enquanto a leitura não possuía timeout nem `AbortSignal`. A correção publica as variantes LSTM locais da mesma versão, usa URLs absolutas, desativa Blob Worker e encerra workers em falhas/timeout/cancelamento.
- O painel agora permite cancelar ou continuar manualmente, mantém campos parciais e não aceita resultados tardios de uma execução cancelada. O timeout total é 120 segundos, além dos limites de inicialização e página.
- Ainda é necessário validar em Chromium e na Hostinger o HTTP 200/content-type dos assets, inicialização do worker, WASM, idioma e reconhecimento de uma imagem fictícia/real. A resolução DNS de `docmotor.online` estava indisponível na validação anterior; não declarar deploy ou OCR online homologado sem evidência.
- Não foram executados SQL remoto, migrations, pagamentos, chamadas pagas à Simples API ou alterações nos nove SQLs/PDFs locais protegidos.

## 0.11.11 — extração documental e procuração

- Branch dedicada `fix/0-11-11-document-extraction-workflow`, baseada na `main` em `2b1e0bd8a3aab67cdd7c3fa1cbc838bc14d48097`; a `main` não foi alterada nesta etapa.
- Causa confirmada do `confirmedFields: {}`: o extrator não tinha campos de marca/modelo e anos, pulava OCR em PDFs com texto parcial e a UI renderizava apenas campos encontrados. O fluxo agora apresenta o formulário completo esperado, preserva a validação backend e bloqueia a confirmação enquanto houver campos obrigatórios ausentes.
- O mapeamento cobre CRLV/CNH, identificação do órgão emissor/UF, marca/modelo e anos do veículo; o backend persiste os campos na ficha operacional antes de resolver as variáveis do modelo publicado.
- Revisão final: o formulário manual não depende de `extracted`, preserva dados parciais, reaproveita ficha/placa, oferece nova tentativa e usa a tarefa operacional idempotente `POWER_OF_ATTORNEY_ASSISTANCE`; validações de formato existem no cliente e no backend.
- Testes direcionados executados: 20 aprovados em 3 arquivos; a regressão anterior permanece em 89 arquivos e 559 testes aprovados. Lint, typecheck, build, sintaxe Node.js e `git diff --check` concluídos após esta revisão. Navegador autenticado, OCR com documentos reais e validação online ainda dependem da homologação desta branch.
- Não foram executados SQL remoto, migrations, pagamentos, chamadas à Simples API ou alterações nos nove SQLs/PDFs locais protegidos. Homologação online da Hostinger não foi declarada.

## 0.11.10 — correção do gerenciador de serviços

- Branch `fix/0-11-10-service-management-regression` criada a partir da `main` `c5b67491ce3742f2f1672ec310db1506e5b8a393`.
- Causa confirmada da regressão: a rota exclusiva montava `ServiceScopeEditor` e `ServiceBuilder` integralmente, enquanto o editor comercial novo bloqueava preços publicados e persistia valores individualmente via `onBlur`.
- A correção introduz uma composição única por guias e reutiliza `/api/admin/commercial-prices/preview` e `/api/admin/commercial-prices/publish`; a publicação continua criando uma versão comercial clonada e transacional no backend.
- Validação visual autenticada e MariaDB real ainda dependem da homologação na Hostinger; nenhum SQL remoto, migration, pagamento ou chamada paga à Simples API foi executado.

## 0.11.6 — procuração e organização operacional

- O administrador pode carregar, uma única vez, o modelo inicial `PROCURACAO_REGULARIZACAO_VEICULAR` em `/admin/modelos-documentos`. O conteúdo é criado como DRAFT, preserva modelos existentes e exige revisão/publicação explícita; a ação é protegida por administrador, conta ativa, CSRF, transação e auditoria.
- A tela exibe o estado do procurador, do modelo e dos três serviços, permite criar modelos com código automático, escolher serviços/UF, inserir variáveis permitidas e gerar prévia PDF com dados fictícios pelo gerador oficial. A prévia salva está em `docs/exemplos/procuracoes/procuracao-regularizacao-veicular.pdf`.
- Desenvolvimento em `feature/0-11-6-power-of-attorney-workflow`, baseado na main `6b2e6f99b86b6cb1e4ec30f42baf058069a7612d`; a main não foi alterada nesta etapa.
- A procuração é materializada como exigência operacional idempotente para pedidos pagos elegíveis, sem exigir novo orçamento e sem alterar snapshots, pagamentos, comissões ou pedidos concluídos/cancelados.
- O cliente possui pré-requisitos visíveis, extração local PDF.js/Tesseract para conferência, geração privada idempotente e orientação Gov.br/cartório. Falhas podem criar a tarefa operacional `POWER_OF_ATTORNEY_ASSISTANCE`.
- O detalhe administrativo dedicado usa `/admin/servicos-solicitados/:orderId`; a equivalência ECV é aplicada também à projeção administrativa, enquanto o histórico bruto permanece disponível para auditoria.
- Ainda pendentes: validação com MariaDB real, cadastro de modelo publicado/procurador e homologação visual autenticada. A suíte final foi executada em 87 arquivos com 544 testes aprovados. Nenhuma migration ou SQL remoto foi executado.
- A auditoria de modelos não encontrou seeds de procuração publicados no repositório. A geração real depende do administrador publicar modelos compatíveis em `/admin/modelos-documentos` e conferir o procurador em `/admin/dados-procurador`; três PDFs fictícios, sem validade jurídica, foram gerados pelo gerador oficial local.

## 0.11.5 — identidade e configuração documental

- Versão 0.11.5 integrada na `main` pelo commit `bbcfe697c22b3d9d0153687fd965d0d9903ae7bb`; `rollback-before-0.11.5` aponta para `3d600602d94b344909c9befe38691cf2ac4228fe`. O push foi confirmado. A validação HTTP da Hostinger permanece pendente por falha de resolução DNS local de `docmotor.online`.
- `/admin/dados-procurador` foi preparado para persistir dados administrativos protegidos, com auditoria e CSRF.
- Migration 031 foi importada manualmente e validada pelo proprietário na Hostinger: `migration_031_count = 1`, 12/12 colunas presentes; Migrations 028–030 permanecem preservadas e a 031 não deve ser reexecutada.
- Homologação visual autenticada, cadastro real do procurador e geração real de procuração continuam pendentes; não foram simulados neste ambiente.
- A exigência de vistoria do Cadastro de Motor usa `ECV_REPORT` como código canônico; `INSPECTION_REPORT` legado é tratado como equivalente somente nesse serviço. Histórico e arquivos antigos permanecem preservados, e a UI do cliente exibe um único cartão de laudo.

## 0.11.4 — automação operacional preparada para homologação

- Publicação de homologação integrada na `main` pelo commit `320f6b04615e8102c0f1e66adcb0ad8dccf826f3`; `rollback-before-0.11.4` aponta para `3c744c9cbf34eefecfc09d46fb9a6e18f55ef568` e o push de `origin/main` foi confirmado. Os endpoints online não puderam ser verificados neste ambiente porque `docmotor.online` não foi resolvido; o deploy da Hostinger não é declarado como confirmado.
- Compatibilidade final ajustada para pedidos de motor sem nota fiscal: `ENGINE_NO_INVOICE` recebe as etapas documentais iniciais da Migration 030, a declaração de procedência só é elegível quando a ausência de nota fiscal é autoritativa e não conflitante, e CRLV/CNH são normalizados como `REQUIRED` mesmo em snapshots legados opcionais. A Migration 030 foi importada manualmente e validada pelo proprietário: três tabelas, 19 colunas, oito índices, cinco FKs, 12 etapas presentes nominalmente e zero duplicidades.
- O checkout agora apresenta estados financeiros por uma camada compartilhada, baseada nos retornos autoritativos de status/status_detail; os códigos de teste APRO, OTHE, CONT, CALL, FUND, SECU, EXPI e FORM têm tratamento direcionado sem usar o nome do titular como autoridade.
- Os CTAs dos resultados de motor, suspensão e outras modificações usam azul institucional. A celebração visual é carregada sob demanda, não bloqueia a interface, não repete após atualização e é desabilitada para análise manual, falha, recusa e pendência.
- Validação direcionada executada: 16 testes Vitest aprovados nos módulos de pedidos/status/resultados e 10 testes parametrizados dos cenários Mercado Pago. `npm run typecheck`, `npm run lint` e `npm run build` concluídos; a homologação visual autenticada continua pendente.
- O pacote `canvas-confetti` foi adicionado apenas como dependência local para o carregamento sob demanda. O `npm install` reportou 8 vulnerabilidades no grafo de dependências (3 moderadas, 2 altas e 3 críticas), ainda não tratadas nesta missão.
- Não houve pagamento real, consulta à Simples API ou execução de SQL remoto pelo agente. A Migration 030 foi executada manualmente pelo proprietário.
- `npm audit` foi executado com acesso ao registry: 8 vulnerabilidades (3 moderadas, 2 altas e 3 críticas), concentradas em ferramentas de desenvolvimento (`vitest`, `vite`, `esbuild`, `tinypool`, `cross-spawn`) e em `zod`. As correções sugeridas exigem upgrades major de Vitest/Vite/Zod; nenhuma atualização automática ou `--force` foi aplicada nesta missão. O risco permanece documentado para tratamento compatível separado.
- Branch `feature/0-11-4-operational-automation` criada a partir da Fase A da 0.11.3.
- A Central operacional `/admin/central-operacional` apresenta tarefas reais derivadas de pedidos pagos, documentos pendentes e andamento operacional; a atualização de tarefas exige administrador e CSRF.
- A Central também deriva tarefas para assinaturas, vistorias, autorizações/CSV, revisão técnica e conclusão, com filtros por status, prioridade, serviço e responsável e indicadores operacionais reais.
- A sincronização aplica as condições e documentos exigidos persistidos no workflow; tarefas obsoletas de pedidos concluídos/cancelados são encerradas com marcação de automação, sem reabrir encerramentos manuais. A listagem de pedidos pagos é paginada e os indicadores distinguem pagamentos aguardando atendimento, processos em andamento, espera do cliente e concluídos.
- Notificações internas reutilizam `order_events`, são criadas com chave idempotente, entregues aos destinatários do pedido e respeitam o perfil autenticado.
- A Migration 030 (`database/updates/030_operational_automation*.sql`) está instalada e estruturalmente validada na Hostinger. O precheck, SQL principal e verify confirmaram 12 etapas iniciais, incluindo `ENGINE_REGISTRATION` e `ENGINE_NO_INVOICE`, sem duplicidades. Não houve pagamento, e-mail ou WhatsApp real.
- A manutenção existente de lembretes continua idempotente e seus eventos agora alimentam a caixa de notificações; permanecem pendentes a validação MariaDB e a homologação visual autenticada.

## 0.11.3 — automação documental e experiência do cliente

- A branch `feature/0-11-3-document-automation` ativa as áreas autenticadas de regularizações, pagamentos e suporte para clientes.
- A extração documental é local no navegador administrativo, com PDF.js para PDFs digitais e OCR Tesseract.js em português somente quando necessário.
- Dados extraídos ficam como sugestões com origem, método, página e confiança para conferência humana; OCR não é tratado como autenticação documental.
- Nenhum SQL remoto foi executado pelo agente. As Migrations 028, 029 e 030 estão instaladas e validadas manualmente pelo proprietário na Hostinger.
- A extração atende PDFs digitais e mistos localmente: PDF.js lê páginas com texto e Tesseract.js usa os assets locais em português somente nas páginas insuficientes. O resultado continua sujeito à conferência humana e não é prova de autenticidade.
- O painel `/admin/modelos-documentos` administra rascunhos, versões publicadas, variáveis seguras e prévias sem JavaScript arbitrário. A Migration 029 (`database/updates/029_document_templates*.sql`) foi importada e validada manualmente pelo proprietário; não deve ser reexecutada.
- As listas de regularizações e pagamentos do cliente usam pesquisa, filtro e paginação server-side de dez registros; a ação de pagamento só aparece para estados elegíveis.
- A geração documental efetiva está disponível nos detalhes administrativos: modelos publicados são validados por serviço, campos ausentes bloqueiam a geração, PDFs textuais usam A4/paginação e PDFs-base exigem campos nomeados compatíveis. O arquivo é salvo no armazenamento privado e vinculado ao pedido.
- Cada geração preserva código/versão do modelo, dados utilizados, hash SHA-256, administrador e documento independente; a opção de assinatura cria apenas uma solicitação no fluxo documental existente.
- O verify da Migration 029 foi corrigido para usar aliases qualificados, banco explícito, conferência de 16/11/10 colunas, 11 índices, seis FKs e contagem informativa de hashes duplicados. A migration não foi reexecutada.

## 0.11.2 — experiência operacional e documentos

- Ações de orçamento permanecem visíveis e alinhadas no desktop, com quebra responsiva no mobile; menus de três pontos não foram reintroduzidos.
- O acompanhamento usa uma única área documental compartilhada para endereço pós-pagamento, pendências, documentos recebidos e histórico enviado/analisado.
- A gestão documental foi incorporada aos detalhes administrativos de cada pedido.
- Downloads privados preservam bytes e SHA-256, acrescentam extensão conforme o MIME validado e oferecem visualização inline sem criar URL pública.
- Migration 028 continua instalada e validada; nenhuma migration ou SQL remoto foi executado.

## 0.11.1 — acesso a pedidos e acompanhamento documental

- Branch corretiva criada a partir da `main` 0.11.0 para corrigir os destinos de pedidos por perfil: cliente, parceiro e administrador.
- A listagem de orçamentos de cliente/parceiro exibe `Ver pedido`, `Ver orçamento` e `Compartilhar` diretamente, sem menu de três pontos.
- `OrderTrackingPage` é a apresentação única do acompanhamento e dos documentos para cliente e parceiro; o painel documental separado não é mais montado nessas rotas.
- Migration 028 permanece instalada e validada; nenhuma migration ou SQL remoto foi executado nesta etapa.

## 0.11.0 — central operacional e gestão documental

- Branch `feature/0-11-0-operational-center` criada a partir da main `d5d47929a474861e19158c3257a388e988c14881`.
- Backend preparado para solicitações documentais administrativas, envio de arquivos pela equipe, devolução de documentos assinados, revisão e grupos de acompanhamento.
- A estrutura `service_order_operational_data` prepara a ficha operacional sem alterar snapshots contratuais.
- A Migration 028 foi importada e validada manualmente pelo proprietário na Hostinger (MariaDB 11.8.9), incluindo tabelas, colunas, `notification_sent_at`, índices e chaves estrangeiras.
- Os últimos ajustes corrigem o `commercial_number` das notificações administrativas, restringem uploads a contas/parceiros operacionais ativos e tornam o registro do arquivo, evento, solicitação e avanço documental transacional.
- Validações locais: 35 testes direcionados aprovados, lint, typecheck, build, sintaxe Node.js e validação estática da Migration 028. Homologação online do código final permanece pendente.

## 0.10.21 — escopos por categoria veicular

- Causa confirmada: a Migration 010 cadastrou os vínculos das modalidades apenas para `AUTOMOBILE` e `PICKUP`, e esses vínculos são a fonte efetiva do catálogo em ambos os lados da aplicação.
- A matriz 0.10.21 cobre Automóvel, Picape, Motocicleta, Caminhão e Ônibus de forma conservadora; cor, rodas e itens genéricos têm escopo amplo, enquanto carga, carroceria, lotação e eixos seguem os escopos compatíveis com os campos e avaliadores existentes.
- A Migration 027 (`database/updates/027_vehicle_modification_category_scopes.sql`) é necessária para atualizar dados persistidos. Precheck e verify estão prontos; não houve SQL remoto nem alteração das migrations 001–026.
- Testes direcionados: 61 aprovados. A homologação real dos cinco formulários e a importação manual da Migration 027 permanecem pendentes.

## 0.10.20 — ajustes consolidados da homologação comercial

- Branch `fix/0-10-20-commercial-homologation` em preparação a partir da main `8470544131643e50743b5e0c3df7433e02b784e1`.
- Aviso de vistoria compartilhado no resultado e no PDF; a publicação online ainda não foi verificada pelo agente.
- Lotação e dispositivos de carga utilizam dados estruturados e análise manual específica para casos especiais; não houve alteração de preços, banco ou migrations.
- As telas administrativas de orçamentos e serviços solicitados agora usam paginação consistente e o detalhe do pedido apresenta carregamento, erro e foco/rolagem após a consulta. A suíte integral permanece limitada por falhas de workers do ambiente Windows; validações direcionadas e build final foram aprovados.

## 0.10.19 — correção de orçamentos públicos e orientações operacionais

- Branch `fix/0-10-19-public-budget-permissions` criada a partir da main `38da75e6d586882f70be9ab6d29388c280d6d230`.
- A causa do bloqueio foi identificada no fluxo de sessões autenticadas: CSRF ausente ou antigo retornava `CSRF_INVALID`, mas os formulários exibiam a mensagem genérica de permissão. A correção renova o token pela rota autenticada existente e repete somente o POST público uma vez.
- O endpoint continua público para visitantes sem autenticação; sessões válidas preservam CSRF, permissões, atribuição, rate limit e isolamento. Origem inválida e proibição real não são convertidas em sucesso.
- O componente `OperationalGuidance` foi compartilhado por GNV, adaptação PCD, alteração de lotação e dispositivo de carga, sem alterar regras comerciais ou normativas.
- Validação direcionada inicial: 23 testes aprovados. Suíte completa e publicação ainda pendentes nesta branch.

## 0.10.18 — simplificação comercial e operacional em preparação

- Branch `fix/0-10-18-modifications-commercial-flow` em preparação, sem merge na main nesta etapa.
- A contratação inicial não bloqueia modalidades que começam pela autorização por exigir nota fiscal, CSV, ECV, certificado ou comprovante da execução; os documentos continuam no acompanhamento operacional quando aplicáveis.
- GNV e alteração de combustível foram ajustados; potência, cilindrada e blindagem não aparecem em novas contratações de Outras Modificações, sem exclusão de históricos.
- Validação local direcionada aprovada; suíte completa, build e homologação online ainda pendentes. Não houve SQL remoto, migration nova ou chamada paga à Simples API.

## 0.10.17 — catálogo completo em preparação

- Branch `feature/0-10-17-complete-modifications` baseada na main `cec2720806fd0aff4eccda9e987e3f874cc3beb7`.
- Removida a dependência de homologação administrativa individual. Os caminhos automáticos usam as regras do backend; casos insuficientes, contraditórios ou excepcionais continuam em análise individual.
- Não foi criada nem executada a Migration 027: a revisão confirmou que a disponibilidade e os caminhos de avaliação podem ser corrigidos no código, preservando preços, desativações e configurações persistidas.
- Validação online e MariaDB remoto não foram executados nesta etapa. Permanecem staging, noindex e Mercado Pago TEST.

## 0.10.16 — Grupo B em preparação

- Branch `feature/0-10-16-gnv-fuel-armor`, baseada na main publicada em `35a93f3`; a versão 0.10.16 ainda não foi integrada à main.
- Grupo B cobre `GNV_INSTALLATION`, `GNV_REMOVAL`, `FUEL_CHANGE`, `SECURITY_ARMOR_INSTALLATION` e `SECURITY_ARMOR_REMOVAL`, preservando triagem manual para incompatibilidade, desconhecido e documentação insuficiente.
- A Migration 027 foi removida por não ter sido aplicada. A homologação das cinco modalidades ocorre no catálogo administrativo existente, com confirmação individual e auditoria.
- MariaDB real, homologação autenticada e versão online ainda não foram validados. Preservar staging, noindex e Mercado Pago TEST.

## 0.10.15 — branch preparada para homologação

- Branch `fix/0-10-15-budget-scroll-email-branding`, baseada na main `535aaf2af721b1a49e4ba2460fb530de64ab7bb7`; merge e deploy ainda não autorizados/realizados nesta etapa.
- Inclui rolagem acessível ao resultado compartilhado, proteção contra cliques duplicados, descrição automática de rodas e pneus e template HTML/texto de recuperação de senha.
- O proprietário confirmou em homologação o recebimento do e-mail de recuperação, o orçamento de rodas/pneus `DM-2026-000014` (R$ 975,80) e a mudança de cor anterior. Não extrapolar essas evidências para outros cenários.

## 0.10.14 — publicada para homologação

- Branch integrada em fast-forward na `main` no commit `3e36c6a557ab3fda1afa7d1c9a4f1895b58d1c57`; rollback `rollback-before-0.10.14` aponta para `976fc05a05b540ad5a948c7cb29542ca36871ab2`.
- Corrigido o bloqueio indevido de `WHEELS_TIRES`: `YES` não exige medidas/descrição; `NO` é análise manual; `UNKNOWN` usa medidas, diâmetro, para-lamas e contato.
- O backend preserva incompatibilidades explícitas e retorna motivos específicos. O resultado calculado pelo backend continua autoridade sobre o cálculo auxiliar do frontend.
- Mudança de cor `DM-2026-000010` permanece homologada pelo proprietário conforme registro anterior; suas regras não foram alteradas.
- Validação final: 75 arquivos/474 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados. Homologação visual e endpoint persistente ainda pendentes.
- Recuperação de senha corrigida com resposta uniforme após falha de token/e-mail, OWNER inequívoco por CNPJ, invalidação de tokens pendentes e validação HTTPS da origem. Validação final: 76 arquivos/478 testes. DNS de `docmotor.online` não resolveu nesta sessão; deploy online não foi declarado concluído.

## 0.10.13 — formulário condicional de rodas e pneus

- Implementação integrada na `main` em fast-forward no commit `d251211c4aa37a2cbae3e26a38c4d0f6720e41af`; rollback `rollback-before-0.10.13` aponta para `be49598b6f85b15dfac18ef1266d9e5dacc8a338`.
- Componente compartilhado nos fluxos de Outras Modificações e Suspensão, com respostas Sim, Não e “Não sei informar, preciso de ajuda”. O backend é a autoridade para normalização, cálculo e compatibilidade legada.
- Validação local: 75 arquivos/471 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados. A avaliação aceita `UNKNOWN` somente quando as medidas e respostas complementares são compatíveis; `NO`, incompleto e incompatível permanecem manuais. O código foi publicado no GitHub; a versão online/deploy Hostinger ainda não foi confirmado.
- Pendentes: homologação manual cliente/parceiro, recuperação/PDF de orçamentos antigos e confirmação visual na Hostinger após eventual publicação.

## 0.10.12 — regras operacionais do Grupo A

- Publicada na `main` no commit `d93b4198b4fce27fda408833eac5ef3f7b18378e`; rollback `rollback-before-0.10.12` aponta para `e64d6717b42c8d2f1bbfd5f580d12691dff6116f`. O push para `origin/main` foi confirmado. A versão online/deploy Hostinger não foi declarada: `docmotor.online` não resolveu por DNS durante as verificações HTTP.
- Correção final aplicada no `ModificationList`: pintura e envelopamento alternam entre si sem apagar os dados preenchidos; a seleção é limitada às modalidades ativas e compatíveis retornadas pelo catálogo.
- O orçamento persistente de `OTHER_MODIFICATIONS` foi coberto por teste de rota com cobrança condicional, quantidade, valor, nome/descrição e natureza financeira persistidos; a configuração incompleta continua em `ANALYSIS_REQUIRED` com total nulo.
- Motivos específicos produzidos por `assessModificationRule` agora chegam ao resultado da análise manual. Nenhuma alteração de preço, pagamento, comissão, carteira ou migration foi feita.
- Validação local final: 75 arquivos e 468 testes aprovados em worker único, lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Branch dedicada `fix/0-10-12-group-a-operational-rules` em desenvolvimento a partir da main 0.10.11.
- O fluxo comercial não bloqueia assistência apenas porque a modificação já existe ou porque autorização prévia, CSV ou ECV ainda serão providenciados. Esses itens continuam documentais/operacionais quando aplicáveis.
- A apresentação de cor/envelopamento foi simplificada para tipo, cores livres, abrangência superior a 50% e observações; a classificação técnica continua no backend.
- Migration 026 e migrations anteriores permanecem aplicadas conforme confirmação do proprietário; não houve SQL remoto. Homologação integrada, documentos privados persistentes e validação online desta versão permanecem pendentes.

## 0.10.11 — SMTP, armazenamento persistente e Grupo A

- O proprietário confirmou no MariaDB 11.8.9 da Hostinger a aplicação das Migrations 001–025 e da Migration 026. O verify definitivo confirmou 5 tabelas necessárias, migration 026 registrada, 3 modalidades do Grupo A confirmadas e nenhuma duplicidade. A Migration 013 não pertence ao projeto.
- Configuração SMTP revisada para cadastro inicial, atualização sem sobrescrever senha vazia, credenciais AES-256-GCM, fallback controlado para ambiente, SSL/TLS na porta 465 e STARTTLS obrigatório na 587. O painel não retorna segredos e exibe somente máscara, origem e diagnóstico sanitizado.
- Documentos privados usam `PRIVATE_DOCUMENTS_DIR`, com criação restrita, diagnóstico administrativo, validação de caminho real, symlink, assinatura, tamanho, upload e download autorizado fora de `dist`/pastas públicas. A persistência online após deploy ainda depende de teste real na Hostinger.
- A versão 0.10.11 foi publicada na `main` e na Hostinger para homologação; SMTP real foi aprovado pelo proprietário. A homologação funcional dos orçamentos do Grupo A e a confirmação de persistência online dos documentos privados continuam pendentes. Não houve envio real de e-mail ou SQL remoto pelo agente nesta etapa.

## 0.10.11 — motor de regras em desenvolvimento

- Grupo A (SP) recebeu preparação de homologação efetiva para `COLOR_CHANGE`, `WRAPPING` e `WHEELS_TIRES`; os formulários agora coletam dados estruturados e o backend calcula o diâmetro das rodas antes de classificar o caso.
- A Migration 026 está aplicada e validada manualmente pelo proprietário; seus quatro arquivos SQL permanecem documentados para auditoria e não devem ser reexecutados.
- Documento operacional: `docs/HOMOLOGACAO-GRUPO-A-0.10.11.md`. Casos desconhecidos, incompatíveis ou sem comprovação continuam em análise manual; não há homologação jurídica automática das demais modalidades.
- Branch `feature/0-10-11-modifications-rules-engine`, baseada na main 0.10.10.
- Implementado o registro de regras das 24 modalidades de `OTHER_MODIFICATIONS`, mantendo `legal_status` como autoridade para impedir aprovação automática sem confirmação administrativa.
- A matriz, fontes, limitações e critérios estão em `docs/REGRAS-MODIFICACOES-0.10.11.md`.
- O endpoint administrativo do catálogo retorna metadados de regra e indicadores de itens ativos, confirmados, pendentes e sujeitos a análise.
- A validação de carroceria exige tipo, espécie, carroceria, transição e documentação compatíveis; a matriz automática é restrita e não promove `legal_status`. A mensagem superior de validação é única, com detalhes mantidos nos campos.
- Validação local concluída: 454 testes aprovados em worker único, lint, typecheck, build, sintaxe Node.js e `git diff --check`. Não houve merge na main, migration, SQL remoto ou chamada à Simples API.
- A implementação cobre 24 modalidades: 15 com caminhos condicionais automatizáveis e 9 sempre encaminhadas para análise manual; qualquer pendência de catálogo, legalidade, documentação ou cobrança mantém o resultado manual. A administração recebe indicadores separados para catálogo, regra, bloqueio de banco, pendência jurídica, análise manual e pendência comercial.
- Não houve necessidade de atualização de schema ou dados persistidos; nenhum arquivo SQL foi criado ou alterado por esta etapa. Os seis SQLs locais não relacionados permanecem fora do escopo.

## 0.10.10 — preparação para homologação de Outras Modificações

- Branch `fix/0-10-10-modifications-homologation`: fluxo público persistente corrigido para chamar `evaluateModifications`, preservando o catálogo e as cobranças do backend.
- O painel administrativo mantém o catálogo em `/admin/catalogo-modificacoes` e a configuração comercial em `/admin/servicos-e-precos`; nenhum item foi marcado como legalmente confirmado por código.
- Documento de homologação: `docs/HOMOLOGACAO-OUTRAS-MODIFICACOES.md`.
- Validação online, revisão dos 27 itens, documentos, escopos por UF/categoria e aprovação comercial permanecem pendentes do proprietário.
- Cobranças declarativas do fluxo público agora carregam a estrutura completa persistida, incluindo condições e quantidades; configuração completa calcula o orçamento e configuração incompleta permanece em `ANALYSIS_REQUIRED`, sem total ou contratação.
- Ações de `OTHER_MODIFICATIONS` usam azul institucional; validação local final: 71 arquivos e 448 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados. Homologação visual e online continuam pendentes.

## 0.10.9 — refinamento da central de consultas

- Implementação concluída na branch `fix/0-10-9-consultations-branding`; catálogo público, cliente e parceiro usam ações azuis escopadas e modal comercial simplificado.
- Ajuste final validado localmente: controles usam `#1942E8`, o modal de CRLV reage à UF selecionada e o Escape fecha o diálogo independentemente do foco.
- Validação local: 71 arquivos e 443 testes aprovados em worker único, lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Mantidos os 89 serviços, CRLV por UF, descontos de parceiro, controle de margem e administração do catálogo. Não houve migration, SQL remoto ou alteração financeira.
- Pendente: confirmação online da versão 0.10.9, validação visual manual em desktop/mobile e homologação das mensagens reais no WhatsApp.
- Publicação no GitHub concluída em `09d60c716903fe5a77485a739ee9f11a782bc264`; a verificação HTTP posterior ainda encontrou `0.10.8` em `/api/health`, `/api/runtime-config` e `/manifest.json`. `/consultas` respondeu HTTP 200. Deploy da Hostinger e versão online 0.10.9 permanecem pendentes.

## 0.10.8 — preparação para homologação

- Correção final do editor de preços concluída na branch: prévia, CRLV e salvamento usam a mesma conversão de reais para centavos. Validação local: 71 arquivos/443 testes em worker único, lint, typecheck, build, sintaxe Node.js e `git diff --check`.

- Revisão final validada localmente: CRLV público sem campos comerciais internos, menu CLIENT alinhado ao `admin-navigation`, painel estilizado e preços alternáveis entre fixo/sob consulta com confirmação administrativa quando exigida.
- Testes finais: 71 arquivos, 437 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.
- Implementação em `fix/0-10-8-consultations-navigation-ui`; não integrada à `main` nesta etapa.
- `/consultas` é público e usa endpoint próprio; `/cliente/consultas`, `/parceiro/consultas` e `/admin/consultas` permanecem contextos separados.
- O catálogo público não retorna preço/desconto/margem de parceiro, custos de fornecedor ou dados administrativos. A central do parceiro mantém economia oculta por padrão.
- Painel administrativo recebeu busca, filtros de categoria/status, contagem, abas Catálogo/CRLV por UF, labels visíveis e edição dos campos persistidos.
- Pendente: lint, typecheck, suíte completa, build e homologação visual/online após publicação da branch.

## 0.10.7 — central de consultas e emissão de CRLV

- Publicada na `main` em `746ff38ea5497e992ae8445b2d9a001b0a14c3c1`; rollback `rollback-before-0.10.7` aponta para `9bff02f13507fbf0c604912fdf02330ffd144c4f`.
- Deploy online confirmado em 02/12/2026: `/api/health`, `/api/runtime-config` e `/manifest.json` retornaram versão `0.10.7`. `APP_ENV=staging`, `allowIndexing=false`, `X-Robots-Tag: noindex`, `nosniff`, `X-Frame-Options` e `Referrer-Policy` foram observados.

- Implementação em andamento exclusivamente na branch `feature/0-10-7-consultation-marketplace`, baseada na `main` após a versão 0.10.6.
- Catálogo oficial v2 incorporado em `docs/catalogos/docmotor-catalogo-consultas-v2.json`: 89 serviços, sendo consultas manuais e CRLV com tabela própria por UF.
- Migration 025 foi importada e validada manualmente pelo proprietário no banco `u891593158_doc` em 02/12/2026, MariaDB 11.8.9: `migration_025_count=1`, catálogo=89, ativos=89, CRLV UFs=27, motor=1, desconto padrão=89, duplicidades=0, protegidos ativos=56 e consultas sem modo=0. Não reexecutar.
- Backend preparado para catálogo publicado, edição administrativa individual, preços por UF do CRLV e atendimento manual via WhatsApp; não há pedidos, comissões, carteira, pagamentos ou chamadas externas.
- Catálogo público autenticado, formulário dinâmico e card da home usam carregamento sob demanda dentro do módulo autenticado; a home não importa o JSON nem as telas da central.
- Configuração inicial: os 89 serviços são semeados como `PUBLISHED` para solicitação manual; o administrador pode desativar cada serviço individualmente. Consulta por Motor usa o identificador `VEICULAR_SIMPLES_INPUT_MOTOR`, preço de R$ 79,90 e campo obrigatório `MOTOR`.
- Privacidade: solicitações com dados protegidos são aceitas para atendimento manual, mas identificadores pessoais não são enviados em URLs de WhatsApp; finalidade, autorização e disponibilidade ficam sob conferência do suporte.
- Validação local concluída: 70 arquivos e 433 testes aprovados em worker único, lint, typecheck, build, sintaxe Node.js, validação estática dos INSERTs/JSON/ordem da Migration 025 e `git diff --check`.
- `/admin/consultas` expõe cadastro/edição de campos, obrigatoriedade, preço, modo, desconto, ordem, destaque, status e tabela de 27 UFs do CRLV. A edição comum não marca automaticamente revisão de privacidade nem publica um rascunho.
- A central do parceiro usa um olho global para os valores de parceiro, com preço final visível por padrão e desconto/margem ocultos. O catálogo usa atendimento manual e não cria movimentações financeiras.
- Pendentes: homologação visual autenticada e confirmação do fluxo WhatsApp pelo proprietário. A homologação funcional online não deve ser considerada concluída apenas pelos testes automatizados e HTTP.

## 0.10.6 — performance e otimização

- Publicação autorizada e integrada na `main` no commit `74270ba5fe61b61975bf400f2a82965069e71107`; rollback `rollback-before-0.10.6` aponta para `32d9273a52a319cf7a96c12aac1ca7b6d4cec16b`.
- Branch criada: `feature/0-10-6-performance-optimization`, baseada na `main` em `32d9273a52a319cf7a96c12aac1ca7b6d4cec16b6`.
- Code splitting implementado em `src/App.tsx` com `React.lazy`/`Suspense`, preservando URLs, APIs, permissões e módulos funcionais.
- `RouteBoundary` agora trata falhas de carregamento de chunks com mensagem acessível e atualização manual; recuperação de orçamento e formulários públicos usam o mesmo fluxo.
- Build de referência: JavaScript 1.453,60 kB / 627,95 kB gzip; build otimizado final: entrypoint 155,52 kB / 49,64 kB gzip. CSS final: 99,34 kB / 19,06 kB gzip.
- Imagens da home receberam dimensões/decodificação adequadas; hero priorizada e faixa editorial abaixo da dobra com lazy loading. PNGs originais preservados.
- Testes visuais, Lighthouse, métricas reais de rede/cache frio e confirmação online da Hostinger permanecem pendentes; a versão não deve ser considerada implantada até os endpoints retornarem `0.10.6`.
- Pendências anteriores preservadas: homologação financeira da 0.10.4 no commit `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`, central autenticada/QR/WhatsApp/isolamento da 0.10.5 e artes comerciais oficiais.

## 0.10.5 — crescimento comercial e aquisição de parceiros

- Branch dedicada criada: `feature/0-10-5-commercial-growth`, baseada na `main` em `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`.
- Implementação inicial: páginas públicas segmentadas em `/parceiros`, `/parceiros/desmanches`, `/parceiros/oficinas`, `/parceiros/comercios` e `/parceiros/empreendedores`, preservando a home pública.
- Central autenticada `/parceiro/divulgacao` reutiliza o link real do parceiro, com cópia, WhatsApp, compartilhamento nativo e QR Code local. Materiais oficiais ainda não são apresentados como disponíveis.
- A dashboard do parceiro também oferece o atalho `Divulgar`; menu, rota e QR Code reutilizam a atribuição persistida existente.
- A pendência financeira/comercial da 0.10.4 permanece aberta em `docs/HOMOLOGACAO-FASE-0.10.4.md`.
- Validação automatizada desta revisão: 66 arquivos de teste e 404 testes aprovados; lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados. Validação visual autenticada/online ainda pendente; não há merge na `main` nem chamadas pagas, pagamentos ou SQL remoto.
- Revisão visual local: páginas públicas verificadas em navegador real em desktop maximizado e viewport reduzido; CTAs, imagens, copy segmentada e ausência de materiais fictícios foram conferidos. Não foi possível reproduzir exatamente 390×844, 1440×900 e 320px nem autenticar um parceiro neste ambiente; dashboard, QR Code decodificado e isolamento entre contas permanecem pendentes de homologação autenticada.
- Performance: `dist/assets/index-*.js` ficou em aproximadamente 1,45 MB (628 kB gzip) e `index-*.css` em 100,85 kB (19,36 kB gzip). O aviso é causado pelo bundle monolítico existente e por `qrcode`, também usado estaticamente em pedidos/PDF; não foi aplicada refatoração estrutural nesta versão.
- Rollback preparado: `rollback-before-0.10.5` aponta para a main remota confirmada `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`.
- Correções complementares da branch: CTA contextual para parceiro ativo, validação do status do link de indicação, fallback móvel de clipboard sem falso sucesso, tratamento de cancelamento/falha do compartilhamento e metadados Open Graph/Twitter renderizados no HTML do servidor.
- O texto da landing de desmanches foi corrigido para `PARA DESMANCHES E VENDEDORES DE MOTORES`; a falha do catálogo agora é distinta de um catálogo carregado sem serviços elegíveis.
- QR Code validado por geração efetiva de matriz e PNG nos testes. Permanecem pendentes a leitura em dispositivo real, a homologação autenticada da central, o isolamento entre parceiros e a conferência visual nas resoluções exatas solicitadas.
- Artes comerciais oficiais continuam pendentes; a otimização estrutural do bundle JavaScript permanece fora do escopo da 0.10.5.
- Correção final validada antes da publicação: texto de desmanches revisado. A homologação financeira da 0.10.4 permanece pendente e vinculada ao commit `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`.
- Publicação autorizada concluída em fast-forward na `main`: `fff641f6c86d92ea22394d2b7f5951b762454998`; push para `origin/main` confirmado. A verificação online encontrou a Hostinger ainda servindo `0.10.4`, portanto o deploy automático da 0.10.5 ainda não está confirmado.

## 0.10.4 — auditoria final em branch dedicada

- Publicada na `main` pelo fast-forward do commit `3e1f76fc52fd284dda589f431d9642620987650f`; o push para `origin/main` retornou sucesso em 2026-12-01. A confirmação online da Hostinger permanece pendente por falha de resolução DNS neste ambiente.
- Rollback preservado: `rollback-before-0.10.4` → `424dec3ea7556cb26f50bf04c6d4bf71aeb42807`.
- Correções finais publicadas na branch no commit `e721fb1eaabc7558d8007e3667d08ad8ed9acb60`; rollback preparado em `rollback-before-0.10.4`, apontando para `424dec3ea7556cb26f50bf04c6d4bf71aeb42807` (0.10.3).
- A branch `feature/0-10-4-partner-affiliate-experience` foi criada a partir da main em `424dec3ea7556cb26f50bf04c6d4bf71aeb42807`.
- Auditoria final publicada na branch no commit `a9fa5e2cafe2d1f6cef9cbcd35c93852ef04083a`.
- Implementada a primeira base da jornada de parceiros: listagem protegida de serviços contratados, snapshot de comissão calculada e estrutura de indicação com proteção temporal.
- Migration 023 foi importada e verificada pelo proprietário na Hostinger: MariaDB 11.8.9, `migration_023_count=1`, três tabelas presentes, zero códigos duplicados, zero referências inválidas e zero eventos órfãos. Não reexecutar.
- A auditoria corrigiu persistência longa do visitante, atribuição por conta, transação/concorrência, códigos escaláveis e métricas separadas por origem.
- A Migration 024 foi importada e verificada manualmente pelo proprietário na Hostinger: MariaDB 11.8.9, `migration_024_count=1`, `balance_table_present=1`, `environment_columns_present=2`, `duplicate_environment_balances=0` e `test_balances_migrated=0`. Não reexecutar nem solicitar nova importação.
- A revisão pontual corrigiu a associação de visitantes respeitando a proteção cronológica de 15 dias entre dispositivos, o ambiente da carteira baseado em pagamento aprovado e a preservação do ambiente do crédito original em estornos.
- Códigos novos de indicação usam sequência numérica curta, com expansão natural de dígitos; códigos legados permanecem estáveis e a unicidade continua protegida pelo banco.
- Pendentes: validação visual/funcional na Hostinger e autorização explícita para qualquer merge na main.
- O dashboard não exibe mais o formulário de colaboradores no início; o gerenciamento está em `/parceiro/colaboradores`, preservando a autorização do responsável. A atribuição direta após o prazo de proteção mantém o parceiro anterior até uma nova indicação válida.
- Os SQLs gerados das Migrations 023 e 024 foram corrigidos para consultar `information_schema` com `table_schema = 'u891593158_doc'`; a execução real de ambas foi confirmada pelo proprietário.
- Limitações: não foram realizadas chamadas reais à Simples API, cobranças, transferências ou testes visuais automatizados.

## 0.10.3 — dashboards premium mobile publicada para homologação

- Branch `feature/0-10-3-premium-app-dashboards` integrada à `main` no commit `3032e561ea94735c95e39bb24bdcabff0f1ab1c8`; rollback `rollback-before-0.10.3` aponta para `8b60b07b5c5627222059218dba390ba63b575aa2`.
- Implementada uma camada mobile compartilhada para os três perfis autenticados, mantendo o shell desktop e os contratos de API existentes.
- Cliente: atalhos, CTA de regularização, orçamentos recentes e estados reais de carregamento/erro/vazio.
- Parceiro: carteira com saldo real, atalhos operacionais e serviços existentes; itens ainda não disponíveis permanecem desabilitados.
- Administrador: indicadores alimentados por resumo, listagem de pedidos e saques existentes; contagens indisponíveis não são inventadas.
- Banco, migrations, regras comerciais, pagamentos, credenciais e integrações não foram alterados.
- Validação visual em dispositivo real ainda pendente; não considerar a etapa homologada antes da conferência do proprietário.
- Listagens de orçamentos e pedidos receberam o controle mobile compartilhado “Filtros”; o painel reaproveita pesquisa, situação, serviço e situação financeira já existentes.
- Auditoria final corrigida na mesma branch: menu lateral e drawer usam `roleNavigation`; a navegação inferior não usa `slice()` e possui destinos/ações explícitos para cliente, parceiro e administrador. O cliente direciona orçamentos não contratados para continuar e pedidos vinculados para acompanhar. O saldo do parceiro diferencia carregamento, sucesso e falha. O drawer move o foco para fechar, fecha com Escape e devolve o foco anterior; filtros não manipulam DOM diretamente.
- Validação local desta revisão: lint, typecheck, 61 arquivos/386 testes, build, sintaxe Node.js e `git diff --check` aprovados. A revisão visual autenticada na Hostinger, incluindo 320/360/390/430 px e desktop, ainda não foi executada pelo agente e permanece pendente.
- Correção CSS posterior: `.mobile-app-drawer-layer` não depende mais de `.is-open` nem é sobrescrito por `display:none`; os estilos duplicados sem correspondência foram removidos. O formulário existente de colaboradores foi exposto em `#colaboradores` no painel mobile somente para responsáveis `OWNER`. Nova validação local aprovada com 386 testes; homologação visual definitiva continua pendente.
- Publicação na `main` concluída no commit `36392c0fff8e4f7a142ebeeba6d3165060ca9f70`. A consulta HTTP real ainda encontrou a versão online 0.10.2, em staging e noindex; o deploy automático da Hostinger permanece pendente de atualização.

## 0.10.2 — correção mobile publicada para homologação

- Branch: `fix/0-10-2-mobile-hero-menu`, integrada à `main` no commit `4ef11574292331ca2833b58d80b634d64d734bd7`.
- Rollback: `rollback-before-0.10.2` → `f6f9c32144bd107f93100d8fbe2e16f71ffbf98c`.
- Hero mobile usa o mesmo modelo da imagem do rodapé: largura total, sem espaçamento lateral, `height: auto`, `display: block` e sem recorte/bordas.
- O botão contextual “Acompanhar pedido” recebe estilo específico dentro do menu hambúrguer, sem afetar outros links de acompanhamento.
- Versão sincronizada em `package.json`, `package-lock.json` e `public/manifest.json`.
- Não existe Service Worker próprio no repositório; a atualização de assets ocorre pelos arquivos hash gerados pelo Vite.
- Validação visual real nos viewports 320, 360, 390 e 430 permanece pendente de navegador/deploy. Não declarar homologação concluída sem essa conferência.

## 0.10.1-B1 — refinamento da hero e do acompanhamento mobile

- Branch: `fix/0-10-1-hero-mobile-button`, baseada na `main` em `ae72e65`.
- A imagem da hero mobile usa largura total e altura automática, preservando o enquadramento integral da arte como a imagem do rodapé.
- “Acompanhar pedido” recebeu fundo azul em degradê, bordas arredondadas e sombra em relevo, sem alteração do link ou do backend.
- Nenhuma alteração em banco, pagamentos, regras, integrações ou rotas foi realizada.
- Validações aprovadas: lint, typecheck, 60 arquivos/381 testes, build, sintaxe Node.js e `git diff --check`.
- Homologação visual em viewport mobile permanece pendente com o proprietário. `/api/health`, `/api/runtime-config` e `/manifest.json` não puderam ser verificados nesta sessão porque `docmotor.online` não resolveu DNS.

## 0.10.1-B1 — faixa editorial da home publicada para homologação

- Branch: `fix/0-10-1-mobile-app-experience`.
- Hero mobile preserva melhor a imagem, o título mantém as duas linhas solicitadas, a grade exibe quatro cards em duas colunas e `Consultas` permanece sem link.
- Ícones e números de “Como funciona” ficam na mesma linha; o botão contextual “Acompanhar pedido” recebeu acabamento premium azul.
- `public/assets/rodape.png` foi adicionada somente à home, imediatamente antes do rodapé institucional, com escala proporcional no mobile.
- Nenhuma alteração em backend, banco, pagamentos, regras, integrações ou rotas foi realizada.
- Validações aprovadas: lint, typecheck, 60 arquivos/380 testes, build, sintaxe Node.js e `git diff --check`.
- Inspeção visual real em viewport mobile e deploy online permanecem pendentes de confirmação humana.
- Menu mobile corrigido na origem da especificidade CSS; o contexto de cliente é limpo quando a sessão não é ativa, expira, falha ou não possui orçamento autorizado.
- Home mobile compactada sem alterar contratos de API, formulários, preços, pagamentos, permissões ou banco.
- Imagens dos cards corrigidas após inspeção visual dos arquivos reais.
- Validações locais aprovadas: lint, typecheck, 380 testes, build, sintaxe Node.js e `git diff --check`.

## Ajustes da home premium — prontos para homologação visual

- Branch `fix/0-10-1-premium-home-adjustments` integrada à `main` no commit `6dfe57bd8fa97430e10635e3763a3b3261b262a4`; push realizado para `origin/main`.
- Imagem da hero, imagens dos cards, FAQ, diferenciais, seção removida e bloco flutuante foram ajustados conforme a solicitação, sem alterar formulários, checkout, pagamentos, regras ou integrações.
- O menu mobile usa autenticação e `/api/budgets` existentes; o backend retorna o pedido vinculado apenas no escopo autorizado do cliente ativo.
- Validação local: lint, typecheck, 380 testes em worker único e build aprovados. Sintaxe Node.js e `git diff --check` serão registrados após a revisão final do commit.
- Deploy automático da Hostinger acionado pelo push; homologação visual permanece pendente de conferência humana.

## Etapa 0.10.1-B1 — home institucional pronta para homologação

- Branch de trabalho: `feature/0-10-1-premium-home`.
- Home pública reorganizada em componentes React reutilizáveis com direção Luxury Premium e foco no proprietário do veículo.
- Formulários, motor de regras, catálogo persistido, checkout, pagamentos, permissões e banco não foram alterados.
- Serviços públicos usam o catálogo do backend; “sem nota fiscal” permanece condição do cadastro de motor, não serviço separado.
- SEO e sitemap foram alinhados ao domínio autorizado `docmotor.online`, mantendo `ALLOW_INDEXING=false` e noindex.
- Validações finais aprovadas: lint, typecheck, 379 testes, build, sintaxe Node.js e `git diff --check`.
- Branch integrada à `main` no commit `f050e2a`; rollback `rollback-before-0.10.1-premium-home` aponta para `793e6b5fc6b13c9b958072688ccfb61369c8946e`.
- Deploy automático e homologação visual humana ainda aguardam confirmação na Hostinger.

## Hotfix administrativo premium 0.10.1 — publicado

- Branch `hotfix/0-10-1-admin-orders` integrada na `main` no commit `285a95d3f8513a76a0309d59a0982371545929b7`.
- Rollback `rollback-before-0.10.1-admin-orders-fix` → `950a7e7cc858126f1c0a8ca3945653628b5e8008`.
- Validações locais aprovadas: lint, typecheck, 378 testes, build, sintaxe Node.js e `git diff --check`.
- A verificação HTTP dos endpoints falhou por DNS indisponível no ambiente do Codex; isso não comprova falha do deploy da Hostinger.
- Staging, noindex, Mercado Pago TEST e ausência de SQL/migrations permanecem preservados.

## Hotfix administrativo premium 0.10.1 — aguardando publicação

- Branch: `hotfix/0-10-1-admin-orders`.
- Corrigida a rota de listagem de pedidos premium para `/api/orders/admin/list`.
- Filtros de serviço e situação financeira restaurados em `/admin/orcamentos`.
- Estados de carregamento, consulta vazia, sucesso e erro com retry foram explicitados; falha de API não apresenta métricas falsas.
- Validação local concluída: lint, typecheck, 378 testes, build, sintaxe Node.js e `git diff --check`.
- Merge e deploy ainda aguardam a etapa de publicação desta missão; homologação visual online permanece pendente.

## Fundação premium 0.10.1 — branch de homologação

- Branch: `feature/0-10-1-premium-foundation`.
- Commit final: consultar o relatório de entrega e o histórico da branch no GitHub.
- Painéis administrativos de orçamentos e serviços solicitados usam tabela reutilizável, ações responsivas, filtros, paginação e detalhes em português.
- Tokens premium e primitives reutilizáveis foram adicionados sem substituir o shell, permissões ou regras de negócio existentes.
- Validações locais aprovadas: lint, typecheck, 376 testes, build, sintaxe Node.js e `git diff --check`.
- Branch integrada à `main` no merge `399b5c09c487e42f633ace2a50215fd8e468a523`.
- Rollback publicado: `rollback-before-0.10.1-premium-foundation` → `64c53ff7e166bca97b95a49f9f3f1a5f2b8e0968`.
- O deploy na Hostinger não pôde ser confirmado por falha de resolução DNS de `docmotor.online`; a conferência visual humana continua pendente.

## Hotfix de homologação 0.10.1-A

- Branch integrada na `main`: `fix/0-10-1-homologacao-jornada`.
- Commit final: `00ea39ded843043a55a057da649410ee8c852f65`.
- Rollback publicado: `rollback-before-0.10.1-a-fix` → `60561651b7f2a40a03ce53a1e1f28572fa8aed37`.
- O fluxo de orçamento compartilhado não apresenta mais a tela visual independente de vinculação; a confirmação segura ocorre na página contratual.
- Ações da listagem administrativa usam menu compacto e layout flexível para evitar corte.
- Validação visual nos breakpoints e homologação online ainda dependem do proprietário; a verificação HTTP nesta sessão falhou por DNS local.

## Jornada comercial — etapa 0.10.1-A publicada

- Versão 0.10.1 integrada à `main` no commit `5b2253ed5c29e3e25b8498f082df08a1eb0fb532`.
- Rollback publicado: `rollback-before-0.10.1` → `ad618799bd301737f13fff5c8af132f9ef857cfc`.
- Contratação e checkout foram aproximados na mesma tela; o Card Payment Brick existente foi preservado.
- Acompanhamento traduz documentos, andamento e pagamento, apresentando `Aguardando análise` quando o financeiro está pago e o status operacional persistido ainda é `AWAITING_PAYMENT`.
- Reconciliação recupera o evento `PAYMENT_CONFIRMED` somente quando há confirmação autenticada e o evento ainda não existe.
- Homologação visual e funcional permanecem pendentes do proprietário. O deploy online não foi confirmado porque `docmotor.online` não resolveu DNS nesta sessão.

## Etapa 0.10.1-A — publicação concluída

- Desenvolvimento concluído na branch `feature/jornada-comercial`, commit `ad9fcc58c4d197a02c83ba91d8cd15f0b65cf951`.
- Checkout, acompanhamento e administração receberam os ajustes finais desta etapa.
- Testes locais aprovados: lint, typecheck, 370 testes, build, sintaxe Node.js e `git diff --check`.
- Branch integrada na `main` e publicada no GitHub; não foram executados migrations, SQL remoto, cobranças reais ou chamadas reais à Simples API.
- Homologação online e conferência visual permanecem pendentes.

## Hotfix 0.10.0.3 — publicado para homologação

- Branch: `hotfix/0-10-0-3-finalizacao-pagamentos`, integrada à `main` no commit `2de08f2`.
- Rollback: `rollback-before-0.10.0.3` → `aa954c231f8fe370cfaeaf6f6c2fc92da8d2e3f8`.
- Card Payment Brick, status financeiros, filtros, indicadores, reconciliação e acompanhamento do cliente foram alinhados aos contratos existentes.
- Validações locais executadas: lint, typecheck, 369 testes, build, sintaxe Node.js e `git diff --check`.
- Push para `origin/main` concluído; homologação visual e funcional online aguardam o proprietário.
- Não executados SQL/migrations, cobranças reais ou chamadas reais à Simples API.

## Hotfix 0.10.0.3 — branch dedicada

- Branch: `hotfix/0-10-0-3-finalizacao-pagamentos`, baseada na `main` em `aa954c231f8fe370cfaeaf6f6c2fc92da8d2e3f8`.
- Implementada reconciliação segura do Pix já criado, sem exigir nova cobrança, com atualização financeira idempotente e evento de linha do tempo.
- Checkout de cartão usa o Card Payment Brick oficial com Public Key do ambiente; Access Token, segredo, número do cartão e CVV não são expostos ao frontend nem persistidos.
- Acompanhamento foi alinhado às exigências documentais persistidas.
- Testes locais executados; homologação visual e verificação online ainda pendentes.
- Não executados SQL/migrations, cobranças reais ou chamadas reais à Simples API.

## Hotfix 0.10.0.2 — Pix Orders em branch dedicada

- Publicado na `main` no commit `8eae310a0a6cbd5c1a8cc7fecb06511170d8e985`.
- Rollback: `rollback-before-0.10.0.2` → `c20968013c4cc3f273eb752cf2edd6d700bdc2ed`.
- O push disparou o deploy automático; a verificação HTTPS dos endpoints falhou por DNS indisponível neste ambiente em 30/11/2026. Isso não comprova falha da Hostinger.
- A homologação manual deve confirmar versão `0.10.0.2`, staging, noindex, Mercado Pago `TEST` e credenciais preservadas.

- Branch: `hotfix/0-10-0-2-pix-orders`, baseada na `main` em `c20968013c4cc3f273eb752cf2edd6d700bdc2ed`.
- Causa confirmada do HTTP 400: o payload enviava `notification_url`, removido pela Orders API.
- O payload de homologação foi alinhado ao exemplo oficial do Mercado Pago; produção continua bloqueada.
- Diagnósticos de erro e webhook foram ampliados sem registrar tokens, segredos ou PII completa.
- QR visual local foi preparado para respostas sem `qr_code_base64`.
- Não há migration, SQL remoto, cobrança real ou chamada real à Simples API nesta missão.
- A branch foi integrada e publicada; homologação online permanece pendente de confirmação do proprietário.

## Publicação do hotfix 0.10.0.1

- Merge concluído na `main` e push realizado para `origin/main`.
- Commit final da `main`: `75fcfbd8cde14a0acd94d4ceb0b66b441594bba6`.
- Rollback: `rollback-before-0.10.0.1` → `16098d004a9b4526feb2b946aa89c0b7ba1a12f4`.
- A validação online foi tentada em 30/11/2026, mas a resolução DNS de `docmotor.online` estava indisponível neste ambiente; deploy e endpoints permanecem pendentes de confirmação manual.
- Não foram executados SQL, migrations, cobranças reais ou consultas reais à Simples API.

## Complemento do hotfix 0.10.0.1

- Corrigido o contrato Pix da Mercado Pago Orders API e a extração dos dados retornados.
- Implementado diagnóstico sanitizado de falhas no registro da tentativa, sem tokens ou payload bruto.
- Página administrativa de integrações usa um único shell com abas; revisão e pagamento usam checkout responsivo.
- Branch `hotfix/0-10-0-1-mercado-pago` foi integrada na `main`; homologação online permanece pendente.

## Hotfix 0.10.0.1 — branch dedicada

- Branch: `hotfix/0-10-0-1-mercado-pago`.
- Escopo: compatibilidade do webhook Mercado Pago Orders e exibição segura de credenciais administrativas.
- A validação HMAC usa timestamp em milissegundos, `data.id` e continua rejeitando assinaturas inválidas.
- Notificações válidas sem pedido local são reconhecidas sem alterar valores, carteira ou comissões.
- O código foi integrado à `main`; homologação online permanece pendente de confirmação do proprietário.

## Publicação 0.10.0 — `main`

- Commit final publicado: `daca52a` (merge da versão `0.10.0` em `main`).
- Rollback preservado: `rollback-before-0.10.0` → `0b701cc818aca347273276b5863231fde2bd2007`.
- A aplicação online foi consultada por HTTPS e retornou HTTP 200 nos endpoints essenciais, informando versão `0.10.0`.
- Staging, noindex e headers de segurança confirmados. Não executar novamente as Migrations 017–020.

## Atualização — Consolidação 0.10.0

- Branch: `feature/0-9-2-contratacao-pagamentos`.
- O proprietário confirmou a importação e verificação das Migrations 017, 018, 019 e 020 no MariaDB da Hostinger. Não solicitar nova importação nem executar SQL remoto.
- Versão `0.10.0` está sincronizada no `package.json`, lockfile e manifest PWA.
- Status operacional continua restrito ao administrador; o financeiro é independente; comissão de conclusão é idempotente; pedidos de teste concluídos pelo administrador geram créditos de comissão para homologação, sem transferência bancária real.
- Estornos e contestações agora atualizam o estado financeiro e tentam reverter a comissão uma única vez. Se o parceiro já tiver saldo indisponível por saque, é criado ajuste pendente para análise administrativa, sem saldo negativo.
- Pagamentos de produção são bloqueados pelo backend fora de ambiente `production` com aprovação explícita.
- A revisão final corrigiu a contratação idempotente após conversão do orçamento, o snapshot da versão publicada dos documentos legais, o contrato da carteira, a proteção de idempotência de pagamentos, o bloqueio de novas cobranças após pagamento confirmado, a exposição de QR Pix e a possibilidade de reprocessamento seguro de webhooks pendentes.
- A persistência física dos documentos entre reinicializações/deploys e a identificação legal completa do prestador ainda exigem confirmação/configuração real; não são declaradas concluídas.
- Roteiro: `docs/HOMOLOGACAO-FASE-0.10.md`.
- Commit final publicado na branch: `27dc81c` (`fix: consolidar contratos de pedidos e pagamentos`).
- Rollback criado para a versão atualmente implantada na `main`: `rollback-before-0.10.0` → `0b701cc818aca347273276b5863231fde2bd2007`.
- A `main` não foi alterada nesta revisão; a homologação online permanece pendente.

## Atualização — Fase 0.10.0 — operação, documentos e carteira em branch dedicada

- Branch de trabalho: `feature/0-9-2-contratacao-pagamentos`; nenhuma alteração foi integrada à `main`.
- Acompanhamento de pedidos agora consulta diretamente o pedido autorizado para administrador, cliente ou parceiro ativo, exibe eventos e documentos e permite envio privado de PDF/JPG/PNG até 10 MB.
- A carteira do parceiro possui saldo, extrato e solicitação de saque; a administração possui aprovação, recusa e marcação manual de pagamento. Nenhuma transferência bancária é automática.
- As Migrations 018, 019 e 020 permanecem preparadas localmente e não foram executadas remotamente; a execução SQL real em MariaDB ainda não foi validada neste ambiente.
- Validação local atual: lint, typecheck, build e 346 testes aprovados. O build mantém apenas o aviso de chunk JavaScript grande.
- Pendentes: importação manual/homologação das Migrations 018–020, rotina operacional de lembretes de documentos, telas administrativas completas de revisão documental e validação online na Hostinger.
- A manutenção de lembretes foi implementada com eventos idempotentes para janelas de 15, 7 e 1 dia antes do vencimento; ela é executada na inicialização somente quando a estrutura da Migration 019 existe e não envia e-mails.
- A revisão administrativa de documentos está disponível em `/admin/documentos-operacionais`, com filtros por pedido, aprovação, recusa e solicitação de substituição, sempre com CSRF e auditoria no backend.
- O upload valida o código contra o checklist persistido no pedido; documentos fora da solicitação são rejeitados pelo backend.

## Atualização — Fase 0.10.0 — base de proteção contratual

- Criadas as páginas públicas `/termos-de-uso` e `/politica-de-privacidade`, com texto em português e versão identificada.
- O fluxo de contratação passou a apresentar os documentos antes do aceite e o backend preserva versão e snapshots dos Termos e da Política no pedido quando a Migration 018 estiver instalada.
- Migration 018 foi preparada com precheck, SQL incremental e verify; não foi executada remotamente e aguarda importação manual/homologação.
- Gestão administrativa de versões legais, checklist documental, carteira de parceiro e transições operacionais permanecem pendentes desta frente incremental.
- Gestão de versões legais foi adicionada em `/admin/documentos-legais`, com rascunho, publicação explícita, arquivamento da versão anterior, CSRF e auditoria; requer a Migration 018 instalada.
- Migration 019 foi preparada para checklist/snapshots documentais, armazenamento privado, revisão administrativa, prazo inicial de 30 dias e estados operacionais; ainda não foi importada.
- Migration 020 foi preparada para carteira, ledger idempotente e solicitações de saque com aprovação/pagamento manual; nenhum saldo real foi criado.

## Atualização — Fase 7 — versão 0.9.2 em branch dedicada

- Branch: `feature/0-9-2-contratacao-pagamentos`.
- Implementados o núcleo de pedidos persistentes, contratação autenticada, configuração SMTP administrativa e pagamento em modo de teste com webhook idempotente e confirmação condicionada à consulta autenticada do provedor, sem execução de SQL remoto, chamadas reais ao Mercado Pago ou à Simples API.
- Migration 017 foi preparada com precheck, SQL incremental, verify e artefatos gerados para Hostinger; aguarda importação manual e confirmação do proprietário.
- Não houve integração na `main`, deploy ou criação de cobrança real.
- Pendentes: importação manual da Migration 017, teste SMTP real pelo painel, confirmação financeira definitiva via provedor, testes HTTP com MariaDB e homologação visual.
- Atualização posterior: recuperação por e-mail/CPF/CNPJ, suporte configurado, navegação do cliente, detalhe direto de orçamento, painel Mercado Pago e registro idempotente de eventos de webhook preparados.
- Validação local atualizada: 341 testes aprovados, incluindo rotas HTTP de vinculação de orçamento, contratação idempotente, criação de pagamento sem provedor e webhook com assinatura/duplicidade/verificação de valor e referência.
- Roteiro de homologação manual consolidado em `docs/HOMOLOGACAO-FASE-7.md`; nenhum cenário exige chamada real à Simples API ou cobrança real do Mercado Pago.

## Atualização — Hotfix 0.9.1 — consulta pública de placas publicada para homologação

- Branch de trabalho: `fix/0-9-0-public-plate-limits`; versão local `0.9.1`.
- Corrigido o contrato `appDailyLimit` entre `readLookupSettings` e a rota pública, com validação de limites positivos e inteiros.
- Cache continua sendo consultado antes da disponibilidade e das cotas; o bucket global agora é `simples-vehicle:application`, compartilhado com consultas autenticadas.
- O limite individual por visitante/IP usa o limite persistido de usuário existente, sem migration adicional; o painel continua sendo a fonte de configuração.
- Mensagens de limite individual e falha global foram separadas, sem expor detalhes internos ou saldo do provedor.
- Títulos duplicados removidos das três telas públicas; a experiência visual ainda requer homologação humana na Hostinger.
- A publicação foi autorizada e já está na `main`: merge `d8e175f`, commit final `1f5e950`; rollback `rollback-before-0-9-1` aponta para `7350034`.
- Verificação online realizada em 30/11/2026: `/`, `/api/health`, `/api/runtime-config`, `/manifest.json` e `/robots.txt` responderam HTTP 200; a aplicação informou versão `0.9.1`, ambiente `staging`, `allowIndexing=false` e `Disallow: /`.
- Não houve consulta real à Simples API, limpeza de cache, reset de contadores, SQL remoto, migration ou alteração de credenciais.

## Atualização — Hotfix 0.9.1 publicado para homologação

- Branch `fix/0-9-0-public-plate-limits` publicada no GitHub e integrada na `main` pelo commit `d8e175f`.
- Rollback publicado: `rollback-before-0-9-1` aponta para `7350034`.
- O proprietário informou que `EVL5171` retornava `VEHICLE_LOOKUP_LIMIT_REACHED` antes do hotfix; o cache válido deve continuar sendo aproveitado sem consumir limites.
- Não foram executados novos lookups, SQL remoto, migrations, limpeza de cache, reset de contadores ou alterações de credenciais.
- A verificação anterior ficou pendente por DNS; a nova verificação externa confirmou os endpoints e os headers de homologação. A homologação funcional e visual pelo proprietário continua pendente.

## Atualização — Fase 0.9.0 — experiência comercial em desenvolvimento

## Atualização — Fase 0.9.0 publicada para homologação

- Branch `feature/0-9-0-ux-comercial` publicada no GitHub e integrada na `main` pelo commit `cc3fada`.
- Rollback publicado: `rollback-before-0-9-0` apontando para o commit anterior da `main`.
- Hostinger confirmou por HTTP `/api/health`, `/api/runtime-config` e `/manifest.json` em `0.9.0`, ambiente `staging`, `allowIndexing=false`, `X-Robots-Tag: noindex, nofollow` e headers de segurança preservados.
- Definições públicas de Motor, Suspensão e Outras Modificações responderam HTTP 200.
- A consulta pública retornou dados reais durante a verificação porque a flag estava habilitada no ambiente online; não serão feitas novas consultas pelo agente. A homologação do consumo e da configuração fica sob decisão do proprietário.

- Branch de trabalho: `feature/0-9-0-ux-comercial`; versão local `0.9.0`.
- Criada fonte única para textos comerciais e ajustado o resultado de orçamento para linguagem de contratação, com CTA após o valor total.
- Documentada a regra permanente de não expor termos técnicos de implementação na interface comercial.
- A consulta pública de placa agora possui caminho controlado no backend: serviço publicado, categorias permitidas, cache antes do limite, limite por IP/aplicação, credencial privada e auditoria sem usuário. Com a flag desligada, o formulário oferece preenchimento manual contextual.
- Nenhuma chamada real à Simples API foi realizada. Permanecem pendentes a validação visual na Hostinger e a habilitação administrativa da flag em ambiente controlado.

## Atualização — Fase 6.2 — versão 0.8.5 publicada

- Branch de implementação: `feature/0-8-5-orcamentos-persistentes`; merge final na `main`: `ef32eba`.
- Implementada a camada de persistência de orçamentos para os três serviços, com snapshots, numeração transacional, recuperação por token opaco, expiração, cancelamento administrativo, listagem por perfil e vinculação segura ao cliente.
- Migration 016 importada manualmente e verificada pelo proprietário no MariaDB 11.8.9 da Hostinger: registro único, três tabelas presentes, sete colunas obrigatórias, duas configurações, zero duplicidades e banco sem orçamentos persistentes.
- PDF comercial reutilizado com número, validade, link e QR Code. Contratação apenas encaminha para autenticação; pedidos e pagamentos continuam fora do escopo.
- Corrigido o gerador Hostinger para não duplicar qualificadores; a Migration 016 agora cria `budget_public_tokens` depois de `budgets`, permitindo coexistência segura de links.
- Corrigidos contrato do token no objeto `budget`, claim transacional com confirmação/expiração, permissões de conta/empresa, visibilidade de cobranças por perfil e listagens com pesquisa/filtros/paginação.
- Validação SQL estática e ajustes finais executados; a suíte local segue com 314 testes aprovados, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Deploy Hostinger e endpoints online não puderam ser confirmados neste ambiente: `docmotor.online` não resolveu DNS. A homologação visual e funcional permanece pendente do proprietário.
- Próxima missão: validar a versão 0.8.5 diretamente na Hostinger, sem iniciar pedidos ou pagamentos.

## Atualização — Hotfix 0.8.4 — branch pronta para publicação

- Branch: `fix/0-8-4-collation-publicacao`; versão: `0.8.4`; base: `646801c8e71afea1b3d6d1bfb72ad183b3401e09`.
- Rollback local preparado: `rollback-before-0-8-4` aponta para a main anterior. A branch ainda aguarda publicação e autorização posterior para integração na `main`.
- Corrigida a causa confirmada do `ER_CANT_AGGREGATE_2COLLATIONS` na alteração de status de versões, com SQL separado por transição e transação auditável.
- O pool `mysql2` foi alinhado ao contrato instalado, usando `uri` e opções no mesmo objeto e charset explícito compatível com o banco existente.
- A inicialização corrige somente o formato legado comercial conhecido, de modo idempotente, com lock e auditoria, e prepara `OTHER_MODIFICATIONS` apenas quando não há versão/configuração administrativa a preservar. Não reativa itens arquivados ou desabilitados.
- Validações locais concluídas: suíte completa aprovada, lint, typecheck, build, sintaxe Node.js e `git diff --check`. Não há cliente MariaDB disponível localmente; execução SQL real não foi comprovada.
- Não foram executados SQL remoto, migrations, chamadas à Simples API, alterações de preços/comissões ou persistência de orçamentos. Deploy e homologação online permanecem pendentes.

## Atualização — Hotfix 0.8.4 — manutenção automática concluída localmente

- A manutenção usa `pool.getConnection()` e mantém aquisição, uso e liberação do lock MariaDB na mesma sessão. A conexão é liberada em `finally`.
- A preparação e publicação inicial ocorrem na mesma transação: `ENGINE_REGISTRATION`, `LOWERED_SUSPENSION` e `OTHER_MODIFICATIONS` só são publicados quando a versão 1 continua DRAFT, ativa, disponível e com resumo inicial conhecido. Versões personalizadas, arquivadas ou serviços desativados são preservados.
- Falha parcial provoca rollback; a execução seguinte reconhece o estado persistido e pode concluir a preparação sem duplicar serviços, versões ou vínculos.
- `ITL_CSV_INSPECTION` e demais cobranças externas não geram pendências comerciais de valor, vigência, visibilidade ou status.
- Testes específicos da rotina cobrem lock na mesma conexão, concorrência, rollback/reexecução, publicação inicial dos três serviços e diagnóstico sem pendência externa. A suíte completa terminou com 307 testes aprovados, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Backup remoto e deploy Hostinger ainda não foram confirmados: o conector Hostinger não está disponível nesta sessão. A integração na `main` permanece bloqueada até confirmação do backup.

## Atualização — Hotfix 0.8.4 publicado e validado online

- Merge realizado na `main`: `626847eeccf36bf2a2f43c479c4e3f78b83c78ca`. A referência `rollback-before-0-8-4` permanece apontando para `646801c`.
- Deploy automático da Hostinger confirmado por HTTP após a propagação.
- `/api/health`: HTTP 200, `status=ok`, `environment=staging`, `version=0.8.4`.
- `/api/runtime-config`: HTTP 200, `appEnv=staging`, `version=0.8.4`, `allowIndexing=false`.
- `/manifest.json`: HTTP 200, versão `0.8.4`.
- Definições públicas confirmadas com HTTP 200: `/api/public/motor/definition` → `ENGINE_REGISTRATION`; `/api/public/suspension/definition` → `LOWERED_SUSPENSION`; `/api/public/modifications/definition` → `OTHER_MODIFICATIONS`.
- Headers confirmados: `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` e CSP de upgrade HTTPS.
- A manutenção automática foi autorizada e poderá executar na inicialização do processo. Não foram executados SQL remoto manual, migrations ou chamadas à Simples API. Homologação visual e orçamentos completos permanecem sob conferência do proprietário.

## Atualização — Hotfix 0.8.3 integrado na main

- Merge fast-forward concluído e `origin/main` confirmado no commit `b64d9ea681e7a26b91d337f75c9117d30344d804`.
- Rollback preservado: `rollback-before-0-8-3` → `14a7196`.
- O deploy automático da Hostinger não pôde ser confirmado: o conector Hostinger não está disponível nesta sessão e `docmotor.online` retornou falha de resolução DNS. Homologação online permanece pendente.
- Banco, preços, comissões, cobranças regularizadas, cache e credenciais não foram alterados. Não foram executados SQL remoto, migrations, regularização administrativa ou chamadas à Simples API.

## Atualização — Hotfix 0.8.3 — branch pronta para publicação

- Branch `fix/0-8-3-publicacao-servicos`, commit de implementação `27cf3385fafffe473f69e2b15b8aa74a6b64e3d5`, baseada na `main` em `14a7196`; rollback `rollback-before-0-8-3` aponta para esse commit-base.
- Corrigida a causa confirmada da resposta HTTP 503: a rota PATCH de publicação usava handler assíncrono sem o adaptador de captura de rejeições do Express 4.21.2.
- A operação de publicação passou a incluir arquivamento, atualização e auditoria na mesma transação; o backend retorna JSON pelo middleware de erros e registra request ID, etapa, versão, código e SQLSTATE.
- Suíte local: 42 arquivos e 302 testes aprovados, lint, typecheck, build, sintaxe Node.js e `git diff --check`. Testes visuais/online e deploy Hostinger ainda pendentes. Não houve SQL remoto, migration, regularização automática, alteração comercial ou chamada à Simples API.
- Próxima missão: publicar a branch para homologação e aguardar autorização explícita para merge na `main`.

## Atualização — Hotfix 0.8.2 — pronto para publicação da branch

- Branch integrada na `main` pelo commit `9aa53b7`; rollback `rollback-before-0-8-2` → `841a4a4`. A regularização administrativa não foi executada.
- Deploy Hostinger ainda reporta `0.8.1` na última consulta; atualização online pendente de propagação/redeploy.
- Implementada regularização administrativa das nove cobranças legadas, com prévia, confirmação explícita, transação, idempotência e auditoria.
- A operação preserva valores e vínculos, não publica serviços automaticamente e mantém ITL/CSV como despesa externa.
- O painel agora permite revisar a classificação atual/proposta, status, valor preservado e serviços afetados antes da confirmação.
- `database/install.sql` foi alinhado para instalações novas; nenhuma migration histórica ou operação remota foi executada.
- Validação direcionada: 47 testes aprovados, lint, typecheck, build, sintaxe Node.js, `git diff --check` e validador SQL estático da Migration 001.
- Versão `0.8.2`; merge na `main`, deploy e homologação ainda aguardam autorização.

## Atualização — Publicação definitiva 0.8.1

- Publicação concluída na `main` pelo commit `76f0954`; `main` e `origin/main` sincronizadas. Rollback: `rollback-before-0-8-1` → `af46919`.
- Deploy online confirmado em 29/11/2026: `/api/health`, `/api/runtime-config` e `/manifest.json` em `0.8.1`; catálogo público HTTP 200. Ambiente `staging`, indexação bloqueada e headers de segurança preservados.
- Corrigida a consistência entre catálogo público e endpoints operacionais dos serviços de Motor, Suspensão e Outras Modificações.
- Orçamentos públicos não são gerados quando faltam cobranças próprias válidas; cobranças externas continuam fora do total e não bloqueiam por ausência de preço.
- Alterações em vínculos de cobrança publicados foram bloqueadas no backend; a edição comercial deve ocorrer em versão DRAFT.
- `validateHybridPublication` agora compartilha os critérios efetivos de prontidão comercial do catálogo.
- Validações locais: 42 arquivos/300 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.

## Atualização — Hotfix final 0.8.1 — pronto na branch dedicada

- A branch `fix/0-8-1-orcamentos-publicos` recebeu a correção final do avaliador comercial compartilhado e da separação entre versão publicada e rascunho; nenhum merge na `main` foi realizado nesta missão.
- Cobranças externas/cliente-direto não entram no total, comissão, `missing_amount_items`, exigência de preço ou bloqueio do orçamento. O resultado preserva documentos/requisitos técnicos e mostra apenas o aviso comercial previsto quando uma inspeção aplicável estiver presente.
- A disponibilidade pública valida cobrança própria efetiva, status, visibilidade e validade. Um rascunho novo não substitui a versão publicada até publicação explícita e validada pelo backend.
- O painel comercial edita somente vínculos de rascunho, oferece criação de rascunho a partir da versão publicada, mantém descrição curta quando o campo é deixado vazio e interpreta valores brasileiros corretamente.
- Validação real local: 42 arquivos/300 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.
- Não foram executados SQL remoto, migrations, chamadas à Simples API, alterações em banco/cache/credenciais/preços/comissões ou deploy. A homologação visual e online permanece pendente.

## Atualização — Hotfix 0.8.1 — administração comercial e orçamentos públicos

- Implementado na branch `fix/0-8-1-orcamentos-publicos`, partindo de `origin/main` em `af46919`; commits `9472809`, `aa11d73`, `b547cd6`, `5b319fb` e `74278df` publicados no GitHub.
- Diagnóstico comercial corrigido para não bloquear a publicação por ITL/CSV e outras despesas `THIRD_PARTY`/`CLIENT_DIRECT`; o valor efetivo considera `amount_override_cents` antes do valor padrão.
- Disponibilidade para cliente e parceiro é tratada separadamente; pendências de catálogo informam o serviço de modificações sem bloquear os demais serviços.
- Catálogo público usa o título “O que você precisa regularizar?” e mantém o fluxo cliente-primeiro, sem CTA de suporte humano antes da análise.
- Versão local atualizada para `0.8.1` em `package.json`, lockfile e manifest PWA.
- Validações reais locais: lint, typecheck, 41 arquivos/295 testes, build, sintaxe Node.js e `git diff --check` aprovados.
- Não foram executados SQL remoto, migrations, alterações comerciais persistentes ou chamadas à Simples API.
- Publicação da branch, deploy Hostinger e homologação visual online ainda aguardam a autorização/validação do proprietário; não declarar a homologação concluída.
- O catálogo de modificações foi reorganizado para listar primeiro, pesquisar, filtrar por status, ordenar e abrir editor secundário, mantendo escopos, documentos e mensagens.
- O catálogo público e o endpoint de disponibilidade agora exigem as cobranças próprias mínimas e valores válidos; despesas externas continuam fora do orçamento.

## Atualização — Fase 6.1 / versão 0.8.0

- Frente comercial pública implementada na branch `feature/fase-6-1-frontend-comercial`.
- Complementação concluída: `/` usa `CommercialHomePage`, páginas individuais têm conteúdo específico e rodas/pneus encaminham para `OTHER_MODIFICATIONS` com modalidade `WHEELS_TIRES`.
- Rotas comerciais, catálogo baseado em `/api/services/catalog`, página de parceiros e orçamento público sem login obrigatório para iniciar foram adicionados.
- Formulários operacionais e gerador real de PDF permanecem compartilhados; nenhum orçamento, pedido ou pagamento é persistido nesta fase.
- Não foram executados SQL remoto, migrations ou chamadas reais à Simples API.
- Publicação na `main`, deploy Hostinger e homologação visual ainda pendentes de autorização/conferência do proprietário.

## Fase 5.3 — versão 0.7.6 publicada; homologação visual pendente

- Publicada na `main` pelo commit `4b33acc`; rollback `rollback-before-0-7-6` aponta para `4cd6ef4`. `main` e `origin/main` estão sincronizadas.
- Consolidada a camada visual compartilhada em `src/styles.css`, com tokens `--dm-*`, contraste, foco visível, estados semânticos e responsividade para shell, formulários e resultados.
- A alteração é exclusivamente visual/UX: regras técnicas, autenticação, permissões, preços, comissões, credenciais, cache e Simples API foram preservados.
- Deploy Hostinger confirmado por HTTP em 29/11/2026: `/api/health`, `/api/runtime-config` e `/manifest.json` retornam `0.7.6`; staging, `allowIndexing=false`, `X-Robots-Tag: noindex, nofollow` e `robots.txt` bloqueado.
- Revisão visual automatizada não foi executada por limitação do ambiente; homologação manual pelo proprietário permanece pendente.

## Hotfix 0.7.5 — publicado; homologação visual pendente

- Implementação publicada na `main` pelo commit `669fe37`; documentação final no commit `36a342a`. Rollback `rollback-before-0-7-5` aponta para `8c32d46`. `main` e `origin/main` estão sincronizadas.
- Corrigido o contrato do endpoint de consulta veicular para que cache e consulta externa preencham o formulário pela mesma estrutura, incluindo registros antigos sem dados de identificação complementar.
- A interface operacional não informa mais se os dados vieram do cache; procedência, data e auditoria permanecem disponíveis somente nos diagnósticos administrativos autorizados.
- Cartão veicular reformulado com estado verde/azul, layout responsivo, campos ausentes omitidos e combustíveis traduzidos.
- Deploy Hostinger confirmado por HTTP em 29/11/2026: `/api/health`, `/api/runtime-config` e `/manifest.json` retornam `0.7.5`; staging, `allowIndexing=false`, `X-Robots-Tag: noindex, nofollow` e `robots.txt` bloqueado.
- Nenhuma migration, alteração remota de banco ou chamada real à Simples API foi executada. A homologação visual pelo proprietário permanece pendente.

## Fase 5.2 — versão 0.7.4 publicada; homologação pendente

- Publicada na `main` pelo merge `a6b4091`, implementação `b3171f1`, rollback `rollback-before-0-7-4` apontando para `dbdfed2`.
- Normalizador preparado para identificação visual complementar, transmissão FIPE `exact`, cilindrada nominal estimada e potência FIPE numérica simples.
- Deploy online confirmado em 29/11/2026: `/api/health`, `/api/runtime-config` e `/manifest.json` retornam `0.7.4`; ambiente staging, `ALLOW_INDEXING=false`, `noindex, nofollow` e `robots.txt` bloqueado. Homologação visual permanece pendente. Nenhuma chamada real à Simples API foi realizada.

## Fase 5.1 — versão 0.7.3 publicada no GitHub; deploy online pendente

- Contrato oficial OpenAPI 3.1 recebido e salvo em `docs/simples-api-openapi.json`.
- Implementada a base de simulações públicas sem login, limitada a serviços ativos, disponíveis ao cliente e com versão publicada. Nenhum orçamento ou pedido é persistido nesta fase.
- Normalizador atualizado para potência FIPE `exact` compatível, múltiplas potências sem seleção automática, correspondência `probable` sem preenchimento automático e fallback de cilindrada FIPE como referência.
- Códigos oficiais de erro do provedor e saldo estruturado foram incorporados sem exposição de credenciais.
- Publicada na `main` pelo merge `3d36090`, com implementação `033d7ac`; rollback `rollback-before-0-7-3` aponta para `6a6d219`. Nenhuma chamada real à Simples API foi feita.
- Verificação HTTP de 29/11/2026: o GitHub está sincronizado, mas a Hostinger ainda respondeu `0.7.2` em `/api/health`, `/api/runtime-config` e `/manifest.json`. O deploy automático da `0.7.3` ainda não foi confirmado; testes visuais e homologação administrativa permanecem pendentes.
- A implementação pública foi alinhada aos componentes próprios `MotorForm`, `SuspensionForm` e `ModificationsForm`, com rotas públicas separadas e limite persistido por IP/aplicação; a atualização ainda aguarda novo deploy para validação online.
- Correção incremental publicada no commit `f42f588`. Após a atualização, as rotas `/api/public/suspension/definition` e `/api/public/modifications/definition` responderam JSON `404 SERVICE_NOT_AVAILABLE`, comportamento esperado enquanto os serviços não estiverem ativos, disponíveis ao cliente e publicados.
- O painel administrativo passou a exibir o diagnóstico visual do cache no commit `f334d41`; a versão online permanece `0.7.3`.

## Hotfix 0.7.2 — validação de placas — publicado para homologação

- Corrigido o endpoint `/api/admin/motor/lookup` para usar o normalizador que retorna `valid`, preservando os formatos antigo e Mercosul.
- Adicionados testes integrados do router para placas válidas, inválidas, motocicletas, cache, fornecedor simulado e credencial cadastrada.
- Versão `0.7.2` publicada na `main` pelo merge `c56014e`, implementação `362a956`. Rollback: `rollback-before-0-7-2`, apontando para `5031aa3`.
- Não houve migration, SQL remoto, chamada real à Simples API ou alteração comercial. A nova homologação online permanece pendente do proprietário.

## Hotfix 0.7.1 — gerenciamento seguro de chaves API — publicado

- Implementado o resolvedor backend compartilhado de credenciais da Simples API, com prioridade banco → ambiente, AES-256-GCM e ausência de exposição do segredo.
- O painel `/admin/chaves-api` agora permite cadastrar, substituir, remover e consultar saldo; a flag de ativação continua independente da existência da chave.
- A Migration 015 (`integration_credentials`) foi importada e verificada com sucesso pelo proprietário no banco `u891593158_doc`, MariaDB 11.8.9: `schema_migrations_table_present=1`, `migration_015_count=1`, `duplicate_integration_codes=0`, tabela presente e inicialmente vazia. A variável `API_CREDENTIALS_ENCRYPTION_KEY` foi configurada na Hostinger.
- Versão `0.7.1` publicada na `main` pelo merge `5f0943e`; implementação `2f6ae5a`; rollback `rollback-before-0-7-1` apontando para `2963635`. A Migration 014 não foi alterada nem reexecutada.
- A integração continua desabilitada; homologação administrativa do cadastro, remoção e consulta de saldo permanece pendente do proprietário.

## Fase 4.2 — versão 0.7.0 — publicada para homologação

- Normalização ajustada: cilindrada/combustível vêm de `vehicle_info`; potência prioriza `vehicle_info.power_cv` e usa `fipe.specs.power_cv` apenas para `exact` inequívoco e compatível com o combustível. FIPE não é armazenada; potência de ficha é marcada como referência editável.
- Placa digitada permanece no formulário e no cálculo comercial. A equivalência antiga/Mercosul é usada somente na chave canônica do cache; emplacamento considera apenas a placa principal.
- A consulta exige categoria e é aceita somente para automóveis, caminhões e ônibus. Motocicletas não consultam provedor nem cache; o fluxo de compatibilidade permanece inalterado.
- Implementado cache MySQL com estados `FOUND`, `NOT_FOUND`, `FAILED` e `IN_FLIGHT`, deduplicação persistida, TTL configurável, limites diários e auditoria.
- Integrado o botão explícito de consulta ao `MotorForm` para veículo principal e doador; o preenchimento manual permanece disponível. Suspensão e Outras Modificações não usam a integração.
- Corrigido o claim inicial do cache para que a primeira consulta seja proprietária da linha e aquisições abandonadas recebam novo identificador, impedindo respostas antigas de sobrescreverem aquisições posteriores. Não houve alteração de schema ou nova migration.
- A Migration 014 já foi aplicada pelo proprietário; a flag continua desabilitada e não deve ser reimportada.
- Branch: `feature/fase-4-1-simples-api-cache`, implementação final `9c8262c`; merge publicado na `main` como `c129b75`.
- Rollback: `rollback-before-0-7-0`, apontando para `6fbfc5cc90cf499869be9f9568ecdb517fa6d409`.
- Validações: lint, typecheck, build, sintaxe Node.js, `git diff --check` e 37 arquivos/262 testes aprovados. A consulta HTTP online não pôde ser confirmada neste ambiente porque `docmotor.online` não resolveu DNS.
- A integração permanece desabilitada, sem chamadas reais à Simples API. Homologação visual e confirmação do deploy na Hostinger continuam pendentes do proprietário.

## Fase 3.21 — versão 0.6.0 — configuração administrativa

- Implementada a área `Serviços e preços` para diagnosticar `ENGINE_REGISTRATION`, `LOWERED_SUSPENSION` e `OTHER_MODIFICATIONS` sem expor JSON ao administrador.
- `OTHER_MODIFICATIONS` pode ser preparado somente após prévia e confirmação explícita; a preparação reaproveita cobranças existentes, cria apenas DRAFT e não substitui valores, comissões ou configurações.
- A publicação de versões híbridas valida requisitos comerciais no backend; `MOTOR_V1`, `SUSPENSION_V1`, `MODIFICATIONS_V1` e o editor legado permanecem regressáveis.
- Nenhuma migration foi necessária; não houve SQL remoto nem chamada à Simples API. Homologação visual e confirmação do deploy na Hostinger permanecem pendentes.
- Branch: `feature/fase-3-21-configuracao-administrativa`; implementação `e239e2a`; merge publicado na `main` como `1c86f6f`.
- Rollback: `rollback-before-0-6-0`, apontando para `b78d04e26ef9619ce32f030a4265b897fc82f84e`.

## Fase 3.20 C.5 — versão 0.5.11 publicada para homologação

- Separados no backend os contextos `SUSPENSION_V1` e `MODIFICATIONS_V1`; `WHEELS_TIRES` é válido no serviço independente e continua reservado à seção própria da suspensão.
- Parceiros só acessam `OTHER_MODIFICATIONS` quando o serviço está ativo, disponível ao parceiro e possui versão publicada; a consulta não usa versões DRAFT nem configuração da suspensão como fallback.
- A definição da suspensão filtra o catálogo apresentado conforme o contexto, sem excluir registros do banco; tipos “Outra” exigem descrição.
- Não houve migration, SQL remoto, alteração de preços/comissões ou chamada à Simples API. A homologação visual e a habilitação comercial persistida continuam pendentes.
- Branch de implementação: `feature/fase-3-20-c5-integracao-comercial`; commit `5a1dd1e`.
- Merge publicado na `main`: `d921a89`; rollback: `rollback-before-0-5-11-20261128` apontando para `53baaad`.
- Validações: lint, typecheck, 35 arquivos/231 testes, build, sintaxe Node.js e `git diff --check` aprovados. Verificação HTTP online pendente porque `docmotor.online` não resolveu DNS no ambiente local.

## Fase 3.20 C.4 — versão 0.5.10 em validação

- Implementados componentes compartilhados para PCD, autoescola, lotação, carroceria, chassi, eixos, motorcasa, dispositivo de carga e outras espécies.
- A decisão de análise manual utiliza a categoria validada de `vehicle_target.category`; não usa categoria arbitrária dentro do item.
- O diagnóstico estático não encontrou registro persistido `OTHER_MODIFICATIONS` nem seed de cobrança específico no `database/install.sql`; o fluxo atual é `MODIFICATIONS_V1`, com cobrança somente quando retornada pela configuração comercial consultada em runtime.
- Não houve migration, SQL remoto, alteração de preços/comissões, reativação da Migration 013 ou chamada à Simples API.
- Implementação: `ec44812`; integração na `main`: `6677d74`.
- Rollback: `rollback-before-0-5-10-20261128`, apontando para `266a7d2f3636c86bc4b650c4363be09d02ac8d79`.
- Pendente: conferir no painel administrativo se existe serviço/versão comercial publicada, cobrança, comissão e disponibilidade para parceiro; homologação visual online permanece pendente.

## Fase 3.20 C.3 — versão 0.5.9 publicada para homologação

- Implementação local: componentes compartilhados para potência/cilindrada, coleção e competição nos fluxos de suspensão e Outras Modificações.
- Regras: valores são validados e normalizados no backend; percentual é recalculado no servidor; aumento acima de 10% em automóveis segue para análise manual; competição sempre exige ciência e análise especializada; coleção preserva incertezas para análise individual.
- Banco: nenhuma migration necessária; não houve SQL remoto.
- Preservados `MOTOR_V1`, `SUSPENSION_V1`, catálogo persistido, permissões e preços/comissões existentes.
- Commit da implementação: `ca4c0c2`; merge na `main`: `40903cb`.
- Rollback: tag `rollback-before-0-5-9-20261128`, apontando para `dbed12340af9ca0c335132742619bf2c8ce120ef`.
- Pendente: homologação visual online pelo proprietário e conferência da configuração comercial publicada para cada item do catálogo.

## Fase 3.20 C.2 — versão 0.5.8 publicada para homologação

- Branch: `feature/fase-3-20-c2-gnv-combustivel-blindagem`, derivada da `main` `e72787e`.
- Componentes compartilhados adicionados para GNV, alteração de combustível e blindagem; suspensão e Outras Modificações reutilizam o mesmo `ModificationList`.
- Backend reconstrói descrições, valida detalhes específicos, impede combinações contraditórias, bloqueia instalação de GNV em categorias não permitidas para orçamento automático e preserva `legal_status`/configuração comercial do catálogo.
- Não houve migration, SQL remoto, alteração de preços/comissões ou chamada à Simples API.
- Commit de implementação: `750798a`; integração na `main`: `4debc8e`.
- Suíte completa: 32 arquivos e 210 testes aprovados; lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.
- Rollback: tag `rollback-before-0-5-8-20261128`, apontando para `e72787e9797a45d89a33476d18ffce0c17a2b058`.
- Homologação online e visual permanecem pendentes de conferência do proprietário.

## Fase 3.20 C.1 — versão 0.5.7 publicada para homologação

- Branch: `feature/fase-3-20-c1-checklists-modificacoes`, derivada da `main` em `271dd1f`.
- Implementados `ColorChangeFields` e `WheelsTiresFields` dentro do `ModificationList`, para suspensão e Outras Modificações.
- Mudança de cor/envelopamento usa os códigos existentes, nova cor livre, abrangência de 50%, realização e análise manual quando desconhecida.
- Rodas e pneus usam `CONTACT_PRESENT`/`NO_CONTACT`, checklist condicional e tolerância orientativa de 3%; não há calculadora nem homologação automática de exceções.
- Validação backend reproduz os campos específicos; mudança até 50% não gera cobrança específica automaticamente e cor/envelopamento não duplica cobrança.
- A nomenclatura pública `Taxa de transferência` foi substituída por `Taxa de modificação`, sem alterar o código interno ou o valor configurado.
- O resultado inicial não lista CSV, ECV ou autorização prévia; informa apenas que valores de vistorias e inspeções não estão inclusos.
- Commit de implementação: `fcc6b20`; integração na `main`: `fd10815`.
- Suíte completa: 31 arquivos e 204 testes aprovados; lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.
- Rollback: tag `rollback-before-0-5-7-20261128`, apontando para `271dd1f1dcde742c9602974b5921f1653c8f3c42`.
- Publicação na Hostinger e homologação visual permanecem pendentes de conferência online do proprietário.
- Não houve migration, SQL remoto, alteração de preços/comissões ou chamada à Simples API.

## Fase 3.20 — publicada para homologação

- Branch: `feature/fase-3-20-outras-modificacoes`, integrada na `main` pelo merge `7665cab`; versão `0.5.6`.
- Causa da regressão do catálogo: o filtro React aplicava escopos de categoria/UF com valores vazios, removendo itens persistidos antes da seleção do veículo.
- Correção: filtro compartilhado tolera campos ainda não selecionados, mantém o catálogo persistido e informa quando não há opções para a combinação escolhida.
- Implementação: `ModificationList` compartilhado entre suspensão e o novo `ModificationsForm`; backend `MODIFICATIONS_V1` para administrador e parceiro.
- Itens com `legal_status` não confirmado, respostas `Não`/`Não sei informar` e Outros estados são encaminhados para análise manual.
- Matriz oficial preliminar criada em `docs/MATRIZ-EXIGENCIAS-MODIFICACOES-SP.md`; exigências não comprovadas permanecem `A_CONFIRMAR`.
- Nenhuma migration, SQL remoto, alteração de preços/comissões ou chamada à Simples API foi realizada.
- Testes direcionados: 7 aprovados nesta fase. Suíte completa, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados; homologação visual e avaliação da matriz ainda pendentes.
- Rollback: tag `rollback-before-0-5-6-20261128`, apontando para `eef6d6b6e96a5ea7a3439ac22e1b14115019452e`.

## Versão 0.5.6 — publicada na main

- A branch `fix/0-5-4-modificacoes-moto-textos` foi integrada na `main` com descrição e conformidade obrigatórias por modificação adicional.
- Cada item exige resposta individual (`Sim`, `Não` ou `Não sei informar`); respostas negativas ou desconhecidas resultam em análise manual no backend.
- Descrições e respostas permanecem no resultado, PDF e WhatsApp, sem alteração da lógica de preços ou comissões da versão 0.5.4.
- O aviso de motocicletas usa a redação aprovada, com exemplos de 125 cc e 160 cc.
- Nenhuma migration, SQL remoto ou chamada à Simples API foi realizada.
- Homologação visual na Hostinger: pendente de conferência do proprietário.

## Acabamento da versão 0.5.4 — integrado na publicação 0.5.5

- Branch: `fix/0-5-4-modificacoes-moto-textos`, derivada da `main` publicada em `0.5.4`.
- Modificações adicionais: cada item exige descrição e confirmação de conformidade (`Sim`, `Não` ou `Não sei informar`). `Não` e `Não sei informar` geram análise manual no backend; a cobrança por item permanece inalterada.
- A descrição continua sendo apresentada no resultado, PDF e WhatsApp. O card agora possui hierarquia visual, erro por item, foco/rolagem e botão secundário de adição/remoção.
- Aviso de motocicletas atualizado sem a expressão “automaticamente” e com os quatro exemplos aprovados, incluindo “não é possível cadastrar”.
- Validações direcionadas concluídas: 52 testes aprovados nos fluxos de serviço, motor e suspensão; a suíte completa da publicação 0.5.5 também foi executada.
- Não há migration adicional, alteração de banco, SQL remoto, alteração de preço/comissão ou chamada à Simples API.

## Hotfix 0.5.4 — publicado na main

- Branch: `fix/0-5-4-apresentacao-comercial`; implementação `05b509f` e integração na `main` pelo merge `264e7f7`.
- Apresentação comercial centralizada no backend: descrições administrativas dos itens de cobrança não são mais expostas; descrições complementares informadas pelo usuário permanecem disponíveis.
- `MODIFICATION_REQUEST` recebe nomenclatura contextual a partir dos dados normalizados do motor, sem alteração de preço, regra, comissão ou identificador interno.
- Resultado comercial, PDF e impressão usam a mesma lista pública de itens; WhatsApp continua baseado nos dados apresentados e não recebe descrições administrativas de cobrança.
- Aviso de motocicleta reformulado com exemplos de compatibilidade e incompatibilidade, mantendo a declaração manual não selecionada por padrão.
- Não há necessidade de migration adicional: a alteração é exclusivamente de apresentação e transformação de resposta. Nenhum SQL remoto, alteração de banco ou chamada à Simples API foi realizada.
- Validação concluída: 184 testes em 24 arquivos, lint, typecheck, build, sintaxe Node e `git diff --check` aprovados. A homologação visual online permanece sob responsabilidade do proprietário.
- Rollback: `rollback-before-0-5-4-20261128`, apontando para `96909fd3f51a41a1e4b3e4a56ef3585c1c7f6bd4`.

## Hotfix 0.5.3 — publicado na main

- Branch: `fix/0-5-2-motor-layout-normalizacao`; implementação `aa12ec4`, ajuste final `7fc332b` e integração na `main` pelo merge `25cb106`.
- Corrigida a duplicidade de “Ainda podemos ajudar você!” no modal de inviabilidade/análise manual, mantendo motivos identificados, solicitação pelo WhatsApp e retorno para revisão.
- A normalização de placa, combustível, cilindrada e potência ocorre no backend antes da avaliação técnica; valores derivados enviados pelo cliente são descartados e recalculados.
- Preços, regras e comissões permanecem no fluxo/configuração existente. Não há necessidade de migration adicional, SQL remoto ou chamada à Simples API.
- Validações locais concluídas: 182 testes em 24 arquivos, lint, typecheck, build, sintaxe Node e `git diff --check`. A homologação visual online permanece pendente do proprietário.
- A verificação HTTP de `docmotor.online`, `/api/health` e `/manifest.json` foi tentada, mas o ambiente do Codex não resolveu o domínio (`curl: (6) Could not resolve host`).
- Rollback: `rollback-before-0-5-3-20261128`, apontando para `a8c279852bfc15f7a0f8c2d487d5e4d45cba8600`.

## Hotfix 0.5.2 — regressões nos formulários híbridos — publicado na main

- Branch: `fix/0-5-2-regressoes-formularios`, derivada da `main` `6698565`; implementação `23d1384`; integração na `main` pelo merge `4f528ed`.
- Causas corrigidas: `MotorForm` tratava `NOT_EQUALS` como igualdade e o contrato `MOTOR_V1` não expunha as opções de nota fiscal; o modo por placa também não mostrava os dados técnicos do motor instalado.
- O formulário de motor foi reorganizado em seções explícitas, com mensagens amigáveis, foco no primeiro erro e limpeza de valores ocultos delegada ao backend.
- Suspensão recebeu Rosca, Kit Lift e Não sei informar, além de botão/layout padronizados para modificações adicionais.
- Não há necessidade de migration adicional: as alterações são de contrato/renderização e usam o schema existente. Nenhum SQL remoto foi executado e nenhuma chamada à Simples API foi realizada.
- Validação focada: 19 testes aprovados; suíte completa com 178 testes em 23 arquivos; typecheck, lint, build, sintaxe Node e `git diff --check` aprovados. A homologação visual online permanece pendente.
- Rollback: `rollback-before-0-5-2-20261128`, apontando para `6698565722d21afa8f7134a9623d6f59c57c3a28`.

Próximo passo: o proprietário deve atualizar/testar o deploy em `docmotor.online` com dados fictícios; não considerar a homologação visual concluída automaticamente.

## Fase 3.19 — arquitetura híbrida da suspensão — publicada na main — versão 0.5.1

- Branch de implementação: `feature/fase-3-19-arquitetura-hibrida-suspensao`; integração publicada na `main` pelo merge `432bcf2`.
- Implementado em código o fluxo `SUSPENSION_V1`, separado da dependência de `service_form_fields`, `technical_rules` e `service_field_options` para o formulário e a avaliação da suspensão.
- Operação administrativa, parceiro e simulador do construtor apontam para o mesmo componente React e os mesmos endpoints backend; o fluxo MOTOR_V1 e o legado declarativo permanecem disponíveis.
- O catálogo de modificações e os preços continuam vindo do MySQL; não foi criada migration adicional.
- Validações locais concluídas: lint, typecheck, build, sintaxe Node, `git diff --check` e 176 testes aprovados.
- Rollback: `rollback-before-0-5-1-20261127`, apontando para `8208c7e2943e1de59fbde23dab055a8bf3f8a256`.
- Homologação visual e funcional online permanece pendente da conferência manual do proprietário.

## Fase 3.16 — acabamento visual e documentação da suspensão — branch histórica — versão 0.4.12

- Branch: `feature/fase-3-16-acabamento-documentacao`, criada a partir da `main` publicada em 0.4.11.
- Implementados ajustes de navegação autenticada, gestão de parceiros com ativos como filtro inicial, seção independente de pendentes e renderer compartilhado com acessibilidade de erros.
- A Migration 013 foi criada historicamente na feature, mas está suspensa e não integra o fluxo ativo. Não foi importada nem registrada pelo agente.
- Os campos documentais serão implementados em React na migração futura da suspensão, sem depender de nova migration para perguntas visuais.
- Não houve SQL remoto, chamadas à Simples API ou integração na `main`. Homologação visual não foi declarada concluída.

Próximo passo: executar as validações locais, publicar somente a branch de feature e aguardar a importação/verificação da Migration 013 antes de qualquer integração na `main`.

## Fase 3.15 — estrutura operacional — publicada na main — versão 0.4.11

- Branch de implementação `feature/fase-3-15-estrutura-operacional` integrada na `main` pelo merge `4778456`.
- Menus administrativo e de parceiros reorganizados; o simulador genérico foi removido do menu e a rota legada retorna ao contexto de configuração.
- `DeclarativeSimulationPage` passou a receber o código persistido do serviço, preservando o renderer, avaliador, resultado e PDF compartilhados.
- Rotas operacionais preparadas para cadastro de motor, suspensão, outras modificações, emissor de CRLV e consultas. Serviços não configurados informam desenvolvimento sem dados fictícios.
- A API operacional de parceiros reutiliza o mesmo carregamento, renderer e avaliador, mas só permite versões publicadas, serviços ativos e disponibilidade explícita para parceiros.
- O PDF compartilhado passou a medir títulos longos pela largura real antes de desenhar o conteúdo.
- Não foi criada Migration 013: nenhuma alteração persistida foi comprovadamente necessária nesta etapa. Não houve SQL remoto nem chamada à Simples API.
- Validações executadas: typecheck, lint, build e 156 testes automatizados aprovados. A inspeção visual online permanece pendente do proprietário.

Próxima missão: conferir navegação, formulários, permissões de parceiro e PDFs diretamente na Hostinger. Não considerar a homologação visual concluída sem validação do proprietário.

## Fase 3.14 — correções de usabilidade da suspensão — branch de desenvolvimento — versão 0.4.10

- Causa confirmada: os simuladores integrado e declarativo mantinham renderizadores de formulário distintos; o integrado não renderizava `REPEATABLE_MODIFICATIONS`.
- Implementação em andamento nesta branch: `ServiceFieldRenderer` compartilhado, catálogo persistido para modificações adicionais, opções de UF restritas a `SP`/`OTHER_STATE`, rótulos semânticos para checklists e PBT condicionado à referência declarativa de regra.
- A Migration 010 já aplicada não foi alterada e não há necessidade confirmada de Migration 011: os ajustes atuais são de renderização, seleção defensiva e consumo das relações já persistidas.
- Nenhum SQL remoto foi executado, nenhuma chamada à Simples API foi realizada e a `main` não foi alterada.
- Homologação visual e funcional na Hostinger permanece pendente do proprietário.

## Fase 3.13 — implementação local em branch, Migration 010 pendente — 26/11/2026

- Auditoria de 27/11/2026: o erro `#1146 vehicle_modifications não existe` foi causado pela linha 8 do source precheck, gerada como linha 16 do SQL Hostinger, que consultava a tabela antes do `CREATE TABLE`. Precheck e verify foram reescritos com `information_schema` e SQL preparado condicional.
- Evidência visual posterior: o phpMyAdmin falhou no `PREPARE` com `#1109 schema_migrations desconhecida em information_schema`; as strings dinâmicas agora usam qualificação explícita do banco alvo, além do `USE` inicial.
- Nova evidência: o importador do phpMyAdmin também falhou ao renderizar o result set de `EXECUTE`, com `Undefined index: statement/parser`. Os artefatos foram ajustados para capturar resultados em variáveis e emitir somente `SELECT` normais.
- Precheck inicial corrigido foi executado com sucesso pelo proprietário em 27/11/2026 no banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`; após as tentativas interrompidas, o precheck de recuperação confirmou cinco tabelas novas presentes, `quantity_expression` presente, catálogo com 27 registros, uma versão do serviço, `migration_010_already_registered = 0` e 5 de 7 campos específicos presentes. A Migration 010 permanece parcialmente aplicada e não deve ser considerada concluída até o verify final.
- A importação manual da Migration 010 apresentou primeiro `#1052 Coluna 'id' em 'SELECT' é ambígua` na carga de `service_field_options`, corrigido para `SELECT sv.id`. Em nova tentativa, apresentou `#1054 Coluna 'r.name' desconhecida` na carga de `technical_rules`; a causa foi a ausência dos aliases `name` e `description` na primeira linha da tabela derivada `r`. A correção foi aplicada ao SQL canônico, aos arquivos Hostinger e ao `database/install.sql`. Como DDL/seeds anteriores podem ter sido confirmados antes das falhas, o estado parcial deve ser reavaliado pelo precheck antes de qualquer repetição.
- Precheck de recuperação executado pelo proprietário após as falhas: cinco tabelas novas presentes, `quantity_expression` presente, `migration_010_already_registered = 0`, catálogo inicial com `27` registros, uma versão do serviço de suspensão e `suspension_required_fields_present = 5` de 7. O estado confirma execução parcial; a repetição deve usar o SQL completo regenerado e ser seguida do verify.
- Nova tentativa apresentou `#4025 CONSTRAINT technical_rules.conditions failed`. A causa confirmada foi a regra `5A000000-0000-4000-8000-000000000006` (`Checklist compatível`), com fechamento incompleto no JSON de `conditions` após o grupo `any` aninhado. A regra 005 foi validada como JSON válido. O SQL canônico, o gerador Hostinger e o verify foram corrigidos; o estado remoto continua parcial e não foi alterado pelo agente.
- Estado remoto posterior informado pelo proprietário: Migration 010 registrada em 27/11/2026 às 12:52:06; verify executado com 53 consultas; 1 serviço de suspensão, 1 versão DRAFT, 17 campos, 6 cobranças, 7 regras, 27 modificações, 54 vínculos de categoria, 0 vínculos de UF e nenhuma configuração específica de documentos/mensagens por modificação. A migration não deve ser reexecutada.
- Auditoria funcional local: o carregamento do catálogo no simulador agora inclui vínculos de categoria e UF, e seleções fora do escopo configurado são rejeitadas pelo avaliador. A ausência de vínculos de UF não é tratada como homologação legal; permanece como ausência de restrição específica cadastrada.
- O gerador passou a preservar strings com aspas SQL escapadas; o validador agora verifica ordem de criação/uso, além de `INSERT`s, JSON e registro final em `schema_migrations`. Todos os artefatos 010 foram regenerados.
- Não há MariaDB local/descartável disponível; a execução real em banco sem Migration 010, após update e em cenário parcial permanece não validada. Nenhum SQL remoto foi executado e a importação manual aguarda confirmação do estado do banco pelo proprietário.

- Branch de trabalho: `feature/fase-3-13-suspensao-modificacoes`; versão local `0.4.9`. A `main` não foi alterada e não houve SQL remoto.
- Corrigida a causa do `SERVICE_NOT_FOUND` no construtor: serviço existente sem versão agora recebe uma única versão DRAFT inicializada dentro de transação, preservando o versionamento.
- Implementado o catálogo central declarativo de modificações, endpoints administrativos protegidos e menu `Catálogo de modificações`. Cadastro de motor continua bloqueado como modificação adicional.
- Preparada a Migration 010, os artefatos Hostinger e o serviço de regularização de suspensão com campos, cobranças, regras, checklist condicional e grupo repetível. Os valores comerciais ficam no banco, não no frontend.
- Validação estática da Migration 010 aprovada: 30 linhas `INSERT`, correspondência de colunas/valores e `JSON_OBJECT` verificados pelo validador do projeto. A configuração também inclui classificação positiva para suspensão compatível, análise de categorias fora do escopo e obrigatoriedade efetiva dos checklists visíveis. MariaDB descartável não está disponível; execução SQL real e importação manual ainda não foram realizadas.
- Verificações locais executadas: `npm run lint`, `npm run typecheck`, `npm run test` (146 testes), `npm run build`, `node --check server/services.js` e `git diff --check` aprovados. O build mantém apenas o aviso existente de bundle acima de 500 kB.
- Pendências: revisão funcional/visual, importação e verificação da Migration 010 pelo proprietário, testes online na Hostinger e publicação posterior na `main` somente com autorização explícita. Não iniciar a Fase 4.
- Complemento posterior: adicionado o `Simulador declarativo` administrativo, com seleção real do catálogo ativo, grupo repetível e submissão ao mesmo endpoint backend do construtor. A conferência visual e a execução contra o banco online continuam pendentes.
- O catálogo administrativo foi ampliado com edição das opções, requisitos de autorização/CSV/ECV, referência oficial, status jurídico, documentos, mensagens e orientações persistidas. Os endpoints de escopo por categoria/UF e de cobrança vinculada estão protegidos no backend; a tela visual ainda requer conferência humana.
- A tela administrativa completa do catálogo foi conectada ao painel: permite selecionar cobrança, categorias e UFs aplicáveis, além de manter documentos e mensagens no mesmo fluxo protegido. Essa alteração não altera o schema além da Migration 010 pendente.
- A auditoria da Migration 010 corrigiu a ordem de registro em `schema_migrations`: o registro agora ocorre após a regra de categoria sem configuração e exige as três regras técnicas finais na verificação. Os SQLs Hostinger foram regenerados.

## Fase 3.12 — publicada na main, homologação online pendente — 26/11/2026

- Branch de implementação: `feature/fase-3-12-ajustes-finais-simulador`; versão `0.4.8`; publicação na `main` no commit `3373ee5845ca0a25a6091c4f4fa715ec50281cb7`.
- A causa persistida identificada foi a visibilidade de potência, cilindrada e combustível do doador limitada ao modo MANUAL. A Migration 009 corrige isso para PLATE/MANUAL em automóveis, caminhões e ônibus, mantendo a placa doadora apenas em PLATE.
- A declaração de motocicleta recebeu texto configurável com alerta, exemplos e orientação de compatibilidade; a identificação do motor continua não aplicável a motocicletas conforme a Migration 008 já instalada.
- Não foram executados SQL remoto pelo agente, migrations anteriores não foram reimportadas e nenhuma chamada à Simples API foi realizada.
- Testes locais específicos: 4 regressões da Fase 3.12 aprovadas. Lint, typecheck, build, sintaxe Node e `git diff --check` aprovados; a suíte completa deve ser executada novamente após a correção final.
- Tag de rollback: `rollback-before-0-4-8-20261126`, apontando para `03d263d738df59e5e683464344b4d3de7caf4528`.
- Health check HTTP em `https://docmotor.online/` e `/api/health` foi tentado em 26/11/2026, mas o ambiente local não resolveu o domínio (`curl: (6) Could not resolve host`). Homologação funcional online e conferência humana continuam pendentes. Não iniciar a Fase 4.
- Revisão visual local dos três PDFs de exemplo: renderização aprovada sem sobreposição, com cabeçalho/rodapé presentes e uma página por arquivo. A validação visual online ainda depende do proprietário.

### Evidência de banco e publicação autorizada

- Migration 009 foi importada manualmente e verificada pelo proprietário no banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`.
- Precheck: `migration_009_already_registered = 0`, `required_fields_present = 5` e `migration_008_registered = 1`.
- Execução: cinco campos atualizados, uma linha inserida em `schema_migrations`, sem erro SQL.
- Verify: `migration_009_count = 1` e cinco campos retornados.
- Não executar novamente a Migration 009 ou migrations anteriores. A branch foi autorizada para integração na `main` na versão `0.4.8`; a homologação funcional online continua pendente dos testes reais do proprietário.

## Fase 3.11 — Migration 008 verificada e publicação autorizada — 26/11/2026

- Branch: `feature/fase-3-11-homologacao-simulador`; versão `0.4.7`; commit aprovado `5d7160569d3e38f556e992a83fb6d13275e294a8`; integração publicada no merge `365980a`.
- Causa raiz confirmada: `engine.identification_mode` estava com `is_required = 1` e sem condição de visibilidade persistida, enquanto o frontend o ocultava para `MOTORCYCLE`.
- Migration 008 foi importada manualmente e verificada pelo proprietário no banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`: precheck registrou `migration_007_registered = 1` e `migration_008_already_registered = 0`; três `UPDATE`s executados sem erro; uma linha inserida em `schema_migrations`; verify registrou `migration_008_count = 1` e `motorcycle_mode_not_required = 1`. Não executar novamente.
- A correção permanece no-code: a visibilidade e a obrigatoriedade são expressas por condições persistidas; o backend continua descartando valores ocultos antes de validar, calcular, cobrar, gerar PDF ou montar WhatsApp.
- O logo oficial agora é incorporado no bundle Vite e embutido no PDF sem depender de fetch durante a geração.
- Validações locais: 17 arquivos/135 testes, lint, typecheck, build, sintaxe Node, validadores estáticos das migrations 007/008 e `git diff --check` aprovados. A homologação visual em navegador real continua pendente.
- O PWA possui manifest versionado em `0.4.7`, mas não há service worker registrado no projeto; portanto não existe cache de service worker a invalidar nesta publicação.
- Rollback registrado na tag `rollback-before-0-4-7-20261126`, apontando para `1b420c4`.
- Próxima missão: confirmar o deploy na Hostinger e homologar visual/funcionalmente. Não iniciar a Fase 4.

## Fase 3.10 — publicada em homologação — 26/11/2026

- Integrada na `main` no commit `aa20697`, versão `0.4.6`; branch de implementação: `feature/fase-3-10-fluxo-resultado-pdf`.
- Frontend e backend respeitam visibilidade declarativa, limpam valores ocultos e tratam motocicletas, identificação manual e dados desconhecidos sem inferências.
- Modal acessível de análise manual, WhatsApp configurável sem chaves internas e PDF com incorporação do logo oficial foram implementados.
- Não foi identificada necessidade de Migration 008: a alteração é de avaliação, apresentação e geração de documento; Migration 007 instalada não foi modificada.
- Validações locais: lint, typecheck, 16 arquivos/133 testes, build de produção, sintaxe Node e `git diff --check` executados; MariaDB remoto, Hostinger e conferência visual humana online ainda pendentes.
- Rollback registrado na tag `rollback-before-0-4-6-20261126`, apontando para `3448cba`.
- Deploy Hostinger e homologação funcional online ainda aguardam execução real; não declarar concluída antes dos testes do proprietário. Próxima missão: homologar os 30 cenários da Fase 3.10. Não iniciar a Fase 4.

## Hotfix 0.4.5 — correção da validação declarativa — 26/11/2026

- Causa raiz confirmada pela Hostinger: `field.calculation.operands` estava indefinido para o campo `motorcycle.compatibility_declaration`, que é `CHECKBOX` e possui apenas `{ default: false }` no metadado legado da Migration 007.
- O trecho `fields.filter((field) => field.calculation).map((field) => field.calculation.operands.map(...))` assumia operandos em qualquer campo com `calculation` e provocava `TypeError` na etapa `editor.validation_completed`.
- Correção: somente campos `CALCULATED` entram no grafo; campos calculados sem operandos retornam erro declarativo específico; coleções obrigatórias ausentes também retornam erro, sem lançar `TypeError`.
- Teste de regressão do fluxo `loadEditor`/`validateConfiguration`, além de testes de configuração válida, rascunho incompleto e coleção ausente.
- Validações locais: 14 arquivos e 127 testes, lint, typecheck, build, sintaxe Node e `git diff --check` aprovados.
- Nenhum SQL remoto executado, nenhuma migration alterada/importada e nenhuma chamada à Simples API.
- Implementação publicada no commit `1add237`; integração na `main` concluída no merge `fa6cd1a`; rollback: `rollback-before-0-4-5-20261126`.

## Hotfix 0.4.4 — diagnóstico do erro interno no editor — 26/11/2026

- Branch de trabalho: `fix/fase-3-9-editor-internal-error`.
- Evidência real da Hostinger: as 11 consultas do editor concluíram; a exceção ocorreu no pós-processamento, após `editor.billing_items`.
- Implementado diagnóstico privado por etapa, request ID, `error.name`, mensagem original, código, stack e tipo do valor, sem credenciais, tokens, PII ou conteúdo integral de registros.
- O pós-processamento foi separado em etapas de seções, campos, opções, ações, regras, cobranças, documentos, mensagens, consultas externas, validação, construção e serialização da resposta.
- O parser JSON agora aceita o formato retornado pelo driver como string, objeto ou `NULL`; JSON inválido permanece erro explícito e diagnosticável.
- Testes locais: 14 arquivos e 124 testes aprovados; MariaDB remoto não foi acessado e a homologação online ainda não foi repetida.
- Não houve SQL remoto, nova migration, alteração de schema ou consumo da Simples API.

## Hotfix 0.4.3 — regressão HTTP 503 no editor — 26/11/2026

- Branch de trabalho: `fix/fase-3-9-editor-http-503`.
- Causa estrutural confirmada: o endpoint do editor executava uma função assíncrona diretamente no Express 4; rejeições SQL ficavam sem tratamento e podiam encerrar/reiniciar o processo, produzindo a página HTML `server busy` da Hostinger.
- Correção aplicada: wrapper assíncrono no endpoint, resposta JSON pelo middleware de erro e logs privados com request ID, operação, duração e código SQL.
- Mitigação de compatibilidade: regras e ações são carregadas por consultas separadas; removida a agregação `JSON_ARRAYAGG` combinada com `GROUP BY r.id`.
- Teste MariaDB real: não executado neste ambiente. Os testes do editor usam pool mockado e estão identificados como tal.
- Hotfix publicado na `main` no commit `27c8b190938aa7f7b687a2c53282e28178aef3e2`; rollback: `rollback-before-0.4.3-20261126` apontando para `45f72cc`.
- Homologação Hostinger: pendente de o proprietário abrir o construtor, simular e gerar o PDF online.

## Publicação da Fase 3.9 — 26/11/2026

- Ajustes locais preparados para contato configurável de análise manual, seleção visual restrita a São Paulo/Outros estados e PDF comercial A4 com logotipo oficial.
- `npm run lint`, `npm run typecheck`, `npm test` (120 testes) e `npm run build` executados com sucesso.
- A validação SQL continua estática: não há MariaDB descartável disponível e nenhum SQL foi executado remotamente.
- Foram gerados e visualmente inspecionados `docs/exemplos/pdf/exemplo-orcamento-automovel.pdf`, `exemplo-orcamento-motocicleta.pdf` e `exemplo-orcamento-parceiro.pdf`, todos A4 de uma página; prévias PNG estão em `docs/exemplos/pdf/preview/`.
- Migration 007 foi instalada e verificada pelo proprietário na Hostinger; não haverá nova importação nem SQL remoto.
- Layout dos PDFs demonstrativos foi aprovado visualmente pelo proprietário.
- Publicação na `main` concluída no commit `fa90ef0539bce813a613151d90ab6fd0684fe02b`; rollback registrado na tag `rollback-before-fase-3-9-20261126`.
- Homologação funcional online permanece pendente; o domínio não resolveu nesta sessão, portanto nenhum teste HTTP é considerado aprovado.

## Atualização da missão 3.9 — 26/11/2026

- Migration 007 foi corrigida localmente e os artefatos `database/updates/007_engine_rules_and_documents_{precheck,sql,verify}.sql` foram regenerados para o banco `u891593158_doc`.
- O gerador foi validado para inserir `USE \`u891593158_doc\`;`, qualificar tabelas da aplicação e não transformar `information_schema` em tabela do banco da aplicação.
- As regras ficam em `DRAFT`; ITL/CSV não entra em itens, totais, pendências ou comissão; a cobrança de modificação é única e categoria-aware.
- Nenhuma operação foi executada no MySQL remoto. A instalação foi realizada e confirmada pelo proprietário via phpMyAdmin.
- Limitação: a suíte local usa o avaliador e fixtures equivalentes; não há instância MariaDB local disponível nesta validação.

## Correção da Migration 007 — estado parcial Hostinger

- O proprietário confirmou que `application_settings` recebeu as três colunas de contato antes da falha, enquanto os dois novos campos ainda não existiam e `007_engine_rules_and_documents.sql` não foi registrada.
- Causa confirmada do erro `#1136`: a segunda linha do `INSERT INTO service_form_fields` tinha 13 valores para 14 colunas; foi adicionada a descrição ausente.
- A Migration 007 foi revisada para reexecução segura nesse estado parcial, sem remover colunas nem repetir registros.
- Validação estática: 20 linhas de `INSERT` conferidas; UUIDs, qualificação Hostinger e `information_schema` aprovados.
- MariaDB local descartável não está instalado/disponível; não foi possível executar os três cenários SQL reais. Os testes JavaScript não são apresentados como validação SQL.

## Recuperação após erro MariaDB #1582

- Causa corrigida: a condição da cobrança `MODIFICATION_REQUEST` deixou de depender de uma construção profundamente aninhada de `JSON_OBJECT`/`JSON_ARRAY` e passou a usar JSON serializado válido no `UPDATE`.
- O validador permanente agora verifica balanceamento, quantidade par de argumentos de `JSON_OBJECT` e correspondência de colunas/valores dos `INSERT`s.
- A validação atual confirma 20 linhas de `INSERT` e todas as chamadas `JSON_OBJECT` da Migration 007; ainda não é validação de execução MariaDB.

## Fase atual

Fase 3.9 — regras declarativas, simulador comercial e PDF profissional — versão `0.4.2`; Migration 007 instalada e verificada pelo proprietário; homologação funcional online pendente.

## Fase 3.5 — estado da publicação

- Migration 004 instalada e validada pelo proprietário no banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`.
- `commission_settings` e `partner_commission_overrides` existem; configuração inicial permanece `NONE`, sem valores comerciais ativos.
- Commit da `main` antes da integração, usado como rollback: `c98aa17f4bd1c82d13bd333876c30778d9a2c67e`.
- Branch integrada: `feature/fase-3-5-admin-comissoes`; versão no código: `0.3.3`.
- Propagação na Hostinger: pendente de confirmação HTTP; homologação autenticada da aprovação: pendente.
- Após a publicação da `main` em `44ca97339c1f4dd24caded242cb4631de92865e7`, a validação com `Invoke-WebRequest` foi tentada para todas as rotas previstas, mas o ambiente local continuou sem resolver `docmotor.online`; propagação permanece não confirmada.

## Implementado

- Resultado do simulador apresentado por componente reutilizável, com situação semântica, dados analisados, cobranças, subtotal conhecido, documentos e diagnóstico técnico recolhido.
- PDF A4 real em texto selecionável com `pdf-lib`, download, visualização, impressão e compartilhamento por Web Share/fallback responsável para WhatsApp.
- Regras declarativas agora respeitam `vehicle_category_code` carregado da categoria persistida; ações vazias de `LEFT JOIN` são ignoradas.
- Modo manual remove placa e padrão do motor do estado e o backend descarta valores incompatíveis.
- Teste de geração real de PDF com assinatura `%PDF-`.

- Normalização reutilizável de placas antigas/Mercosul, combustíveis (Álcool/Etanol equivalentes) e cilindradas em litros/cm³ no simulador.
- Frontend do construtor com seletor de combustível, máscara de placa e orientação de cilindrada; backend permanece como autoridade.
- Erros específicos para placa, combustível e cilindrada inválidos, sem chamada externa ou consumo de créditos.
- Fixture corrigido e teste do cenário informado pelo proprietário: Automóvel, 75 CV, 2000 cm³, combustível equivalente, placa antiga no destino e total conhecido de R$ 975,80.
- Causa raiz documentada em `docs/HOMOLOGACAO-FASE-3.7.md`: respostas sem normalização central e rota que ocultava erros de avaliação atrás de mensagem genérica.
- Corrigida a causa real do HTTP 422: campos derivados de padrão de placa agora são reconhecidos pelo validador sem virar entradas persistidas/editáveis; teste de integração reproduz a configuração equivalente às migrations 001–006.
- Cilindradas são convertidas visualmente para cm³ no blur; erros `INVALID_SERVICE_CONFIGURATION` exibem código e detalhes seguros também no resultado próximo ao simulador.
- Corrigido o mapa de aliases que rejeitava o próprio valor persistido `ALCOHOL`; quatro valores internos e suas representações equivalentes agora são aceitos nos dois veículos.
- Teste de integração do endpoint-equivalente cobre o cenário `AAA1234`/`EEE1234`, 75 CV, 1000 cm³, Álcool, total R$ 975,80 e `externalCalls=0`.

- Shell SaaS responsivo para painéis autenticados, com navegação por perfil, topbar, largura integral, títulos objetivos e alteração de senha em Minha conta.
- Correção do endpoint `/api/partner/dashboard` para retornar cidade, UF e CEP da empresa persistida.
- Comissão global com campos condicionais por modelo e entrada de valor fixo em reais, convertida para centavos no backend.
- Override individual agora suporta herança global, configuração customizada e desativação sem nova migration.
- Documento permanente do design system em `docs/DESIGN-SYSTEM.md`.
- Endpoint protegido `/api/admin/commissions/simulate` com o mesmo avaliador de comissão usado pela regra operacional, sem criar registros financeiros.
- O simulador aceita parceiro ativo opcional e resolve a configuração efetiva no servidor, sem confiar no modelo escolhido no frontend.
- Módulo protegido `/api/admin/settings` para dados comerciais persistidos, com fallback explícito `SETTINGS_MIGRATION_REQUIRED` antes da importação da Migration 005.
- Pacote manual da Migration 005: `database/updates/005_application_settings_precheck.sql`, `005_application_settings.sql` e `005_application_settings_verify.sql`; `database/install.sql` atualizado para bancos novos.
- Migration 005 confirmada pelo proprietário: banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`, duas tabelas-base presentes, tabela `application_settings` criada, migration registrada, registro inicial `Doc Motor`/`America/Sao_Paulo` e zero erros SQL.
- Roteiro local do simulador NO-CODE criado em `docs/HOMOLOGACAO-FASE-3.6.md`; 13 cenários executados com o mesmo avaliador declarativo e aprovados.
- Endpoint do simulador protegido por `simulationRequestSchema`, sem propriedades arbitrárias, com falha de avaliação classificada e confirmação de `externalCalls=0`.

- Landing page comercial responsiva com hero, serviços, parceria, público, processo, FAQ e contato.
- Logo oficial fornecida preservada; imagens automotivas locais geradas para o projeto.
- CTAs e formulário de parceria com mensagens específicas para WhatsApp.
- SEO técnico básico, URLs descritas no sitemap, robots e manifest PWA.
- Servidor Express preparado para servir o build no mesmo domínio.
- Documentação persistente inicial.
- Configuração centralizada de ambiente (`server/config.js`).
- Endpoint `/api/health` com resposta não sensível.
- Banner de homologação quando `APP_ENV=staging`.
- `X-Robots-Tag`, meta robots e robots.txt condicionais à indexação.
- Validação HTTP real do domínio `https://docmotor.online/` executada.
- Correção preparada para colisão de `robots.txt` estático e MIME do manifest.
- Headers básicos de segurança adicionados.
- Identidade visual oficial retangular e quadrada integrada.
- Componente reutilizável `BrandLogo` criado.
- Ícones técnicos PWA/favicons gerados a partir do ícone oficial.
- Versão da aplicação atualizada para `0.2.1`.
- Proprietário aprovou visualmente a página comercial publicada.
- API de autenticação com cadastro de cliente e parceiro, login, logout, alteração/reset de senha e sessão persistente.
- Perfis ADMINISTRATOR, PARTNER e CLIENT com autorização no servidor e painéis iniciais.
- Painel administrativo com indicadores reais, filtros e ações de aprovação, recusa e suspensão.
- Painel parceiro com dados da empresa e usuários vinculados; painel cliente com dados da própria conta.
- Matriz de autenticação e permissões em `docs/AUTENTICACAO-E-PERMISSOES.md`.
- Migration MySQL, rate limit persistido, auditoria e script seguro de provisionamento do administrador.

## Pendente

- Homologar visualmente a apresentação, impressão e PDF na Hostinger com dados fictícios.
- Validar compartilhamento de arquivo em Android/iOS e fallback no desktop.
- Integrar cabeçalho com código público do emissor, contato por perfil e numeração quando o módulo de orçamentos persistidos existir.

- Homologar visualmente e executar a versão `0.3.8` do simulador online com dados fictícios; essa etapa permanece sob responsabilidade do proprietário.

- Executar a conferência visual manual dos painéis em desktop e mobile na Hostinger.
- Homologar os cenários do simulador no-code com dados fictícios e registrar respostas reais.
- Homologar a comissão individual nos três estados: herdar, customizar e desativar.
- Validar manualmente no ambiente online o carregamento, edição, recarregamento e auditoria das configurações gerais.
- Executar no painel autenticado a criação do segundo serviço demonstrativo de suspensão rebaixada e registrar o resultado.

- Criar/usar uma conta fictícia de parceiro e validar cadastro, status pendente, aprovação, recusa, suspensão e reativação com o administrador.
- Validar cadastro de parceiro com CPF e CNPJ pela máscara dinâmica e confirmar a versão `0.3.2` online.
- Conferência visual manual do menu, cadastro e painéis em mobile e desktop.
- Configurar SMTP para validar recuperação de senha real.
- Conferência visual manual das novas telas.
- Domínio/canonical definitivo.
- Não iniciar a Fase 4 nem consumir créditos da Simples API.

## Problemas conhecidos/limitações

- A conferência autenticada do construtor no-code e a criação do segundo serviço demonstrativo continuam pendentes do proprietário; os testes locais do avaliador foram executados separadamente.
- Recuperação de senha exige SMTP configurado; sem SMTP, não é possível concluir o envio real.
- Links institucionais de política/termos são âncoras temporárias até conteúdo jurídico aprovado.
- O formulário comercial geral continua encaminhando atendimento para o WhatsApp; o cadastro de parceiro usa `/cadastro-parceiro` e persiste no MySQL.
- O navegador local não foi usado para homologação visual; essa conferência permanece manual.

## Testes realizados

- Fase 3.8 local: `npm test -- --run --pool=threads --minWorkers=1 --maxWorkers=1`: 13 arquivos e 120 testes aprovados, incluindo geração de PDF real.
- Fase 3.8 local: `npm run lint`, `npm run typecheck`, `node --check server/services.js`, `node --check server/service-config.js` e `git diff --check`: aprovados.
- Fase 3.8 local: `npm run build`: aprovado; bundle com aviso de tamanho acima de 500 kB, sem falha de compilação.
- Homologação visual e compartilhamento na Hostinger: pendentes de validação humana; não foram simulados.

- `npm run typecheck`: aprovado após os ajustes da Fase 3.6.
- `npm run lint`: aprovado após os ajustes da Fase 3.6.
- `npm test -- --run --pool=threads --minWorkers=1 --maxWorkers=1`: 72 testes aprovados.
- `git diff --check`: aprovado.
- `npm run generate:hostinger-sql`: aprovado; os SQLs 002–004 validados não são reescritos pelo gerador para evitar qualificação cumulativa.
- Navegador automatizado e conferência visual: não executados; permanecem pendentes de validação humana.
- Revalidação HTTP após os commits `78f9d76`, `54b726f` e `c7c446c`: não executada porque `docmotor.online` continuou sem resolução DNS neste ambiente (`curl: (6) Could not resolve host`).

- `vitest run`: 1 teste passou (link do WhatsApp usa o número comercial e codifica a mensagem).
- `eslint .`: passou.
- `tsc -b --pretty false`: passou.
- `vite build`: passou e gerou `dist`.
- Inicialização do Express em `NODE_ENV=production`, `APP_ENV=staging`, `ALLOW_INDEXING=false`, `APP_DEBUG=false`: passou, com log na porta de teste.
- Inspeção de assets: os arquivos da logo, hero, serviços e parceria existem em `public/assets` e foram incluídos em `dist/assets`.
- Navegador automatizado: não utilizado conforme orientação; conferência visual manual pendente.
- Homologação online inicial: HTTPS, HTML, health, runtime-config, fallback e assets aprovados.
- Homologação online inicial: robots.txt e MIME do manifest foram corrigidos e revalidados após o redeploy.
- Fase 1.4: validação visual aprovada pelo proprietário e validação técnica online concluída por HTTP.
- Revalidação online: versão `0.1.1`, health/runtime-config, robots, manifest, headers e todos os assets oficiais retornaram respostas esperadas.
- `npm run typecheck`: passou após a implementação da Fase 2.
- `npm test -- --run`: passou com os testes existentes e validações de CPF/CNPJ/contratos de autenticação.
- Fase 3.7: `npm test -- --run --pool=threads --minWorkers=1 --maxWorkers=1` aprovou 87 testes; lint, typecheck, build, sintaxe Node e diff-check também aprovados.
- Publicação da Fase 3.7.2: `main` em `5230e7c`, tag de rollback `rollback-before-fase-3-7-2-20261126`; homologação HTTP automatizada não foi concluída por falha de resolução DNS neste ambiente.
- `npm run build`: passou e gerou o build de produção.
- `npm run lint`: passou após a atualização final do backend; validação MySQL online ainda não executada.
- Navegador automatizado: não utilizado conforme orientação; telas da Fase 2 aguardam conferência visual manual.
- Reauditoria local: lint, typecheck, 5 testes, build e diff-check aprovados após as correções do painel.
- Auditoria das mutações do builder revisada: operações administrativas do catálogo agora registram eventos em `audit_logs`.
- Builder ampliado com configuração geral, disponibilidade e transição de status da versão, sempre validada pelo backend.
- Verificações desta preparação: lint, typecheck, build, sintaxe Node, revisão estática do SQL (9 tabelas, zero comandos destrutivos) e 12 testes com worker único aprovados. A execução padrão do Vitest sofreu OOM do ambiente; o resultado com worker único foi concluído.
- Homologação HTTP online em 25/11/2026: `/api/health`, `/api/runtime-config`, `/robots.txt`, `/manifest.webmanifest`, fallback `/login`/`/cadastro-parceiro`/`/admin` e headers responderam conforme esperado; versão online `0.2.0`, staging e noindex confirmados.
- Após o push da `main` em `4f22ceb`, a validação externa continuou retornando `/api/health` e `/api/runtime-config` na versão `0.2.1`; `/api/admin/*` ainda respondeu o fallback HTML, evidenciando que o novo deploy não havia propagado. Assets públicos e headers permaneceram acessíveis.
- Após a propagação, validação HTTP da `0.3.0`: `/api/health` e `/api/runtime-config` retornaram versão `0.3.0`, `/api/services/catalog` retornou os serviços persistidos no MySQL, `/api/admin/services` retornou `401 AUTHENTICATION_REQUIRED`, manifest/robots/headers/fallback React responderam corretamente e os dois assets referenciados pelo HTML retornaram `200`.
- Interface do builder revisada antes da homologação autenticada: opções, cálculo, visibilidade condicional, cobranças condicionais, mapeamentos e ações agora podem ser cadastrados pela tela.
- Após o commit `5a9ca29`, a Hostinger propagou o bundle `index-BAMHVL_a.js`; a versão online permanece `0.3.0` e `/api/admin/services` continua protegido com `401` sem sessão.
- Roteiro persistente de homologação autenticada criado em `docs/HOMOLOGACAO-FASE-3.2.md`, incluindo os 12 cenários do motor e o aceite do segundo serviço no-code.
- Revalidação local após o roteiro: 35 testes aprovados com worker único, `npm run lint`, `npm run typecheck` e `npm run build` aprovados; nenhum arquivo versionado foi alterado pelo build.
- Revalidação HTTP externa em 25/11/2026: `/api/health` retornou `200` com `version=0.3.0`, runtime confirmou `staging`/`allowIndexing=false`, catálogo público retornou dados persistidos, `/api/admin/services` respondeu `401`, e `robots.txt`/manifest responderam `200` com headers de segurança.
- Auditoria da Fase 3.3 confirmou os links provisórios no `src/App.tsx`, a infraestrutura de autenticação/admin existente e a ausência de endpoint de acompanhamento próprio para parceiros pendentes.
- Publicação Fase 3.3: commit `b99ed33` integrado na `main`; em 25/11/2026 `/api/health` retornou `0.3.1`, o HTML referenciou `index-Bpu536if.js`, e `/api/partner/status` e `/api/admin/partners` retornaram `401 AUTHENTICATION_REQUIRED` sem sessão.
- Correção final de detalhes completos publicada no commit `1d1bdeb`; após a propagação, o HTML referenciou `index-qbH4Hyei.js`, health/runtime permaneceram em `0.3.1` e as rotas privadas continuaram retornando `401` sem sessão.
- Fase 3.4: causa de `DOCUMENT_TYPE_MISMATCH` identificada no seletor `PJ` fixo do frontend; adicionados tipo automático, normalização, máscaras CPF/CNPJ, remoção de nome de acesso, máscaras de telefone/CEP e tradução centralizada de erros. Verificação local: 48 testes, lint, typecheck e build aprovados.
- Propagação Fase 3.4 validada em 25/11/2026: `/api/health` e `/api/runtime-config` retornaram `0.3.2`/staging, o HTML referenciou `index-C4zVfBod.js`, manifest respondeu `200`, e `/api/partner/status`/`/api/admin/partners` permaneceram protegidos com `401` sem sessão. Após o teste adicional de CPF, a suíte local totaliza 49 testes.
- Correção da máscara de telefone publicada no commit `f205692`; após nova propagação, o health permaneceu em `0.3.2` e o bundle entregue passou a ser `index-BBl7mpMI.js`.
- Homologação HTTP online: `/api/admin/summary` sem sessão retornou `401`; após correção do hash bcrypt dummy, tentativa de login fictícia retorna `503 DATABASE_NOT_READY`. O backend está acessível e diagnostica explicitamente que a conexão/schema MySQL ainda não está pronto.
- Diagnóstico temporário de conexão MySQL executado na Hostinger: `DATABASE_CONNECTED`, `connected=1`, banco `u891593158_doc` e `DATABASE_CONNECTED_EMPTY_SCHEMA` com `table_count=0`.
- Políticas de senha por perfil: cliente com mínimo de 6 caracteres, parceiro/colaborador com mínimo de 8 e administrador com mínimo de 12 e complexidade.
- Alteração e redefinição de senha validam o perfil real no backend; login de usuários existentes não é afetado.
- SQL administrativo temporário é gerado localmente por `scripts/generate-admin-sql.ps1`, fora do repositório.
- Schema Fase 3 preparado sem preços reais: catálogo de serviços, categorias, UFs, disponibilidade, relações, tabelas de preço, componentes e regras técnicas preliminares em `DRAFT`.
- Pacote manual Fase 3 criado em `database/updates/002_services_pricing_rules_precheck.sql`, `database/updates/002_services_pricing_rules.sql` e `database/updates/002_services_pricing_rules_verify.sql`.
- Construtor administrativo genérico implementado com versões, seções, campos, opções, catálogo de cobranças, regras, documentos e simulador.
- Avaliador declarativo backend implementado sem execução arbitrária de código; fontes externas permanecem simuladas e a Simples API não foi integrada.
- Confirmação do proprietário: Migration 002 instalada no banco `u891593158_doc`, com 23 tabelas, 27 UFs, 6 categorias, 6 serviços, 6 itens de cobrança, 13 campos, 8 regras DRAFT, 1 versão, 2 documentos e 4 ações; zero relacionamentos inválidos.
- Migration 003 confirmada pelo proprietário: 12 tabelas esperadas, 7 colunas compatíveis, 27 UFs, 2 consultas, 8 mapeamentos, cálculo persistido, CSV sem valor e 11 regras técnicas.
- SQLs manuais agora são gerados com seleção explícita e referências qualificadas pelo `scripts/generate-hostinger-sql.mjs`.
- Pré-merge da Fase 3.5: lint, typecheck, 55 testes, build, sintaxe Node.js, validação SQL e `git diff --check` aprovados.
- Instalação real da Migration 004 confirmada pelo proprietário: precheck sem registro prévio, duas tabelas criadas, registro `004_partner_commissions.sql`, configuração `NONE` e zero overrides inválidos.

## Próxima missão

### Atualização — Fase 3.14 / versão 0.4.10

- Implementação concluída na branch `feature/fase-3-14-usabilidade-suspensao` e publicada na `main` pelo merge `f649d70c86e52a0f4fd15bb6617b149a35cf38ed`.
- Os dois simuladores reutilizam `ServiceFieldRenderer` e `ServiceResultView`; erros estruturados preservam valores e destacam o primeiro campo inválido.
- UF é apresentada como `São Paulo` e `Outros estados`; a Migration 011 foi aplicada e verificada pelo proprietário, incluindo a regra persistida de análise manual para `OTHER_STATE` e os rótulos semânticos dos checklists.
- Modificações adicionais são carregadas do catálogo persistido, podem ser repetidas/removidas e aparecem individualmente no resultado, PDF e WhatsApp sem preço fixo no frontend.
- Validações locais executadas nesta missão: lint, typecheck, build, `git diff --check`, sintaxe Node, validador SQL e 156 testes automatizados aprovados.
- Migrations 011 e 012 foram aplicadas e verificadas pelo proprietário no banco `u891593158_doc`; não houve execução SQL pelo agente.
- Limitações: não há MariaDB descartável disponível; os endpoints online não puderam ser verificados neste ambiente porque `docmotor.online` não resolveu por DNS. Homologação visual/funcional humana permanece pendente.
- Correção posterior: precheck e verify 011 não utilizam mais `PREPARE`, `EXECUTE` ou `DEALLOCATE PREPARE`; as tabelas-base são verificadas antes das consultas estáticas de conteúdo.
- Auditoria para publicação: incompatibilidade semântica confirmada nas regras persistidas 002/006 da suspensão e corrigida pela Migration 012, aplicada/verificada pelo proprietário.

Próxima missão: homologar manualmente os dois simuladores, PDF, impressão e WhatsApp com dados fictícios diretamente na Hostinger. Não iniciar a Fase 4.

### Atualização — Fase 6.1 / versão 0.8.0 — complementação do front-end comercial

- A branch `feature/fase-6-1-frontend-comercial` recebeu a complementação do front-end cliente-primeiro: home pública, catálogo, páginas específicas, parceria e orçamento sem login obrigatório para iniciar.
- A página de rodas e pneus permanece vinculada a `OTHER_MODIFICATIONS` com pré-seleção de `WHEELS_TIRES`; não foi criado serviço, preço ou regra independente.
- O componente comercial legado foi removido do entrypoint público; formulários e resultados públicos usam linguagem de orçamento, sem persistência fictícia ou pedido simulado.
- Validação local final: 40 arquivos de teste e 290 testes aprovados; lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.
- O build apresentou apenas o aviso existente de chunk JavaScript acima de 500 kB. Não houve migration, SQL remoto, chamada real à Simples API ou alteração de banco/cache/credenciais.
- Homologação visual e HTTP na Hostinger permanecem pendentes: o navegador automatizado e a resolução DNS não estão disponíveis de forma confiável neste ambiente. A conferência deve ser feita manualmente pelo proprietário.

Próxima missão: homologar visualmente a home, catálogo, páginas de serviço, orçamento público, resultado, PDF e parceria na Hostinger. Aguardar autorização explícita antes de integrar na `main`.

### Atualização — correção final de apresentação comercial

- `ServiceResultView` passou a resolver o contexto explicitamente: `budget` é usado por visitantes, clientes, parceiros e administradores operacionais; `simulation` fica restrito ao construtor interno.
- Orçamentos sem persistência não exibem número/ID fictício, marcador de simulação ou ressalvas comerciais inadequadas. O PDF mantém documentos, condições específicas e despesas não incluídas.
- Foram adicionados testes para contexto explícito, marcador interno, padrão operacional e geração do PDF.
- Homologação online, verificação de endpoints e conferência visual continuam pendentes; nenhuma publicação na `main` ou deploy foi realizado nesta correção.
# Fase 3.18 — fundação híbrida e regularização de motor — publicada na main — versão 0.5.0

- Branch de implementação: `feature/fase-3-18-arquitetura-hibrida-motor`; integração na `main` pelo merge `b039b77f0ddef8f31ddb4ca44c16417d8877b504`.
- O fluxo `MOTOR_V1` foi implementado para administrador e parceiro com formulário React específico e regras técnicas versionadas em código.
- Preços e comissões continuam sendo obtidos do MySQL; permissões, disponibilidade e resultado continuam sob autoridade do backend.
- `ServiceResultView`, PDF, WhatsApp e o layout autenticado permanecem compartilhados.
- Fluxo declarativo preservado para suspensão e demais serviços, permitindo rollback explícito.
- Migration 013 removida do fluxo ativo de instalação e geração SQL. Não foi importada, não foi registrada e não houve Migration 014.
- Não houve SQL remoto, chamada à Simples API ou publicação na `main`.
- Lint, typecheck, build, sintaxe Node, `git diff --check` e 164 testes automatizados foram aprovados.
- Health check online não foi confirmado nesta sessão porque o DNS local não resolveu `docmotor.online`.
- Homologação visual e funcional na Hostinger permanece pendente do proprietário.

Próximo passo: homologação manual do fluxo de motor na Hostinger. Não iniciar a Fase 3.19 antes da confirmação do proprietário.
# Status da etapa 0.10.1-A — fundação premium

- Branch: `feature/0-10-1-premium-foundation`.
- Base: `64c53ff7e166bca97b95a49f9f3f1a5f2b8e0968`.
- Implementado localmente: derivação de pedidos a partir do orçamento; artefatos da Migration 021; tokens visuais premium; componentes reutilizáveis de tabela, menu e sucesso.
- Banco remoto: nenhuma operação executada. A Migration 021 aguarda revisão, backup e autorização independente.
- Evidência posterior do proprietário: a Migration 021 foi registrada no Hostinger, porém o marcador temporário excedeu `VARCHAR(32)` e gerou `#1265`. A recuperação 022 foi importada com sucesso: `migration_022_count = 1`, `orders_not_aligned = 0` e `duplicate_active_numbers = 0`. Os três pedidos existentes foram alinhados aos respectivos orçamentos.
- Homologação visual: pendente de conferência humana; a branch ainda não foi integrada ou publicada.
- Próxima missão: revisar a migration e conectar a moldura `AdminDataTable` às duas listagens administrativas sem alterar operações existentes.

## Atualização — Fase 0.10.4 — indicação e experiência do parceiro

- Branch dedicada: `feature/0-10-4-partner-affiliate-experience`.
- Commit remoto atual: `bfc272d84b6a28268fa36bc197b3492566831d97`; a `main` continua em `424dec3ea7556cb26f50bf04c6d4bf71aeb42807`.
- Snapshots de comissão, serviços contratados, navegação de parceiro, link de indicação e isolamento por empresa foram implementados.
- A Migration 023 inclui `partner_referrals`, `referral_attributions` e `referral_events`; os arquivos manuais foram regenerados, mas a importação no Hostinger ainda aguarda autorização.
- Lint, typecheck, 391 testes, build, sintaxe Node.js, validador SQL e `git diff --check` foram aprovados localmente.
- MariaDB descartável, homologação visual autenticada e validação online não foram executados nesta sessão. Não houve SQL remoto, cobrança, transferência ou chamada paga à Simples API.
- **0.10.14 — recuperação de senha:** a branch `fix/0-10-14-wheels-operational-homologation` recebeu a correção do identificador único de recuperação, busca de responsável `OWNER` por documento empresarial, diagnóstico por etapa sem PII e consumo transacional de token. Os testes locais direcionados passaram; logs/banco Hostinger, SMTP real e homologação visual continuam pendentes. Não houve migration, SQL remoto ou chamada paga.
## 0.11.8 — integridade de rascunhos comerciais

- Versão 0.11.8 integrada à `main` no commit `20d7e508f2e79bc24828b33675fdf9964f442588`; rollback `rollback-before-0.11.8` aponta para `ab24421011aa821d0622789fb22d73709d341885`.
- A causa confirmada do erro `COMMERCIAL_BILLING_LINK_NOT_FOUND` era a reutilização de um DRAFT vazio apenas porque seu `source_version_id` correspondia à versão publicada. A correção preserva esse rascunho e cria uma versão comercial independente, validando a integridade da clonagem antes da publicação.
- Na homologação online, a publicação de preços retornou HTTP 200; o adicional sem nota fiscal foi alterado de R$ 300,00 para R$ 590,00; o orçamento DM-2026-000028 foi criado com HTTP 201 e total confirmado de R$ 1.565,80, com as demais cobranças preservadas.
- A suíte local passou com 88 arquivos e 551 testes; a validação MariaDB descartável, a reprodução integrada dos sete vínculos e a homologação online permanecem pendentes. O DNS de `docmotor.online` não resolveu neste ambiente.

## 0.11.7 — usabilidade administrativa e preços comerciais

- Em revisão final na branch `feature/0-11-7-admin-commercial-usability`; ainda não integrada à `main`.
- A edição de preços utiliza a versão publicada como origem e cria automaticamente um rascunho compatível antes da publicação.
- A tela apresenta prévia sem persistência, serviços afetados e histórico das publicações auditadas; a operação de publicação continua transacional, idempotente e protegida por administrador/CSRF.
- A suíte local final passou com 88 arquivos e 550 testes, além de lint, typecheck, branding, build, sintaxe Node.js e `git diff --check` quando executados nesta revisão. Não houve MariaDB descartável, SQL remoto, alteração de preços reais ou homologação visual autenticada.
# 0.11.9 — gestão unificada de serviços

A branch `feature/0-11-9-service-management` contém a entrega do gerenciador unificado em `/admin/servicos-e-precos`. A lista usa o catálogo persistido, com pesquisa, filtro de status/categoria, criação com identificadores gerados pelo backend, duplicação, ativação/desativação e exclusão protegida por histórico operacional. O editor declarativo permanece compatível em `/admin/configuracao-servicos`, com gestão de formulário, cobranças em rascunho, regras, documentos, consultas externas, mensagens e simulador.

Ainda pendentes: homologação autenticada visual e execução real contra MariaDB da Hostinger; esta branch não foi integrada à `main` nem publicada. A suíte local final passou com 89 arquivos e 554 testes.

## 0.11.12 — diagnóstico real da extração documental

`main` e Hostinger foram confirmadas em `0.11.12` (`55001b118e4e5d0a8053eced76e2a9af478b2297`), em staging, com indexação desabilitada e `noindex`. A mensagem de sucesso da conferência foi corrigida para contar somente campos novos retornados pela extração, sem contabilizar valores previamente recuperados do pedido.

Na branch local `fix/0-11-12-ocr-diagnostics`, foi adicionado um diagnóstico administrativo local em `/admin/documentos-operacionais`. Ele reutiliza o extrator existente e separa PDF.js, Tesseract, interpretação e validação, incluindo prévia da imagem enviada ao OCR. Ainda é necessária a execução pelo proprietário com seus documentos reais para classificar tecnicamente o caso observado; nenhum documento real foi usado nos testes ou no repositório. Não houve SQL remoto, migration ou chamada paga.

## 0.11.13 — publicação do diagnóstico OCR

O diagnóstico foi ampliado para selecionar documentos já anexados ao pedido, sem exigir novo upload, mantendo o download autenticado apenas para processamento local no navegador. O painel agora exibe também erros sanitizados de inicialização/reconhecimento, tempo por página e a imagem efetivamente enviada ao Tesseract. Os botões e campos da geração documental receberam apenas a correção pontual de legibilidade e alinhamento.

A versão foi atualizada para `0.11.13` no pacote, lockfile e manifest. A homologação com documentos reais, navegador autenticado e confirmação visual continua pendente.
# 0.11.20 — perfis de reconhecimento documental

- Implementado o gerenciador administrativo de perfis, com estados DRAFT, PUBLISHED e ARCHIVED e regiões normalizadas persistidas na Migration 032.
- A aplicação operacional reutiliza as regiões calibradas no mesmo extrator local; compatibilidade automática depende de critérios persistidos e permanece conservadora quando não houver evidência suficiente.
- A Migration 032 foi importada manualmente pelo proprietário no phpMyAdmin e validada: `migration_032_count = 1`, tabela presente e `duplicate_profile_versions = 0` no banco `u891593158_doc`.
# 0.11.21 — persistência direta do calibrador

- O calibrador administrativo reutiliza os endpoints de perfis documentais, com recuperação após remontagem e versionamento seguro de perfis publicados.
- Homologação funcional com documentos reais continua sob responsabilidade do proprietário.
# 0.11.22 — integração dos perfis documentais

- O perfil `VEHICLE_REGISTRATION_CALIBRATED` publicado pelo proprietário e suas seis regiões foram preservados; a persistência MySQL e a publicação foram confirmadas pelo proprietário.
- O diagnóstico e a jornada utilizam o extrator compartilhado, aplicando automaticamente somente perfis publicados com critérios compatíveis. Perfil sem critérios permanece disponível para seleção administrativa explícita, mas não é aplicado indiscriminadamente.
- A complementação dos critérios deve ocorrer por nova versão do perfil, sem recalibração e sem nova migration.
# 0.11.23 — gerenciador de perfis documentais

- A página `/admin/perfis-documentais` agora permite criar perfis, calibrar documentos locais, editar critérios sem recalibrar, duplicar versões publicadas e publicar/desativar com os endpoints existentes.
- A homologação funcional com documentos reais continua sob responsabilidade do proprietário.
# 0.11.24 — carregamento documental no gerenciador

- O gerenciador mantém o arquivo local no navegador, renderiza PDFs pelo fluxo compartilhado e apresenta o resultado consolidado dos testes regionais.
- A homologação visual com navegador e documentos reais continua pendente do proprietário.
## 0.11.36 — jornada do cliente e apresentação documental

Implementação em branch dedicada. A validação visual autenticada e a confirmação online permanecem pendentes.
## 0.11.37 — central documental compacta

Implementação em branch dedicada. A validação visual responsiva e a homologação online permanecem pendentes.
# Status da versão 0.11.38

- Interface compacta do cliente refinada na branch `fix/0-11-38-client-navigation-polish`.
- Homologação visual em navegador real ainda pendente.
# 0.11.39 — experiência de regularizações do cliente

- Em desenvolvimento na branch `fix/0-11-39-client-navigation-polish`: listagem em cards, indicadores, ações de pendência e navegação persistente no acompanhamento.
- Publicação na `main` e homologação visual online ainda pendentes.
# 0.12.0 — representantes comerciais

- Implementação em andamento na branch `feature/0-12-0-commercial-representatives`.
- Migration 033 preparada, ainda não executada; homologação financeira e importação manual permanecem pendentes.
- O representante usa a carteira/ledger existentes; não há pagamentos ou saques reais.
# 0.14.17 — central premium de saques e correção CSRF

- Branch: `fix/0-14-17-withdrawal-admin-csrf`, baseada em `40fd822154d60893ed35aa456ac2f85814487afd`.
- O fluxo administrativo reutiliza o cliente HTTP canônico; `CSRF_INVALID` renova o token pela sessão e repete somente a requisição rejeitada pelo middleware.
- Parceiros e representantes usam o mesmo modal, com tipo de chave Pix obrigatório e validação frontend/backend.
- A central `/admin/saques` mantém ambiente e auditoria, com decisões manuais, filtros, abas, indicadores e paginação.
- A coluna legada `proof_storage_key` foi preservada e apenas é indicada quando já houver comprovante; não foi criada migration ou upload paralelo.
## 0.19.4 — Elegibilidade da transferência veicular

- Implementação local na branch `fix/0-19-4-transfer-eligibility`; Migration 045 preparada para importação manual.
- Recibo verde bloqueia contratação, recibo desconhecido encaminha ao suporte e ATPV-e digital segue para produção operacional administrativa.
- SQL remoto, deploy e homologação na Hostinger ainda não executados.

