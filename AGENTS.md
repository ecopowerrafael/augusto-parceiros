# Doc Motor — instruções para futuras sessões

## 0.11.12 — estabilidade do OCR local

- O Tesseract.js 7 deve usar exclusivamente os assets locais compatíveis publicados em `public/tesseract`, com `workerBlobURL: false` e URLs absolutas derivadas da origem atual. Não apontar para CDN nem hardcodar domínio.
- A leitura documental precisa ter timeout de inicialização, página e operação total, encerramento seguro do worker e propagação tratada de falhas. Cancelamento, desmontagem e falha não podem deixar a interface ocupada nem descartar dados parciais.
- A existência dos assets não comprova o OCR: validar HTTP/content-type/conteúdo e, quando possível, inicialização e reconhecimento real em navegador. Documentar limitações se Chromium ou documentos reais não estiverem disponíveis.

## 0.11.11 — extração documental e procuração

- A extração de CRLV/CNH é local e progressiva: usar PDF.js para texto digital e Tesseract local somente quando faltarem campos esperados; nunca enviar documentos privados a OCR externo.
- A revisão do cliente deve renderizar o conjunto esperado de campos mesmo quando a extração estiver vazia, permitir complementação manual e bloquear a confirmação enquanto os dados necessários estiverem ausentes ou inválidos. O backend continua sendo a autoridade para completude, titularidade, modelo publicado, auditoria e armazenamento privado.
- O contrato `confirmedFields` deve preservar os nomes documentais `marca_modelo`, `ano_fabricacao`, `ano_modelo`, `orgaoExpedidor` e `ufExpedicao` além dos campos históricos. Não solicitar profissão, nacionalidade, estado civil, e-mail, telefone ou complemento do outorgante para modelos simplificados.
- O formulário de revisão deve ser liberado pela existência dos documentos anexados, não pelo sucesso do OCR. Reutilizar a tarefa `POWER_OF_ATTORNEY_ASSISTANCE` para ajuda, preservar dados parciais e dados previamente confirmados, e validar formatos no frontend e no backend antes da geração.

## 0.11.8 — integridade de rascunhos comerciais

- `source_version_id` identifica a origem pretendida, mas não comprova a integridade do conteúdo de um rascunho. Publicações exclusivamente de preços devem preservar rascunhos administrativos e criar uma versão independente clonada da versão publicada, validando seus componentes antes de publicar.
- Falhas de integridade devem abortar a transação sem alterar preços; prévia e confirmação devem validar a mesma versão publicada e os mesmos vínculos de cobrança.

## 0.11.6 — procuração e organização operacional

- A procuração para regularização é uma exigência operacional idempotente dos pedidos pagos elegíveis de motor, suspensão e outras modificações; não altera snapshots contratuais nem libera conclusão antes da conferência da procuração assinada.
- A geração pelo cliente deve reutilizar PDF.js/Tesseract locais, exigir confirmação humana dos campos, consultar modelo e procurador configurados no backend e gravar em armazenamento privado com auditoria. Falhas devem oferecer tarefa operacional real de ajuda, nunca apenas um CTA decorativo.
- O detalhe administrativo de pedido usa `/admin/servicos-solicitados/:orderId`; a projeção de documentos deve compartilhar a equivalência ECV entre cliente e administrador, preservando histórico sem duplicar pendências efetivas.
- Não criar migration para essa etapa sem comprovar necessidade estrutural; não executar SQL remoto.

## 0.11.5 — identidade e configuração documental

- A identidade visual usa os tokens `--dm-*` e azul institucional `#1942E8`; vermelho fica restrito a erro, recusa, falha, invalidação e ações destrutivas.
- Dados do procurador pertencem à configuração administrativa protegida, exigem administrador ativo, CSRF, auditoria e validação; nunca devem aparecer em logs ou respostas públicas.
- Procurações reutilizam modelos publicados e snapshots persistidos no momento da geração. Alterar o procurador depois não altera documentos já gerados.
- A Migration 031 foi importada manualmente e validada pelo proprietário; não reexecutar, modificar ou executar SQL remoto.

## Premissa comercial permanente

Todo orçamento, resultado, PDF, impressão, recuperação, painel de cliente/parceiro e resumo contratual deve informar claramente que nenhuma vistoria está incluída no orçamento e que, quando necessária, deverá ser contratada e paga separadamente. Esse aviso não altera totais, preços, comissões, snapshots ou histórico.

## Etapa 0.10.1-A — jornada comercial

