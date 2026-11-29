# Integração Simples API

## Fase 4.1 — versão 0.7.0

A integração foi preparada exclusivamente para o `MOTOR_V1`, na branch `feature/fase-4-1-simples-api-cache`. O contrato de referência é a [documentação oficial](https://simplesapi.com.br/docs), a [consulta por placa](https://simplesapi.com.br/consulta-placa/) e os [termos de uso](https://simplesapi.com.br/termos-de-uso/). A consulta é `POST /v1/vehicle/plate` e o saldo usa `GET /v1/billing/balance`.

### Segurança e ativação

`SIMPLES_API_KEY` é lida somente no backend e nunca é retornada, logada ou enviada ao frontend. A integração começa desabilitada (`simples_api_enabled = 0`) e pode ser habilitada pelo administrador somente após a Migration 014 e a conferência contratual. Suspensão e Outras Modificações não usam esse adaptador.

Nenhuma consulta real foi realizada durante o desenvolvimento. Os testes usam mocks do `fetch`; a Hostinger só deve receber a funcionalidade para homologação depois da importação manual e da autorização explícita para ativar consultas.

### Dados e procedência

`vehicle_info` é tratado como dado cadastral retornado pelo fornecedor. `fipe.specs.power_cv` é tratado como referência técnica, pode conter mais de uma potência por combustível e nunca é escolhido silenciosamente. FIPE, preço, histórico de preços e bateria não são armazenados nem usados no cadastro de motor. Valores ausentes permanecem ausentes; a interface informa quando é necessária confirmação ou correção por CRLV/documentação.

### Cache e consumo

A Migration 014 cria `vehicle_lookup_cache`, com chave única por placa normalizada, provedor e tipo de consulta. O cache encontrado dura inicialmente 30 dias e o negativo 24 horas; indisponibilidade, timeout e erros de autenticação não são armazenados como veículo inexistente. A deduplicação usa linha `IN_FLIGHT` persistida e devolve `VEHICLE_LOOKUP_IN_PROGRESS` para concorrentes, não depende somente de memória.

Limites diários iniciais: 20 por usuário, 50 por parceiro e 100 por aplicação. São configuráveis no painel de Integrações e APIs. O cache é consultado antes da flag de ativação e não consome crédito. O botão explícito é a única entrada da consulta; PDF, WhatsApp, impressão e avaliação não fazem novas chamadas.

### Erros e custos

Não há retry automático após timeout, pois o resultado financeiro pode ser desconhecido. 404 é armazenado como negativo conforme o contrato; 422 e 503 não são tratados como veículo inexistente. O painel registra contagens e mostra custo/economia como estimativas com base de R$ 0,10, nunca como custo financeiro efetivo.

### Banco e publicação

Importar manualmente, somente após revisar o precheck:

1. `database/updates/014_simples_api_vehicle_lookup_cache_precheck.sql`
2. `database/updates/014_simples_api_vehicle_lookup_cache.sql`
3. `database/updates/014_simples_api_vehicle_lookup_cache_verify.sql`

Não executar SQL remoto pelo Codex, não reutilizar a Migration 013 suspensa e não registrar a Migration 014 manualmente. Se o banco não possuir `application_settings` ou `schema_migrations`, interromper e corrigir a instalação-base antes da importação.
