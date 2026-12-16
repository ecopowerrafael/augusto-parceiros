# Banco de dados

## Migration 042 — central de conhecimento

A tabela `knowledge_versions` guarda revisões de categorias e artigos, operação editorial (`draft`, `review`, `publish` ou `withdraw`), autor da alteração, data e métricas agregadas. A chave primária composta por `entry_id` e `revision`, o índice de listagem e a collation são verificados antes do registro da migration.

Arquivos canônicos para importação manual, nesta ordem: precheck, atualização e verify. Para Despachante.Autos, os arquivos qualificados estão em `database/hostinger/despachante-autos/042_knowledge_precheck.sql`, `042_knowledge.sql` e `042_knowledge_verify.sql`. A versão padrão gerada está em `database/updates/042_knowledge_precheck.sql`, `042_knowledge.sql` e `042_knowledge_verify.sql`; `database/install.sql` também contém a estrutura consolidada.

Não executar esses SQLs remotamente pelo agente. A migration é aditiva, idempotente e compatível com conteúdo inicial mantido em rascunho até revisão editorial.

## Migration 041 — identidade Google

Permite `users.password_hash` nulo para novos usuários sociais. `users.cpf` e `whatsapp` já admitiam NULL. Os índices únicos de CPF e e-mail são mantidos. A tabela `google_identities` possui vínculo único por usuário e por sub binário. A tabela `google_auth_challenges` armazena hashes descartáveis com expiração indexada. Cada instalação usa seu próprio banco e Client ID criptografado em `integration_credentials`.

Importação manual independente por instalação, após backup e antes da aplicação 0.18.4. Não restaurar a restrição NOT NULL após o primeiro cadastro sem senha. Para recuar a aplicação, manter a estrutura aditiva, garantir recuperação de senha e conferir a compatibilidade do login anterior com usuários sem senha. [Procedimento da 041](0.18.4-google-auth.md).

## Migration 038 — notificações

Nove tabelas InnoDB isolam configuração, templates, subscriptions, preferências, campanhas, eventos projetados, central, fila e tentativas. Índices únicos deduplicam evento/destinatário e canal/dispositivo. A data inicial impede replay dos eventos anteriores. FKs e retenção incremental estão documentadas em 0.17.0-notifications.md. Preparada para importação manual, com validação SQL real pendente.

## Migration 034 — contratação pelo parceiro

A Migration 034 adiciona os cinco campos comerciais em `service_orders` e as tabelas `order_payment_links` e `order_external_settlements`. Os vínculos de pedido usam `ON DELETE RESTRICT` para impedir que histórico de pagamento ou honorária externa desapareça com a exclusão física de um pedido; referências de usuário/empresa continuam com `SET NULL` quando aplicável. A importação manual usa precheck, update e verify qualificados para `u891593158_doc`; a migration só é registrada após a confirmação das cinco FKs, dos três índices únicos e da estrutura das colunas. O proprietário importou e homologou a migration na Hostinger (MariaDB 12.3.4); não reexecutar.

## Migration 031 — campos administrativos do procurador

A Migration 029 existente guarda somente o conjunto básico do procurador. A 031 adiciona campos de nacionalidade, documento expedidor, endereço estruturado e contato para permitir validação administrativa e preenchimento completo das variáveis documentais. O proprietário executou manualmente precheck → update → verify na Hostinger: `migration_031_count = 1` e `expected_columns = present_columns = 12`. A estrutura está validada; não reexecutar nem executar rollback.

## Migration 015 — credenciais de integrações

`015_integration_credentials.sql` cria a tabela genérica `integration_credentials`, com unicidade por integração, material criptografado AES-256-GCM, IV, tag, versão criptográfica e responsáveis pela alteração. A Migration 014 permanece imutável. Importar manualmente os três arquivos gerados em `database/updates/015_integration_credentials_*.sql`, na ordem precheck → update → verify; não executar SQL remoto pelo agente.

## Migration 014 — Simples API e cache técnico veicular

