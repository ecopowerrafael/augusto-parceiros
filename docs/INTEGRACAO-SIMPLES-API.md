# Integração Simples API

## Fase 5.2 — identificação visual

O normalizador pode preservar somente marca, modelo, versão, ano de fabricação, ano-modelo, cor e transmissão `exact`, além dos dados técnicos já existentes. A transmissão de correspondência `probable` é omitida. A cilindrada prioriza `vehicle_info.engine_cc`, depois FIPE `exact` e, por último, uma estimativa nominal inequívoca extraída de `vehicle_info.version`; estimativas exigem confirmação do usuário antes da análise. O objeto FIPE completo, preços, histórico, bateria e dados pessoais nunca são armazenados ou exibidos.

## Contrato oficial e Fase 5.1

O contrato OpenAPI 3.1 recebido do fornecedor está versionado em `docs/simples-api-openapi.json`. Ele é a fonte primária para request/response, códigos de erro e saldo; o arquivo inclui outros produtos do fornecedor, mas o Doc Motor usa somente a consulta veicular e o saldo.

Na consulta veicular, o Doc Motor armazena apenas potência, cilindrada, combustível, procedência e metadados de controle. `vehicle_info.engine_cc` e `vehicle_info.fuel` têm prioridade. `fipe.specs.power_cv` só pode preencher uma potência de referência quando `fipe.level=exact` e houver compatibilidade inequívoca; `probable` e ambiguidades ficam para confirmação manual. `fipe.specs.displacement_cc` é somente fallback de referência quando a cilindrada cadastral estiver ausente. Preços, histórico, código FIPE, alternativas, bateria e resposta bruta não são armazenados.

Os códigos oficiais `INVALID_API_KEY`, `INSUFFICIENT_BALANCE`, `PLAN_QUOTA_EXCEEDED`, `PLAN_PAYMENT_FAILED`, `BONUS_NETWORK_IN_USE`, `TERMS_NOT_ACCEPTED`, `EMAIL_NOT_VERIFIED`, `VEHICLE_NOT_FOUND`, `VALIDATION_ERROR`, `RATE_LIMIT_EXCEEDED` e `VEHICLE_API_UNAVAILABLE` são preservados no diagnóstico administrativo. Erros de autenticação do provedor não encerram a sessão Doc Motor.

As simulações públicas não exigem login, não persistem orçamento e usam somente configuração publicada/disponível ao cliente. A consulta externa continua restrita ao `MOTOR_V1`, com flag desabilitada e sem consumo real durante o desenvolvimento.

## Credenciais administrativas — versão 0.7.1

O resolvedor backend compartilha a mesma prioridade para consulta veicular e saldo: credencial criptografada da integração `SIMPLES_API` na tabela `integration_credentials`; se não houver cadastro, usa `SIMPLES_API_KEY`. Uma linha cadastrada que não possa ser descriptografada gera erro e não aciona fallback.

O painel `/admin/chaves-api` nunca recebe a chave existente. O cadastro usa AES-256-GCM, IV e tag aleatórios, com a chave mestra de 32 bytes em `API_CREDENTIALS_ENCRYPTION_KEY`. Sem essa variável, o backend bloqueia novos cadastros. A remoção exclui somente a credencial cadastrada e permite o fallback de ambiente, se configurado. A Migration 015 deve ser importada e verificada manualmente antes do merge desta versão.

## Fase 4.2 — versão 0.7.0

A integração foi preparada exclusivamente para o `MOTOR_V1`, na branch `feature/fase-4-1-simples-api-cache`. O contrato de referência é a [documentação oficial](https://simplesapi.com.br/docs), a [consulta por placa](https://simplesapi.com.br/consulta-placa/) e os [termos de uso](https://simplesapi.com.br/termos-de-uso/). A consulta é `POST /v1/vehicle/plate` e o saldo usa `GET /v1/billing/balance`.

### Segurança e ativação

`SIMPLES_API_KEY` é lida somente no backend e nunca é retornada, logada ou enviada ao frontend. A integração começa desabilitada (`simples_api_enabled = 0`) e pode ser habilitada pelo administrador somente após a Migration 014 e a conferência contratual. Suspensão e Outras Modificações não usam esse adaptador.

Nenhuma consulta real foi realizada durante o desenvolvimento. Os testes usam mocks do `fetch`; a Hostinger só deve receber a funcionalidade para homologação depois da importação manual e da autorização explícita para ativar consultas.

### Dados técnicos e procedência

O cache guarda somente `power_cv`, `engine_cc` e `fuel`, além da procedência e dos metadados de controle. Cilindrada e combustível vêm de `vehicle_info`. A potência prioriza `vehicle_info.power_cv`; na ausência, pode usar exclusivamente `fipe.specs.power_cv` quando `fipe.level` for `exact`, houver correspondência inequívoca com o combustível e a origem for marcada como referência sujeita à conferência. Correspondências `probable`, múltiplas potências flex incompatíveis e dados inválidos permanecem manuais. O objeto FIPE, preço, histórico, código, alternativas e bateria nunca são armazenados. Combustível é normalizado pelos valores do MOTOR_V1 (`GASOLINE`, `ALCOHOL`, `DIESEL`, `FLEX`); valor ausente ou não suportado permanece disponível para preenchimento manual.

O usuário escolhe a categoria antes da consulta. O backend permite consultas somente para `AUTOMOBILE`, `TRUCK` e `BUS`; motocicletas não consultam o provedor nem o cache e preservam a declaração de compatibilidade existente. Todos os campos preenchidos permanecem editáveis.

A placa digitada continua sendo a referência do formulário e do cálculo comercial. A resposta do provedor não a substitui. Para cache técnico, a chave canônica reconhece a equivalência antiga/Mercosul (`0=A` até `9=J` na segunda posição numérica); para cobrança, PDF, impressão e WhatsApp permanece a placa principal normalizada informada pelo usuário. A cobrança de emplacamento é determinada apenas pelo padrão `OLD` da placa principal e pelo valor persistido no banco; a placa doadora não participa.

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

Não executar SQL remoto pelo Codex, não reutilizar a Migration 013 suspensa e não reimportar a Migration 014 já aplicada. A alteração é somente de código e usa a estrutura JSON existente. Se o banco não possuir `application_settings` ou `schema_migrations`, interromper e corrigir a instalação-base antes da ativação.
