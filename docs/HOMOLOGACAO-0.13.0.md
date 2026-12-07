# Homologação 0.13.0 — contratação pelo parceiro

## Escopo

Esta versão adiciona a contratação de um orçamento autorizado pelo parceiro em dois modos:

- `PARTNER_CUSTOMER_PAYMENT_LINK`: o cliente paga por uma URL pública de escopo restrito e validade limitada.
- `PARTNER_NET_PAYMENT`: o parceiro paga o valor devido à plataforma; a honorária do parceiro é registrada como liquidação externa, sem lançamento em carteira.

O backend é a autoridade para disponibilidade, autorização, valor e idempotência. O cliente informado pelo parceiro não é vinculado automaticamente a uma conta existente apenas por CPF/CNPJ.

## Banco

A Migration 034 (`034_partner_order_checkout.sql`) cria os snapshots e as tabelas `order_payment_links` e `order_external_settlements`. Os arquivos manuais são:

- `database/updates/034_partner_order_checkout_precheck.sql`
- `database/updates/034_partner_order_checkout.sql`
- `database/updates/034_partner_order_checkout_verify.sql`

Nenhum SQL foi executado remotamente nesta etapa. A importação deve ser feita pelo proprietário na ordem precheck → update → verify. O Verify deve retornar exatamente uma migration registrada, duas tabelas presentes, cinco FKs presentes/compatíveis e os três índices únicos com a composição esperada; se houver instalação parcial, não registrar a migration nem reexecutar cegamente: revisar somente as estruturas indicadas como ausentes/incompatíveis, sem DROP/TRUNCATE/DELETE, e executar o Verify novamente.

## Homologação pendente

Validar em ambiente TEST, sem cobrança real: criação idempotente pelos dois modos, link expirado/revogado, isolamento entre empresas, ausência de PII na URL, pagamento pendente/aprovado/recusado, webhook duplicado, liquidação externa única, exibição da honorária fora da carteira, ausência de crédito do parceiro em `PARTNER_NET_PAYMENT`, comissão de representante somente em `COMPLETED`, cancelamento/estorno com revisão externa e preservação de snapshots históricos. A homologação visual autenticada e a confirmação em MariaDB real permanecem pendentes.
