# Atualização administrativa de status — 0.14.12

## Comportamento

Em pedidos pagos e não encerrados, **Atualizar status** permite escolher diretamente qualquer etapa operacional existente, incluindo **Concluído**. `AWAITING_PAYMENT` e `PAID` não são destinos administrativos, pois representam o início financeiro; pedidos concluídos/cancelados não são reabertos por esta ação. Sem pagamento confirmado, conclusão e avanço operacional permanecem bloqueados.

As transições administrativas são uma opção explícita de `operationalTransitions`; a matriz automática anterior permanece separada. A mudança operacional não altera `financial_status`, não cria cobrança nem chama o provedor.

## Recuperação do estado atrasado

A 0.14.11 já corrigia as novas confirmações, mas não recuperava registros pagos anteriores no acesso administrativo. O caso observado é consistente com um pedido histórico que manteve `AWAITING_PAYMENT`. A investigação nesta etapa foi feita no código e em fixtures, sem consultar/alterar o banco remoto.

`reconcilePaidOperationalStatus` executa uma atualização condicional exclusivamente quando `financial_status='PAID'` e `operational_status='AWAITING_PAYMENT'`. O resultado passa para `DOCUMENTATION_PENDING`, com evento `STATUS_RECONCILED` e auditoria `ORDER_OPERATIONAL_STATUS_RECONCILED`. Atualização, evento e auditoria pertencem à mesma transação. Uma repetição não encontra a condição original e não duplica eventos. Estados posteriores e terminais são preservados.

Essa mesma rotina é chamada nas confirmações novas, na reconciliação e no acesso administrativo ao detalhe de um pedido antigo inconsistente. Não há rotina de startup, atualização em lote, migration, nova cobrança ou crédito nessa recuperação. Nenhum pedido é concluído automaticamente.

## Conclusão e documentos externos

Ao escolher **Concluído**, o modal apresenta o checklist calculado pelo backend. Cada impedimento tem uma descrição e acesso a documentos/recebimento externo, tarefas ou financeiro. A ação exige marcar a confirmação explícita e clicar **Confirmar conclusão**; a API também exige `confirmCompletion=true`.

O mesmo cálculo é reaplicado dentro da transação com bloqueio do pedido, solicitações e tarefas. Procuração/declaração exigem a versão assinada aprovada ou a conferência administrativa do recebimento externo já auditada na 0.14.11. O requisito documental não exige upload fictício. Comissões reutilizam `creditPartnerForCompletedOrder` e `creditRepresentativeForCompletedOrder`; pagamento líquido continua sem honorários externos no ledger.

## Homologação após publicação autorizada

1. Abrir o detalhe de um pedido TEST pago cujo operacional esteja atrasado. Confirmar a recuperação do status e um único evento de reconciliação. Reabrir e verificar ausência de evento duplicado.
2. Escolher diretamente **Em análise**, **Protocolado** ou **Concluído**, sem percorrer passos intermediários.
3. Na conclusão, conferir os nomes das pendências. Usar os atalhos para aprovar documentos ou conferir recebimentos externos e encerrar tarefas reais do processo.
4. Reabrir o modal, verificar o checklist atualizado, marcar a confirmação e concluir somente um pedido de teste autorizado pelo proprietário.
5. Conferir o crédito único do representante contratado e, quando aplicável, do parceiro. Repetir a solicitação confirmada e verificar reutilização, sem novo evento/crédito. Validar TEST separado de produção.
6. Conferir o modal no desktop/mobile, Escape, restauração de foco, preservação das observações em erro e contraste dos campos.

## Testes e limitações

79 testes únicos aprovados cumulativamente, sem contabilizar reexecuções:

| Arquivo | Testes |
| --- | ---: |
| server/admin-order-completion.test.js | 33 |
| server/orders-reconciliation.test.js | 7 |
| server/orders-webhook-router.test.js | 4 |
| server/orders-payment-router.test.js | 3 |
| server/orders-router.test.js | 6 |
| server/wallet.test.js | 8 |
| server/order-documents.test.js | 12 |
| src/orders/AdminOrderManagement.test.tsx | 6 |

Lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados. O build mantém o aviso preexistente de chunks grandes. A suíte completa não foi repetida.

Testes direcionados usam dados fictícios, banco/provedor simulados e as funções reais de endpoint, checklist e ledger. Cobrem estado atrasado, acesso administrativo idempotente, saltos diretos, confirmação obrigatória, documentos aprovados/externos, impedimentos nomeados, comissão, concorrência serializada, rollback e permissões. Regressões de contratação, webhook e pagamento preservadas.

Lock/concorrência em MariaDB real, o pedido OS-2026-000029 e a experiência autenticada online dependem da homologação do proprietário. Não houve SQL remoto, pagamento real, conclusão de pedido remoto, migration, alteração do OCR/calibrador ou de modelos jurídicos. Os nove SQLs e três PDFs protegidos permanecem fora da entrega.