A Migration 014 (`migrations/014_simples_api_vehicle_lookup_cache.sql`) adiciona seis configurações não secretas em `application_settings` e a tabela `vehicle_lookup_cache`. A flag `simples_api_enabled` inicia em `0`; os TTLs iniciais são 30 dias para encontrados e 24 horas para não encontrados, com limites diários de 20 por usuário, 50 por parceiro e 100 por aplicação. Nenhum dado de proprietário é armazenado.

Importação manual, somente após backup e conferência do precheck: `database/updates/014_simples_api_vehicle_lookup_cache_precheck.sql`, `014_simples_api_vehicle_lookup_cache.sql`, `014_simples_api_vehicle_lookup_cache_verify.sql`. Não executar pelo Codex, não registrar a migration manualmente e não reimportar a Migration 013 suspensa. Se houver falha parcial, salvar o erro, executar o verify/precheck para comparar estruturas e não ativar a flag até a correção.

## Migration 010 — catálogo de modificações e suspensão

A Migration 010 cria o catálogo reutilizável `vehicle_modifications`, suas relações de categorias/UFs, documentos e mensagens, além de `quantity_expression` para cobranças declarativas. Também renomeia o serviço existente `LOWERED_SUSPENSION` sem duplicá-lo e inicializa sua primeira versão DRAFT, campos, opções, regras e cobranças.

Importação manual: `database/updates/010_suspension_modification_catalog_precheck.sql`, depois `010_suspension_modification_catalog.sql`, depois `010_suspension_modification_catalog_verify.sql`. Não executar remotamente nem reexecutar migrations 001–009. A migration registra-se somente quando as tabelas, catálogo, serviço e campos esperados existirem.

O precheck e o verify foram preparados para banco sem Migration 010 e para execução parcial: primeiro consultam `information_schema.tables`/`information_schema.columns`; consultas de dados a tabelas opcionais são montadas e executadas somente após confirmar a existência. As consultas preparadas dos artefatos Hostinger qualificam explicitamente `u891593158_doc`, pois o phpMyAdmin pode preparar o comando com `information_schema` como contexto corrente. Para evitar o erro de renderização `Undefined index: statement/parser`, `EXECUTE` não devolve result set: grava em variáveis com `SELECT ... INTO`, seguido de `SELECT` normal. A consulta antiga que acessava `vehicle_modifications` antes do `CREATE TABLE` foi removida. Se o precheck mostrar tabela ausente, não há evidência de que a atualização tenha sido aplicada; não reimporte até confirmar o estado real.

Precheck inicial confirmado pelo proprietário em 27/11/2026: banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`, seis dependências-base presentes, Migration 010 não registrada, cinco tabelas novas ausentes, coluna `quantity_expression` ausente, serviço de suspensão sem versão e três itens-base de cobrança presentes. Após as falhas de importação, o precheck de recuperação confirmou execução parcial; a próxima etapa é executar novamente o precheck atualizado, importar o update corrigido e depois executar o verify.

Após as tentativas de importação, o proprietário reportou `#1052` na carga de opções e, posteriormente, `#1054 Coluna 'r.name' desconhecida` na carga de regras técnicas. O primeiro erro foi causado por `SELECT id` ambíguo em uma subconsulta; o segundo, pela ausência dos aliases `name` e `description` na primeira linha da tabela derivada `r`, embora esses nomes fossem usados pelo `SELECT` externo. Ambos foram corrigidos na Migration 010 canônica e nos artefatos gerados. Como DDL e seeds anteriores podem ter permanecido após cada falha, o estado parcial deve ser reavaliado pelo precheck antes de repetir a importação.

Na tentativa seguinte, o proprietário reportou `#4025 CONSTRAINT technical_rules.conditions failed`. A causa exata foi a regra `5A000000-0000-4000-8000-000000000006` (`Checklist compatível`): o literal JSON da condição complexa não fechava corretamente a estrutura externa após o grupo `any` aninhado. A regra 005 (`Suspensão compatível`) foi investigada e seu JSON é válido. A Migration 010 agora fecha corretamente `all`/`any`, o validador faz `JSON.parse` dos literais JSON presentes no SQL e o verify passou a contar as sete regras de suspensão com `JSON_VALID(conditions) = 1`.