- A implementação está concluída na branch `feature/jornada-comercial`; a versão do pacote é `0.10.1`.
- A branch pode ser publicada para revisão, mas não deve ser integrada à `main` nem gerar deploy sem autorização explícita.
- A homologação visual e funcional online continua pendente; registrar limitações reais e não inventar evidências.
- Preservar Mercado Pago em `TEST`, `APP_ENV=staging`, `ALLOW_INDEXING=false`, noindex, credenciais, pedidos, pagamentos, preços, comissões e regras existentes.
- Não executar migrations, SQL remoto, cobranças reais ou chamadas reais à Simples API nesta etapa.

## Fase 7 — contratação e pagamentos (0.9.2)

Pedidos são criados exclusivamente pelo backend a partir de um orçamento persistido, em transação, com `UNIQUE(budget_id)`, snapshots de preço/regra/comissão e atribuição de parceiro preservada. O frontend não envia total ou preço como autoridade. As Migrations 017–020 já foram aplicadas e não devem ser reexecutadas.

Mercado Pago permanece em ambiente de teste até homologação explícita. Access Token e segredo de webhook usam `integration_credentials` criptografada; nunca aparecem em logs, respostas ou frontend. Webhooks devem validar assinatura, registrar evento de forma idempotente e consultar o estado real do provedor antes de confirmar pagamento. Não executar cobranças reais nem chamadas Simples API nos testes.

## Fase 6.1 — frente comercial pública (0.8.0)

As páginas comerciais usam `src/commercial/CommercialPages.tsx` e estilos com prefixo `commercial-`. A disponibilidade de serviços públicos deve vir de `/api/services/catalog`, nunca de preços ou regras hardcoded no frontend. Rotas de orçamento reutilizam `MotorForm`, `SuspensionForm`, `ModificationsForm`, `ServiceResultView` e o gerador de PDF existentes; não duplicar formulários ou criar persistência fictícia de orçamento, pedido ou pagamento.

Serviços não publicados ou não disponíveis ao cliente devem oferecer atendimento especializado, sem CTA quebrado, preço inventado ou promessa de contratação. Manter `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex`, segurança de headers, permissões, dados, cache e a integração Simples API desabilitada durante homologação. A publicação na `main` e o deploy exigem autorização explícita após a validação da branch da fase.

## Fase 4.1 — Simples API e cache veicular

`MOTOR_V1` pode consultar a Simples API somente pelo backend, com botão explícito e a chave exclusiva em `SIMPLES_API_KEY`. Suspensão e Outras Modificações não podem chamar o provedor. A flag persistida `simples_api_enabled` começa desabilitada; sem a Migration 014, o formulário permanece manual e a API informa configuração pendente.

O cache `vehicle_lookup_cache` guarda somente potência, cilindrada e combustível técnicos normalizados, nunca CPF, nome, telefone, endereço, preço, histórico, código, alternativas, bateria ou resposta bruta. Cilindrada/combustível vêm de `vehicle_info`; potência prioriza esse objeto e só pode usar `fipe.specs.power_cv` quando `fipe.level=exact` e a potência for inequívoca e compatível com o combustível. Correspondência provável ou ambígua permanece manual. A placa digitada do usuário nunca é substituída pela resposta do provedor; equivalência antiga/Mercosul serve apenas para a chave técnica do cache, não para a cobrança.

Toda consulta externa exige autenticação, conta ativa, autorização do serviço, CSRF, limites persistidos por usuário/parceiro/aplicação e auditoria. Cache válido não consome créditos; timeout/503 não vira cache negativo e não há retry automático. Testes usam mocks e nunca a chave ou endpoint real. Não publicar na `main`, ativar a integração ou executar SQL remoto sem autorização explícita e confirmação da Migration 014.

## Hotfix 0.7.1 — credenciais de integrações

O módulo `server/integrations/credentials.js` é a única resolução de credenciais para a Simples API: primeiro lê `integration_credentials` e, somente quando não houver linha, usa `SIMPLES_API_KEY`. Credencial cadastrada inválida ou corrompida não pode fazer fallback silencioso. O valor é criptografado com AES-256-GCM usando a chave mestra privada `API_CREDENTIALS_ENCRYPTION_KEY`; nenhuma dessas chaves pode aparecer em logs, respostas, frontend ou commits.

A Migration 015 (`015_integration_credentials.sql`) aguarda importação manual e verificação pelo proprietário. Não reexecutar a Migration 014, não executar SQL remoto e não integrar a branch na `main` antes da confirmação da Migration 015. A flag `simples_api_enabled` continua independente da existência da credencial.

## Fase 5.1 — contrato oficial e orçamentos públicos

O contrato OpenAPI oficial da Simples API está em `docs/simples-api-openapi.json` e é a fonte primária para nomes de campos, códigos de erro, autenticação, cobrança e saldo. Não inferir campos a partir de exemplos incompletos nem armazenar FIPE bruto, preços, histórico, alternativas, bateria ou dados pessoais.

