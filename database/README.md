# Instalação manual do banco Doc Motor

## Migration 015 — credenciais de integrações

A Migration 015 cria `integration_credentials` para armazenar credenciais administrativas criptografadas. Execute manualmente pelo phpMyAdmin, nesta ordem: `database/updates/015_integration_credentials_precheck.sql`, `database/updates/015_integration_credentials.sql` e `database/updates/015_integration_credentials_verify.sql`. Não execute pelo Codex, não reexecute a Migration 014 e não considere a instalação concluída sem o `verify` retornar `migration_015_count = 1`.

Antes de cadastrar a primeira chave, configure na Hostinger a variável privada `API_CREDENTIALS_ENCRYPTION_KEY` com 32 bytes aleatórios (64 caracteres hexadecimais). O valor não deve ser salvo no repositório, no SQL, em logs ou no frontend. A tabela registra apenas o material criptografado e metadados de auditoria.

Esta pasta prepara a instalação da Fase 2 pelo phpMyAdmin. A comunicação com o MySQL da Hostinger já foi comprovada pelos logs do backend usando `127.0.0.1`; o banco estava inicialmente vazio. Os arquivos não executam operações remotas automaticamente.

## Ordem exata

1. No phpMyAdmin, selecione o banco correto, atualmente `u891593158_doc`.
2. Abra a aba **Importar** e importe `database/install.sql`.
3. Execute `database/verify.sql` e confirme as tabelas, a migration `001_initial.sql` e zero órfãos.
4. Gere localmente o hash bcrypt da senha administrativa.
5. Crie uma cópia temporária de `database/create-admin.sql`, substitua somente os placeholders de nome, e-mail e hash, e execute essa cópia no phpMyAdmin.
6. Execute novamente a parte de administradores de `database/verify.sql` e confirme exatamente um administrador.
7. Remova a cópia preenchida do computador quando concluir. Ela não deve ser commitada nem enviada ao GitHub.

Não execute `scripts/migrate.mjs` nem `scripts/provision-admin.mjs` para este procedimento manual. Eles permanecem disponíveis para ambientes que tenham terminal e não devem ser combinados com o SQL manual sem conferir `schema_migrations`.

## Gerar o SQL administrativo temporário