O precheck de recuperação confirmou execução parcial: as cinco tabelas novas, a coluna `quantity_expression`, os 27 itens do catálogo e uma versão do serviço já existem; a migration ainda não está registrada e somente 5 dos 7 campos específicos do checklist foram encontrados. Como os comandos são idempotentes e não destrutivos, retomar com o SQL completo corrigido e executar o verify imediatamente depois; não inserir manualmente o registro em `schema_migrations`.

## Fase 2 — schema inicial

MySQL da Hostinger é conectado por `DATABASE_URL`. `migrations/001_initial.sql` cria usuários, parceiros, membros, clientes, sessões, tokens de reset, rate limits e auditoria, com chaves estrangeiras, índices e unicidade de e-mail/documento.

Execute `node scripts/migrate.mjs` somente com `DATABASE_URL` configurada. Cada migration é registrada em `schema_migrations` e aplicada em transação. Não há migration destrutiva nesta fase. Sessões armazenam apenas hashes dos tokens.

Para a instalação atual na Hostinger, o procedimento oficial é manual pelo phpMyAdmin: importar `database/install.sql`, executar `database/verify.sql`, criar o primeiro administrador com uma cópia preenchida de `database/create-admin.sql` e verificar novamente. A conexão real foi comprovada com `DATABASE_URL` apontando para `127.0.0.1`; o banco estava vazio no diagnóstico. Não executar migrations pelo terminal durante esse procedimento.

## Fase 3 — modelo no-code e preparação manual

Foi revisada a migration `migrations/002_services_pricing_rules.sql` e sua cópia para importação `database/updates/002_services_pricing_rules.sql`. Além das estruturas iniciais, ela cria versões de serviços, seções/campos/opções, fontes e consultas externas, catálogo central de itens de cobrança, composição por versão, ações de regras, exigências documentais e mensagens. O serviço de cadastro de motor é configurado pelos mesmos registros genéricos usados pelo editor e permanece `DRAFT`.

`service_prices` legado permanece por compatibilidade da preparação anterior, mas não é fonte definitiva de preço. A composição operacional deve usar `billing_items` + `service_billing_items`, permitindo múltiplos itens, condições, quantidade, visibilidade e valores ausentes. Não há preço publicado; os valores informados pelo proprietário estão em itens `DRAFT` e descritos como configuração comercial, não como taxa oficial.

Para um banco Fase 2 já instalado, executar na ordem: `database/updates/002_services_pricing_rules_precheck.sql`, `database/updates/002_services_pricing_rules.sql`, `database/updates/002_services_pricing_rules_verify.sql`. O `database/install.sql` contém o conjunto completo para instalações novas. Nenhum arquivo executa `DROP`, migration automática ou operação remota.

As FKs dependem de `users`, `partner_companies` e `schema_migrations` existentes. A migration registra `002_services_pricing_rules.sql` somente quando as 23 tabelas novas estiverem presentes. Em falha parcial, interromper, salvar o erro do phpMyAdmin, verificar as tabelas com o precheck e corrigir/reexecutar somente após análise; não registrar manualmente a migration.

As rotas `/api/admin/services`, `/api/admin/service-versions/*`, `/api/admin/billing-items`, `/api/admin/rules` e `/api/admin/service-versions/:id/simulate` dependem das tabelas novas. O painel administrativo e essas rotas só devem ser publicados na `main` após confirmação da importação manual.

Toda entidade de negócio deve carregar o escopo de tenant quando aplicável. Alterações de schema exigem migration, análise de dados existentes, índice/constraint, plano de rollback e deploy progressivo.

## SQL manual da Hostinger

O banco `u891593158_doc` é selecionado explicitamente somente nos artefatos manuais de importação. Eles começam com `USE \`u891593158_doc\`;` e `SELECT DATABASE()`, qualificam as tabelas da aplicação e usam `table_schema = 'u891593158_doc'` nas consultas de `information_schema`. As migrations canônicas continuam sem nome de banco.

O gerador local é `scripts/generate-hostinger-sql.mjs`. Ele produz pré-verificação, atualização e verificação posterior; a atualização deve ser executada somente depois da leitura da pré-verificação. DDL pode realizar commit implícito no MySQL, portanto não é prometido rollback transacional completo. Em falha parcial, preservar o erro, fazer backup/verificação e criar uma nova migration incremental; não repetir uma migration aplicada.