As rotas públicas de simulação devem selecionar apenas serviços ativos, disponíveis ao cliente e com versão `PUBLISHED`. Elas podem calcular resultado orientativo sem login, mas não criam orçamento/pedido, não expõem comissão ou configuração interna e não aceitam `fixtureContext` controlado pelo cliente. Limites anônimos devem ser persistidos e a consulta externa continua restrita ao `MOTOR_V1`, com flag desabilitada durante a homologação.

Erros de autenticação da Simples API não invalidam a sessão Doc Motor. O painel administrativo deve apresentar saldo somente nos campos previstos pelo contrato e nunca exibir a chave ou a resposta bruta do provedor.

## Fase 3.21 — configuração administrativa híbrida

`/admin/servicos-e-precos` é a entrada principal para serviços, preços e diagnóstico comercial. O construtor no-code permanece somente para compatibilidade/rollback em `/admin/configuracao-servicos`. A preparação de `OTHER_MODIFICATIONS` deve sempre mostrar prévia, exigir confirmação explícita, reutilizar `billing_items` existentes e criar apenas DRAFT; nunca sobrescrever preços, publicar automaticamente ou usar fallback em código. A autoridade é o backend, com administrador, conta ativa, CSRF, transação, idempotência e auditoria.

Antes de alterar publicação comercial, verificar `server/commercial-config.js`, `server/services.js`, as tabelas `services`, `service_versions`, `billing_items`, `service_billing_items` e `commission_settings`. Não criar migration quando a tarefa for apenas de configuração/interface; não executar SQL remoto nem chamar a Simples API. Validar também que `MOTOR_V1`, `SUSPENSION_V1` e `MODIFICATIONS_V1` continuam regressáveis.

## Fase 3.20

O serviço `MODIFICATIONS_V1` usa `src/modifications/ModificationsForm.tsx`, `src/suspension/ModificationList.tsx` e `server/modifications-flow.js`. O catálogo persistido em `vehicle_modifications` continua sendo a fonte das opções; não criar listas comerciais fixas no frontend. Itens `A_CONFIRMAR`, respostas negativas/desconhecidas e Outros estados devem permanecer em análise manual. Não criar migration sem comprovar alteração de schema ou necessidade de dados persistentes.

O `MOTOR_V1`, o `SUSPENSION_V1` e o simulador declarativo legado devem continuar regressáveis. Toda validação nova deve cobrir administrador, parceiro e construtor quando o fluxo for consumido nesses pontos de entrada. Não utilizar chamadas à Simples API.

## Fase 3.19

O fluxo `SUSPENSION_V1` é a implementação híbrida da suspensão: formulário e regras técnicas ficam em `src/suspension/SuspensionForm.tsx` e `server/suspension-flow.js`; catálogo, preços, disponibilidade e comissão continuam persistidos e validados no backend. Não criar migration para perguntas ou condições da suspensão sem comprovar mudança de schema. O `MOTOR_V1` e o simulador declarativo legado devem permanecer regressáveis. Toda validação nova deve cobrir os três pontos de entrada (admin, parceiro e construtor) e nunca depender de chamadas à Simples API.

Endpoints operacionais não aceitam `fixtureContext` controlado pelo cliente. Modificações adicionais devem ser validadas contra o catálogo mesmo quando a consulta retornar vazio, com limite, códigos proibidos, duplicidades e descrições distintas de `OTHER_MODIFICATION` verificados no backend.

Antes de implementar qualquer funcionalidade, leia `docs/STATUS-DO-PROJETO.md`, `docs/ARQUITETURA.md`, `docs/REGRAS-DE-NEGOCIO.md`, `docs/DECISOES-TECNICAS.md` e o `README.md`. O `AGENTS.md` fornecido na missão original define os princípios obrigatórios de engenharia e segurança; ele deve ser preservado como referência de trabalho.

## Regras locais

- Na versão 0.11.9, `/admin/servicos-e-precos` é a entrada unificada do gerenciador persistido: reutilizar o editor declarativo existente, gerar códigos/slugs somente no backend e iniciar novos serviços como rascunho inativo e indisponível até configuração e publicação explícitas.

### 0.11.0 — central operacional e documental

- Solicitações documentais posteriores devem usar uma entidade persistida própria; não mutar `documents_snapshot` contratual para representar novas exigências.
- Arquivos enviados pela equipe e arquivos devolvidos pelo cliente/parceiro devem permanecer no armazenamento privado existente, vinculados ao pedido e protegidos por autorização, CSRF, auditoria e eventos.
- A ficha operacional do processo é separada do snapshot comercial e deve registrar origem/conferência sem tornar todos os campos obrigatórios antecipadamente.
- A Migration 028 consolida alterações estruturais da central documental; não criar migrations fragmentadas para cada campo e não executar SQL remoto sem autorização.

