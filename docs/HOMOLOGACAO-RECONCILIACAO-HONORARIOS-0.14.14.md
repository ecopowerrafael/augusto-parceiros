# 0.14.14 — reconciliação histórica de honorários externos

## Diagnóstico confirmado

`OS-2026-000030` (`9db35ae4-58b7-4437-9161-884ee49bf35b`) está em `PARTNER_NET_PAYMENT`, `PAID` e `COMPLETED`, com R$ 160,00 em `partnerHonorariaCents` e `externallyRetainedCents`, pagamento PIX aprovado em TEST e nenhum registro em `order_external_settlements`. O caso é `MISSING_EXTERNAL_SETTLEMENT`.

`OS-2026-000029` já possui crédito de R$ 160,00 na carteira e comissão de representante de R$ 75,00. A comissão do representante não participa da recuperação externa.

## Estados de remuneração

- `PENDING_PLATFORM`: estado inicial de contratação com pagamento pela plataforma; após crédito confirmado, o fluxo sincroniza para `PLATFORM_PAID`.
- `PENDING_EXTERNAL`: estado inicial de pagamento líquido pelo parceiro; após liquidação externa, o fluxo sincroniza para `EXTERNAL_SETTLED`.
- `PLATFORM_PAID` em um pedido líquido sem liquidação não é aceito como prova de recebimento externo; o snapshot e o pagamento confirmado são a autoridade para a recuperação.

## Execução manual

1. Executar `0.14.14_external_settlement_reconciliation_precheck.sql` no phpMyAdmin.
2. Revisar somente as linhas `RECOVERY_ELIGIBLE`; divergências permanecem fora do recovery.
3. Executar `0.14.14_external_settlement_reconciliation.sql` em uma sessão sem concorrência de webhook/reconciliação. Em erro, usar `ROLLBACK` e investigar.
4. Executar `0.14.14_external_settlement_reconciliation_verify.sql` e comparar ledger/carteira com o baseline do precheck.

O recovery usa `partner-net-honoraria:<order_id>`, grava `EXTERNAL_SETTLED`, preserva a data de confirmação em `declared_at`, registra evento/auditoria e não cria lançamento nem altera saldo da carteira. O dashboard deverá então somar R$ 160,00 em carteira + R$ 160,00 externos = R$ 320,00 em ganhos.