O gerador preserva aspas SQL escapadas em comandos `PREPARE` e só qualifica identificadores fora de strings. O validador `scripts/validate-migration-inserts.mjs` verifica colunas/valores, `JSON_OBJECT`, ordem de criação/uso de tabelas e registro final em `schema_migrations`; isso é validação estática e não substitui MariaDB.
# Fase 3.5 — comissões

`004_partner_commissions.sql` cria `commission_settings` e `partner_commission_overrides`. O registro inicial é `NONE`, sem valores comerciais. A importação é manual e deve ser verificada antes de ativar as telas dependentes.

# Fase 3.6 — configurações gerais

`005_application_settings.sql` cria a tabela singleton `application_settings`, com dados comerciais editáveis pelo administrador, timezone e auditoria do último responsável. A Migration 005 foi importada e verificada pelo proprietário no banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`: `required_base_tables_present=2`, registro anterior `0`, tabela anterior `0`, registro posterior `1`, tabela posterior `1`, `company_name=Doc Motor` e `timezone=America/Sao_Paulo`. Não executar novamente essa migration.

O módulo `/api/admin/settings` lê e atualiza somente os campos comerciais permitidos, exige administrador e CSRF, valida nome, UF e e-mail e registra `APPLICATION_SETTINGS_UPDATED` na auditoria. Configurações de infraestrutura e segredos continuam somente leitura.
## Migration 006 — normalização do simulador

A Migration 006 (`migrations/006_simulator_input_normalization.sql`) é incremental e não destrutiva. Ela transforma os campos persistidos de combustível em `SINGLE_SELECT`, registra quatro opções padronizadas e marca as cilindradas com unidade `cm³`. Foi importada e validada pelo proprietário no banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`: registro anterior `0`, registro posterior `1`, dois campos de combustível convertidos, dois campos de cilindrada atualizados, oito opções inseridas e campos de placa preservados como `VEHICLE_PLATE`.

Use, nesta ordem, `database/updates/006_simulator_input_normalization_precheck.sql`, `006_simulator_input_normalization.sql` e `006_simulator_input_normalization_verify.sql`. Não execute migrations anteriores novamente.
# Migration 007 — regras e documentos comerciais

A comunicação com o MySQL remoto foi comprovada anteriormente usando `127.0.0.1`. A Migration 007 é incremental e deve ser aplicada manualmente pelo phpMyAdmin somente após o `007_engine_rules_and_documents_precheck.sql`. Em seguida, importar `007_engine_rules_and_documents.sql` e executar `007_engine_rules_and_documents_verify.sql`. Nenhum desses arquivos contém `DROP`, `TRUNCATE` ou credenciais. A migration não deve ser marcada como aplicada se os campos, regras, cobrança única de modificação, exclusão de ITL/CSV e quatro documentos não estiverem presentes.

# Migration 016 — orçamentos persistentes

A Fase 6.2 adiciona `budget_sequences`, `budgets` e `budget_public_tokens`. A sequência é bloqueada com `SELECT ... FOR UPDATE` dentro da mesma transação da inserção, evitando números comerciais duplicados. A tabela `budgets` preserva snapshots JSON da entrada, resultado, preços, documentos e versão utilizada; não recalcula registros antigos.

`budget_public_tokens` guarda somente hashes SHA-256 de tokens opacos e permite coexistência de links compartilhados. Compartilhar novamente não invalida PDFs anteriores; cancelamento revoga os tokens ativos. O número `DM-AAAA-000001` é identificador comercial e nunca mecanismo de autorização. `client_user_id`, `partner_company_id` e `partner_user_id` têm chaves estrangeiras para manter isolamento e integridade.

O proprietário executou manualmente `database/updates/016_persistent_budgets_precheck.sql`, `016_persistent_budgets.sql` e `016_persistent_budgets_verify.sql` no banco `u891593158_doc`. A verificação confirmou `migration_016_count = 1`, as três tabelas, as colunas e configurações esperadas, zero duplicidades e sequência inicial `next_number = 1`. Não reimportar.