- Não criar migrations exclusivamente para modificar valores, regras de formulário ou homologações que possam ser administrados pelas estruturas persistidas existentes. Priorizar React para campos condicionais, backend para regras e o painel administrativo para configurações; usar migration somente quando houver mudança estrutural ou atualização de dados indispensável que não possa ser feita com segurança pelo mecanismo administrativo.
- Nas próximas etapas, modalidades com regras devidamente fundamentadas e implementadas devem ser disponibilizadas ativas e configuradas por padrão, preservando a possibilidade de desativação administrativa e todas as configurações personalizadas existentes.

### Premissa permanente de regularização

O Doc Motor presta serviços para regularizar veículos, inclusive quando a modificação já foi realizada. Não confundir os requisitos para contratar a assistência com a conclusão do procedimento perante o Detran: falta de autorização prévia, CSV ou ECV não deve, isoladamente, bloquear orçamento ou contratação de assistência. Esses itens permanecem requisitos documentais/operacionais quando aplicáveis e devem ser acompanhados no fluxo existente. A aplicação nunca promete aprovação oficial; incompatibilidade técnica, serviço indisponível, configuração comercial ausente e exigência efetivamente impeditiva continuam podendo bloquear ou encaminhar para análise individual.

- Hotfix 0.8.4: incompatibilidades conhecidas introduzidas pelos próprios seeds/código devem ser corrigidas automaticamente, de forma versionada, idempotente, transacional, auditada e protegida contra concorrência. Preservar preços, comissões, configurações personalizadas e serviços desativados por decisão administrativa. Não usar esse mecanismo como executor genérico de migrations estruturais.

