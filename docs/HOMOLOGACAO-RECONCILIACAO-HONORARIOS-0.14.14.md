# 0.14.14 — reconciliação histórica de honorários externos

## Diagnóstico confirmado

`OS-2026-000030` (`9db35ae4-58b7-4437-9161-884ee49bf35b`) está em `PARTNER_NET_PAYMENT`, `PAID` e `COMPLETED`, com R$ 160,00 em `partnerHonorariaCents` e `externallyRetainedCents`, pagamento PIX aprovado em TEST e nenhum registro em `order_external_settlements`. O caso é `MISSING_EXTERNAL_SETTLEMENT`.

`OS-2026-000029` já possui crédito de R$ 160,00 na carteira e comissão de representante de R$ 75,00. A comissão do representante não participa da recuperação externa.

## Homologação administrativa confirmada

O proprietário confirmou no MariaDB real uma liquidação `EXTERNAL_SETTLED` de 16000 centavos para `OS-2026-000030`, com `source = AUTOMATIC_RECOVERY`, data original preservada e status do pedido `EXTERNAL_SETTLED`. A conferência visual do dashboard confirmou R$ 320,00 em ganhos, R$ 160,00 externos e R$ 160,00 disponíveis para saque. O erro 2014 exibido pelo phpMyAdmin após a execução não invalida essas confirmações independentes; o Verify final ainda deve ser executado pelo administrador.

## Estados de remuneração

- `PENDING_PLATFORM`: estado inicial de contratação com pagamento pela plataforma; após crédito confirmado, o fluxo sincroniza para `PLATFORM_PAID`.
- `PENDING_EXTERNAL`: estado inicial de pagamento líquido pelo parceiro; após liquidação externa, o fluxo sincroniza para `EXTERNAL_SETTLED`.
- `PLATFORM_PAID` em um pedido líquido sem liquidação não é aceito como prova de recebimento externo; o snapshot e o pagamento confirmado são a autoridade para a recuperação.

## Execução manual

1. Executar `0.14.14_external_settlement_reconciliation_precheck.sql` no phpMyAdmin e confirmar MariaDB, `UNIQUE(order_id)` e as linhas `RECOVERY_ELIGIBLE`.
2. Executar `0.14.14_external_settlement_reconciliation.sql` em uma sessão sem concorrência de webhook/reconciliação. O script congela os candidatos em tabela temporária da sessão, não faz `COMMIT` automático e não deve ser encerrado antes da confirmação.
3. Conferir `READY_TO_COMMIT`, comparar os baselines de ledger/carteira e executar `COMMIT` manualmente. Em qualquer divergência, executar `ROLLBACK`; nunca depender de rollback depois de um commit.
4. Executar `0.14.14_external_settlement_reconciliation_verify.sql` na mesma sessão, antes de fechá-la, para conferir exatamente o lote temporário e não todos os registros históricos `AUTOMATIC_RECOVERY`.

O recovery usa `partner-net-honoraria:<order_id>`, grava `EXTERNAL_SETTLED`, usa exclusivamente `order_events.PAYMENT_CONFIRMED.created_at` em `declared_at`, registra evento/auditoria apenas para o lote congelado e não cria lançamento nem altera saldo da carteira. O dashboard deverá então somar R$ 160,00 em carteira + R$ 160,00 externos = R$ 320,00 em ganhos.

## Variante de importação única — OS-2026-000030

Quando o phpMyAdmin usar conexões diferentes entre importação e consultas, usar exclusivamente `database/updates/0.14.14_external_settlement_reconciliation_os_2026_000030.sql`. Ela não depende de tabela temporária nem de transação aberta entre abas: valida o pedido `9db35ae4-58b7-4437-9161-884ee49bf35b`, TEST, total/pagamento de 118580, honorários de 16000 e `PAYMENT_CONFIRMED` em `2026-12-07 20:48:55` dentro de um bloco `BEGIN NOT ATOMIC`.

O bloco usa `DECLARE EXIT HANDLER FOR SQLEXCEPTION`, executa `ROLLBACK` e propaga o erro em qualquer falha ou divergência. Só executa `COMMIT` depois de validar snapshot, pagamento, evento, `UNIQUE(order_id)`, idempotência e igualdade dos baselines de ledger/carteira antes e depois. Não exige `CREATE PROCEDURE` e não cria objetos persistentes. Importar o arquivo completo, sem separar as consultas; se o phpMyAdmin não aceitar o delimitador do bloco, não adaptar manualmente nem executar por partes: usar o recovery genérico com confirmação manual ou solicitar execução por cliente MariaDB compatível.