No diretório do projeto, execute localmente o script abaixo. Ele solicita a senha com `Read-Host -AsSecureString`, usa `bcryptjs` com custo `12`, preenche uma cópia de `create-admin.sql` e grava o arquivo fora do repositório em `%TEMP%`:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\generate-admin-sql.ps1
```

O comando imprime o caminho exato do SQL temporário gerado. Importe esse arquivo no phpMyAdmin e remova-o após o uso. Não use hashes de exemplo ou senhas padrão.

## Falhas parciais

O arquivo usa `CREATE TABLE IF NOT EXISTS` e não contém `DROP TABLE`/`DROP DATABASE`. A tabela `schema_migrations` só recebe `001_initial.sql` quando as oito tabelas da Fase 2 estão presentes. Se a importação interromper, não marque a instalação como concluída: execute `verify.sql`, corrija o erro no phpMyAdmin e importe `install.sql` novamente. Antes de repetir, confirme se o erro não deixou uma tabela com estrutura incompleta.

O MySQL pode confirmar DDL individualmente; por isso, a ausência do registro em `schema_migrations` é o sinal de que a instalação não deve ser considerada completa. Não crie manualmente esse registro sem validar todas as tabelas.

## Atualizações futuras

Cada atualização deve ser um novo arquivo SQL versionado, por exemplo `002_nome.sql`, acompanhado de instruções de pré-verificação, execução e verificação. O SQL de instalação manual correspondente deve registrar o nome da migration somente depois da estrutura daquela versão existir. Nunca reutilize ou edite uma migration já aplicada para alterar produção.

## Fase 3 — serviços, preços e regras

Para um banco que já recebeu a Fase 2, selecione o banco correto no phpMyAdmin e execute exatamente nesta ordem:

1. `updates/002_services_pricing_rules_precheck.sql` — somente leitura; confirma o banco e se a migration não foi registrada.
2. `updates/002_services_pricing_rules.sql` — cria 23 tabelas, seeds de UFs/categorias/serviços, formulário inicial genérico, itens comerciais informados pelo proprietário e oito regras preliminares `DRAFT`; os itens permanecem em `DRAFT` e não são preços publicados.
3. `updates/002_services_pricing_rules_verify.sql` — somente leitura; confirma tabelas, migration, serviços, regras e contagens.

Para um banco novo, `database/install.sql` já contém a Fase 2 e a Fase 3 completas. Não execute o instalador completo sobre um banco existente sem análise.

Como a Migration 002 já foi instalada no banco remoto `u891593158_doc`, não a importe novamente. A configuração complementar usa somente `updates/003_complete_engine_service_seed_precheck.sql`, `updates/003_complete_engine_service_seed.sql` e `updates/003_complete_engine_service_seed_verify.sql`, nesta ordem.

## Procedimento permanente para a Hostinger

O MySQL da Hostinger é atualizado exclusivamente pelo phpMyAdmin. Não depender de SSH, CLI MySQL ou execução de migrations no terminal remoto. As migrations em `migrations/` são canônicas e portáveis; o nome `u891593158_doc` aparece somente nos SQLs manuais gerados para a Hostinger.

Para gerar os arquivos manuais, execute localmente `node scripts/generate-hostinger-sql.mjs u891593158_doc database/updates`. O gerador valida o identificador, preserva strings e JSON, qualifica as tabelas da aplicação, explicita o filtro de `information_schema` e não acessa o banco remoto.

Toda alteração estrutural deve entregar, nesta ordem, pré-verificação somente leitura, atualização incremental e verificação posterior. O `database/install.sql` também deve ser regenerado. Como as migrations 001 e 002 já foram aplicadas, novas alterações começam na 003; não reexecutar migrations antigas ou seeds já instalados.

Precheck e verify devem começar por `information_schema.tables`/`information_schema.columns`. Se uma tabela ou coluna puder ainda não existir, a consulta de dados deve ser executada por SQL preparado apenas depois da confirmação; um `IF` envolvendo uma referência direta não é suficiente no MariaDB. Nas strings `PREPARE` dos arquivos Hostinger, as tabelas devem usar o banco alvo explicitamente, pois o contexto da sessão do phpMyAdmin pode permanecer em `information_schema`. Para compatibilidade com o importador do phpMyAdmin, o `EXECUTE` grava em variáveis com `SELECT ... INTO` e os resultados são emitidos por `SELECT` normal; não usar `EXECUTE` que devolva result set diretamente. O verify deve continuar apresentando diagnósticos das demais estruturas quando houver execução parcial. A validação estática de ordem, `INSERT`s e JSON não substitui execução em MariaDB.

Se o phpMyAdmin interromper a importação, não registre a migration manualmente e não prossiga para o painel. Salve a mensagem do erro, execute novamente o precheck e compare as tabelas esperadas. Como os comandos usam seeds idempotentes, a retomada deve ser feita somente após identificar a causa. Não há `DROP TABLE` ou `DROP DATABASE` nesses arquivos.

Após a confirmação da importação, a implementação dos endpoints e telas administrativas será feita em etapa separada e publicada na `main` somente depois dos testes locais.

## Migration 010 — recuperação segura

O precheck da Migration 010 não consulta diretamente `vehicle_modifications` antes de sua criação. Ele informa a existência individual das cinco tabelas novas e retorna `NULL`/diagnóstico quando estruturas dependentes ainda não existem. O verify usa o mesmo padrão para não interromper todas as verificações em caso de falha parcial. Execute sempre: precheck, atualização, verify; não marque a migration manualmente e aguarde a análise do estado real antes de repetir uma importação interrompida.
# Migration 004 — comissionamento

Após a importação das migrations anteriores, execute `migrations/004_partner_commissions.sql` manualmente pelo phpMyAdmin. O script é não destrutivo e cria o modelo inicial `NONE`; ele não publica preços, não calcula comissões históricas e não executa migrations no startup.

Ordem segura: execute `database/updates/004_partner_commissions_precheck.sql`, importe `migrations/004_partner_commissions.sql` e então execute `database/updates/004_partner_commissions_verify.sql`. Se houver falha parcial, pare, consulte as tabelas/colunas no phpMyAdmin e não registre manualmente a migration como aplicada.

Confirme `004_partner_commissions.sql` em `schema_migrations` e a existência de `commission_settings` e `partner_commission_overrides` antes de liberar a configuração administrativa.

Para investigar a aprovação de parceiros sem alterar dados, use `database/verify-admin-approval.sql` e siga `docs/HOMOLOGACAO-APROVACAO-PARCEIRO.md`.