- Trabalhe por fases; as migrations históricas aplicadas não devem ser reexecutadas. A Fase 3.6 usa o design system documentado em `docs/DESIGN-SYSTEM.md`. Novas fases exigem autorização explícita.
- O backend é a autoridade para autenticação, autorização, tenant, limites e regras de negócio.
- Não versionar `.env`, credenciais, tokens ou documentos pessoais.
- Ao mudar schema, atualizar `docs/BANCO-DE-DADOS.md` e planejar migration/rollback.
- Para cada migration futura, validar estaticamente a correspondência entre colunas e valores de todos os `INSERT`s e, quando possível, executar em MariaDB descartável; nunca declarar validação SQL com base apenas em testes JavaScript.
- Toda migration futura deve ter validação estática da correspondência entre colunas e valores em cada `INSERT`, além de validação SQL real quando houver MariaDB disponível; testes de aplicação não substituem execução SQL.
- A Migration 008 da Fase 3.11 está apenas preparada localmente; não executar SQL remoto, não reimportar a 007 e aguardar confirmação explícita do proprietário antes de qualquer importação manual.
- Nenhuma migration é considerada pronta sem `precheck`, SQL, `verify` e execução do gerador `npm run generate:hostinger-sql -- u891593158_doc database/updates`; preservar `information_schema` fora da qualificação do banco da aplicação.
- A instalação manual de uma migration deve seguir exclusivamente: precheck, migration principal e verify. O arquivo de rollback é apresentado separadamente, com aviso explícito de NÃO EXECUTAR durante a instalação normal; ele só pode ser usado em uma reversão autorizada. Diferenciar sempre execução pelo agente de execução manual pelo proprietário e, quando o proprietário fornecer resultados reais de importação e verify, registrar a migration como aplicada e validada sem solicitar nova execução.
- Antes de aprovar qualquer migration, executar `node scripts/validate-migration-inserts.mjs migrations/<arquivo>.sql` e registrar a validação de correspondência entre colunas e valores de todos os `INSERT`s.
- O mesmo validador deve ser ampliado ou executado junto das verificações de balanceamento e argumentos pares de `JSON_OBJECT`; todo literal SQL iniciado por `{` ou `[` deve ser parseado como JSON, e condições devem ser confrontadas com o schema/avaliador declarativo antes da entrega. Validação JavaScript isolada não comprova `JSON_VALID` no MariaDB.
- Para a Migration 007, executar também `node scripts/validate-migration-config.mjs migrations/007_engine_rules_and_documents.sql` para validar a condição persistida da cobrança com o avaliador real.
- Para a Fase 3.14, as Migrations 001–010 já são histórico do banco remoto. A Migration 011 (`011_suspension_form_usability.sql`) foi preparada localmente e aguarda autorização/importação manual; não executar SQL remoto nem reimportar 010.
- O validador de migrations também confirma que, quando presente, o registro em `schema_migrations` é o último comando executável; não registrar uma migration antes de seus seeds e verificações finais.
- Prechecks e verifies de migrations devem consultar primeiro `information_schema`; para tabelas/colunas opcionais, usar SQL preparado somente após confirmar a existência. Nunca colocar uma referência direta a uma estrutura criada pela própria migration antes do `CREATE` correspondente.
- Em SQL preparado gerado para a Hostinger, qualificar também as tabelas dentro das strings com o banco alvo explícito; `USE` não deve ser a única dependência do contexto da sessão do phpMyAdmin.
- A validação estática de ordem não substitui MariaDB: quando não houver servidor descartável disponível, declarar explicitamente que a sintaxe/execução SQL real não foi comprovada.
- O catálogo de modificações e a configuração de suspensão devem permanecer no-code: listas, preços, exigências e condições pertencem ao MySQL/configuração declarativa; não hardcodar opções comerciais no frontend ou no avaliador.
- Ao mudar autenticação ou autorização, atualizar `docs/AUTENTICACAO-E-PERMISSOES.md` e revisar a matriz de acesso.
- Ao concluir uma missão, atualize `CHANGELOG.md` e `docs/STATUS-DO-PROJETO.md`.
- Toda funcionalidade já implementada deve estar conectada aos respectivos botões, menus e fluxos de navegação; não manter CTAs provisórios apontando para recursos existentes apenas no backend.
- Todas as interfaces devem usar português brasileiro, traduzir códigos técnicos antes de exibi-los, usar mensagens contextualizadas, aplicar máscaras reutilizáveis em campos com formato conhecido, evitar dados redundantes e validar sempre no frontend e no backend.
- Execute `npm run lint`, `npm run typecheck`, `npm run build` e os testes relevantes antes de entregar.
- Quando limitações de recursos impedirem uma execução única da suíte, ela pode ser validada cumulativamente em lotes independentes, com um worker e sem paralelismo entre arquivos; registrar cada arquivo executado, não repetir lotes já aprovados sem alterações e distinguir falha de infraestrutura de falha funcional.
- Durante o desenvolvimento, priorizar testes direcionados às alterações. Executar suítes completas de forma eficiente e evitar repetições desnecessárias; falhas comprovadamente ambientais devem ser documentadas e não confundidas com defeitos funcionais.
- Não afirmar que algo foi testado sem executar a verificação.
- Painéis autenticados devem usar o shell SaaS compartilhado, navegação por perfil, textos em português e estados futuros explicitamente desabilitados; não criar telas paralelas com layout próprio sem justificativa.
- O ambiente de homologação oficial é a Hostinger; depois de publicar na `main`, registrar se o teste online foi realmente executado.
- Antes de publicar uma versão que corrige dados automaticamente na inicialização, confirmar backup remoto pelo procedimento disponível na Hostinger; sem essa evidência, não integrar na `main`.
- Locks de sessão MariaDB (`GET_LOCK`/`RELEASE_LOCK`) devem usar a mesma conexão exclusiva, liberada em `finally`; operações de manutenção devem ser transacionais, idempotentes e recuperáveis por reexecução.
- Fluxo permanente: implementar localmente → lint/typecheck/test/build → commit → publicar na `main` → validar na Hostinger por HTTP → corrigir e registrar evidências.
- A conferência visual fica sob responsabilidade humana quando o controle automatizado do navegador não estiver disponível; registrar como pendente, sem inventar resultado.
- Nunca adicionar senha de banco, chave de API ou dado de cliente ao código, logs, documentação ou commits.
- Para autenticação, use sessões opacas persistidas no MySQL, cookies HttpOnly/Secure/SameSite, CSRF e rate limit persistido; não use tokens de autenticação em localStorage.
- A recuperação de senha depende de SMTP configurado no ambiente; nunca retornar o token de recuperação na API.
- A instalação inicial do MySQL desta fase é manual pelo phpMyAdmin usando `database/install.sql`; não executar migrations, provisionamento ou operações remotas sem autorização explícita da missão.
- A Migration 013 (`suspension_documentation_fields`) foi suspensa e não pertence ao fluxo ativo de instalação ou geração SQL. Seus artefatos históricos não devem ser importados. Novas perguntas e alterações visuais de formulários devem ser implementadas em componentes React específicos; migrations só são necessárias quando houver alteração real de schema ou dados persistentes.
- Toda migration nova deve ser auditada pela ordem de criação e uso de tabelas/colunas, ter precheck somente de leitura seguro antes das estruturas existirem e verify diagnóstico para execução parcial. A validação estática não substitui MariaDB real quando este estiver disponível.
- Nos arquivos novos de precheck e verify destinados ao phpMyAdmin, usar SELECTs estáticos, tabelas qualificadas e contagens exatas; não usar PREPARE, EXECUTE, DEALLOCATE PREPARE ou procedures temporárias para emitir resultados tabulares. Se uma tabela-base obrigatória não existir, informar a dependência e interromper antes da consulta de conteúdo.
- Os simuladores devem reutilizar os componentes compartilhados de campos, condições, opções, grupos repetíveis e resultados; não criar renderizadores divergentes para a mesma configuração declarativa.
- Na arquitetura híbrida, o serviço de motor utiliza `MotorForm` e o endpoint `MOTOR_V1`; suspensão e demais serviços ainda reutilizam `DeclarativeSimulationPage` até suas próprias migrações. `ServiceResultView` e o gerador de PDF permanecem compartilhados. Não criar outro construtor universal.
- O item genérico de simulador não deve aparecer no menu operacional. A rota legada pode permanecer compatível por redirecionamento ou retorno ao contexto de configuração.
- Campos técnicos só podem aparecer ou ser obrigatórios por condições declarativas persistidas; não espalhar regras comerciais rígidas no frontend.
- Para a Migration 007, a publicação fica suspensa até confirmação manual do proprietário no phpMyAdmin; não executar SQL remoto pelo agente.
- Na Fase 3.5, a migration `004_partner_commissions.sql` também é manual: executar precheck, importar, verificar e aguardar confirmação do proprietário antes de integrar dependências de schema na `main`.
- Aprovação administrativa deve ser atômica, sincronizar empresa e usuários vinculados, registrar auditoria e, em falha SQL, registrar apenas request ID/código SQL sem PII ou credenciais.
- A Migration 002 já está instalada no banco remoto e não deve ser reimportada; a Migration 003 também foi confirmada. Não executar novamente esses SQLs. Qualquer alteração estrutural futura exige nova migration e confirmação explícita antes da publicação.
- A Hostinger usa importação manual pelo phpMyAdmin; não depender de SSH, CLI MySQL ou execução de migrations no terminal remoto. Migrations canônicas permanecem portáveis e nunca recebem o nome do banco.
- Toda alteração de banco deve entregar três SQLs manuais: pré-verificação somente leitura, atualização incremental e verificação posterior, além de manter `database/install.sql` atualizado.
- A Migration 005 (`application_settings`) foi importada e verificada pelo proprietário; não reexecutar o SQL remoto. A homologação funcional do módulo continua sendo feita somente pelo ambiente online.
- A Migration 006 (`simulator_input_normalization`) foi importada e validada pelo proprietário no banco remoto; não reexecutar o SQL remoto.
- O simulador no-code normaliza placas, combustíveis e cilindradas no backend; a interface melhora a entrada, mas nunca substitui o avaliador.
- Na Fase 3.8, resultados do simulador devem ser apresentados por `ServiceResultView`; não exibir JSON bruto como resultado principal. PDFs de simulação devem declarar `SIMULAÇÃO — SEM VALIDADE COMERCIAL` e usar somente valores validados pelo backend.
- A Fase 3.7.1 mantém `vehicle_target.plate_pattern` e `vehicle_donor.plate_pattern` como campos derivados internos reconhecidos pelo validador; não persistir esses valores como entradas editáveis nem criar migration para eles.
- SQLs manuais da Hostinger devem iniciar com `USE \`u891593158_doc\`;` e `SELECT DATABASE() AS selected_database;`, qualificar tabelas da aplicação com `\`u891593158_doc\`.`, filtrar `information_schema` por `table_schema = 'u891593158_doc'` e ser gerados por `scripts/generate-hostinger-sql.mjs`. O gerador valida o identificador, não inclui credenciais e não executa SQL remoto.
- Não alterar migrations já aplicadas. Como 001 e 002 estão instaladas, alterações estruturais futuras começam na migration 003; não repetir seeds antigos, não usar DROP/TRUNCATE, não desabilitar foreign keys e não prometer rollback transacional completo para DDL.

## Fase 0.10.4 — indicações e segregação financeira

- A Migration 023 foi homologada manualmente na Hostinger pelo proprietário; não reexecutar.
- A branch atual corrige atribuição por conta, concorrência, códigos escaláveis e separação de métricas entre `PARTNER_QUOTE` e `AFFILIATE_REFERRAL`.
- A Migration 024 é necessária para separar carteiras TEST/PRODUCTION. Deve ser entregue com precheck, update, verify e `database/install.sql`, mas não executada remotamente pelo agente.
- Créditos TEST podem ser exibidos e usados em solicitações de saque simuladas para homologação; nunca geram transferência bancária/API de pagamento nem são tratados como dinheiro real. O ambiente é sempre definido pelo backend.

## Fase 6.2 — orçamentos persistentes

## Fase 0.10.0 — proteção contratual e gestão operacional

- Os Termos de Uso e a Política de Privacidade devem ser apresentados antes do aceite, em português claro, sem checkbox pré-marcado e sem confundir aviso de privacidade com consentimento genérico.
- O backend é a fonte do texto aceito: nunca confiar em conteúdo ou versão enviados pelo frontend. Pedidos devem preservar versão e snapshot exatos do documento aceito.
- As Migrations 017, 018, 019 e 020 foram importadas e verificadas pelo proprietário na Hostinger. Não reexecutar, modificar ou executar SQL remoto. Gestão administrativa de versões legais deve ser auditada, versionada e preservar o texto histórico.
- Documentos privados exigem `PRIVATE_DOCUMENTS_DIR` persistente na hospedagem, fora de `dist`; a persistência entre deploys só é considerada comprovada após essa configuração e teste online.
- Em `APP_ENV=staging`, pagamentos Mercado Pago em `PRODUCTION` são bloqueados pelo backend. Não habilitar cobrança real sem homologação legal/financeira explícita.

- Orçamentos são criados pelo backend a partir da versão publicada do serviço; o frontend nunca envia total, preço, comissão ou versão como autoridade.
- Persistir somente após avaliação do servidor, usando snapshots de entrada, resultado, preços, documentos e regras. Alterar o catálogo depois não recalcula registros existentes.
- Tokens de recuperação são imprevisíveis e armazenados somente como hash. Números comerciais sequenciais não autorizam acesso. Rate limit, expiração, revogação e isolamento por perfil são obrigatórios.
- O PDF deve reutilizar `src/simulator/document.ts`; comissões e dados administrativos nunca entram na recuperação pública ou no PDF do cliente.
- `MOTOR_V1` pode reaproveitar cache/consulta veicular somente no fluxo de motor. Não consumir a Simples API nos testes; suspensão e Outras Modificações não consultam o provedor.
- A Migration 016 exige `precheck`, SQL incremental, `verify`, atualização de `database/install.sql`, geração por `npm run generate:hostinger-sql -- u891593158_doc database/updates` e importação manual pelo phpMyAdmin. Não executar SQL remoto pelo agente.
- Pedidos, pagamentos, documentos pessoais e conversão comercial definitiva permanecem fora desta fase. Integração na `main` só após lint, typecheck, testes, build, validação SQL e autorização explícita.

## Comandos

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
```

## Fase 0.9.0 — linguagem comercial e experiência de contratação

- A interface comercial deve usar linguagem humana, objetiva e natural. Não mencionar backend, servidor, snapshots, versionamento ou homologação para o cliente.
- Os títulos oficiais são: `Regularize seu motor junto ao Detran.`, `Legalize a suspensão do seu veículo.` e `Regularize as modificações do seu veículo junto ao Detran.`. O subtítulo padrão é `Consulte as taxas e serviços para regularizar seu veículo.`.
- Resultados comerciais devem usar `Regularização disponível`, `Análise especializada necessária`, `Taxas e serviços`, `Valor total da regularização` e `Prosseguir com a regularização`. O CTA vem depois do total; PDF, impressão e compartilhamento são ações secundárias.
- Diferenciar visual e textualmente taxas oficiais, despesas de terceiros e honorários. Não prometer aprovação pelo Detran.
- Remover textos artificiais, títulos repetidos e explicações técnicas sem utilidade. Formulários devem ter instruções curtas e contextualizadas, com mobile-first, azul como ação principal, verde para sucesso e vermelho somente para erro/impedimento.
- A consulta pública de placas só pode ser liberada pelo backend com cache, limites, autenticação de aplicação, auditoria e proteção contra abuso. Enquanto a flag permanecer desabilitada, mostrar apenas um fallback manual simples; nunca mascarar uma função indisponível com texto de homologação.

## Hotfix 0.9.1 — consulta pública de placas

- `readLookupSettings` é a fonte única dos limites; o nome do limite global é `appDailyLimit`. Não usar `applicationDailyLimit` nem mascarar `null`, `NaN` ou configuração inválida.
- A ordem obrigatória é validar/normalizar → cache válido → disponibilidade → limites → consulta externa. Cache válido não consome cotas e a consulta pública usa o mesmo bucket persistido `simples-vehicle:application` dos fluxos autenticados.
- O limite individual por visitante/IP reutiliza, nesta etapa sem migration, o limite persistido de usuário; essa equivalência deve permanecer explícita na documentação e no painel.
- Mensagens públicas não podem revelar saldo, provedor ou configuração interna: limite individual usa `Você atingiu seu limite diário de consultas. Continue preenchendo os dados manualmente.`; falha global/indisponibilidade usa `Não foi possível consultar os dados do veículo. Por favor, preencha as informações manualmente.`
- Testes da consulta pública devem usar o contrato real de configuração (`appDailyLimit`) e nunca realizar chamadas reais à Simples API.
- Formulários técnicos devem usar divulgação progressiva: apresentar primeiro a decisão principal e revelar medidas, exceções ou checklists somente quando a resposta/configuração exigir esses dados. Campos ocultos não podem ser obrigatórios nem influenciar avaliação, cobrança ou mensagens.
- Modalidades com regras implementadas e fundamentação suficiente devem ser entregues ativas e prontas para uso por padrão. A administração deve conservar a possibilidade de desativação e edição, sem transferir ao proprietário homologações redundantes nem sobrescrever configurações personalizadas. Agrupar alterações relacionadas e consolidar migrations somente quando houver necessidade estrutural ou de dados persistentes.
- Documentos da execução futura — notas fiscais, CSV, ECV, certificados e comprovantes de instalação — não podem bloquear a contratação inicial quando o primeiro passo do serviço for solicitar autorização. Eles continuam requisitos operacionais condicionais, a serem acompanhados nas etapas correspondentes.

### 0.11.6 — modelos iniciais de procuração

- Conteúdo jurídico fornecido pelo proprietário deve ser preservado literalmente no modelo inicial; o agente não deve reescrever poderes nem publicar automaticamente.
- O modelo inicial de procuração é carregado pelo painel administrativo como `DRAFT`, com confirmação, auditoria, transação e idempotência. A publicação é uma decisão explícita do administrador.
- Pré-visualizações devem usar o mesmo gerador PDF da emissão real, dados fictícios e a marca `EXEMPLO — SEM VALIDADE JURÍDICA`; não criar um renderer paralelo.
- Não ampliar o cadastro do cliente para dados opcionais do outorgante quando o modelo simplificado não os exigir.

### 0.11.7 — usabilidade administrativa e preços

### 0.11.10 — correção do gerenciador de serviços

- Uma reformulação administrativa não pode substituir ou remover funcionalidades anteriormente homologadas. A nova interface deve reutilizar os mecanismos comerciais funcionais.
- A edição de preços deve manter estado local, prévia explícita e publicação transacional; não persistir valores individuais via `onBlur` nem exigir que o administrador crie rascunho manualmente para uma alteração comercial simples.

- A gestão cotidiana de preços deve ser simples para o administrador; o versionamento é responsabilidade interna do sistema.
- Alterações comerciais devem criar ou reutilizar um rascunho compatível, publicar transacionalmente e preservar snapshots históricos.
- Menus agrupados são reorganização visual; rotas administrativas, permissões e links diretos devem continuar funcionando.
- Não criar migration para reorganização de interface ou alteração de valores administráveis nas estruturas existentes.

### 0.11.14 — interpretação documental estruturada

- A extração documental deve preservar posições e candidatos de PDF.js/Tesseract; não substituir silenciosamente resultados por texto linear ou pelo maior volume de caracteres.
- O diagnóstico administrativo usa o mesmo extrator local da jornada do cliente, não persiste texto bruto, não transmite documentos a serviços externos e exige administrador autorizado.
- Divergências, campos inválidos e valores sem associação espacial permanecem para conferência humana; não inventar dados nem declarar sucesso quando nenhum campo novo foi identificado.

### 0.11.15 — precisão espacial documental

- Para CRLV e CNH Digital, preservar coordenadas, limites de imagem e regiões de origem ao combinar PDF.js e OCR; não misturar colunas ou tratar a página A4 inteira como a imagem da CNH.
- Rejeitar rótulos, resíduos institucionais e candidatos sem associação espacial suficiente. A MRZ é apenas referência complementar e não autoriza inferir CPF ou RG.

### 0.11.16 — precisão documental e prevenção de falsos positivos

- Nomes, identificadores e textos institucionais devem ser validados por estrutura e contexto; campo vazio é preferível a valor documental incorreto.
- A MRZ da CNH deve ser tratada como bloco estruturado de três linhas, usando a linha nominal como origem `MRZ`; nunca inferir CPF ou RG de números MRZ.
- Preservar candidatos PDF.js válidos quando OCR complementar divergir e manter recortes de nome, CPF, RG e MRZ limitados à imagem real da CNH, excluindo QR Code.

### 0.11.17 — calibração visual documental

- Regiões calibradas devem ser normalizadas, permanecer sem dados documentais e ser testadas pelo extrator compartilhado; perfis incompatíveis não podem ser aplicados automaticamente.
- Sem estrutura persistida de perfis homologada, exportar/importar JSON localmente e registrar a limitação; não criar migration apenas para a calibração visual.
