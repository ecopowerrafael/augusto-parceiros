# Central administrativa de pedidos — 0.14.11

## Arquitetura e diagnóstico

`AdminOrderDetailPage` passa a consumir `/api/orders/admin/:id` como projeção administrativa dos registros existentes. A ficha continua em `service_order_operational_data`, os documentos em solicitações/arquivos privados, os eventos em `order_events` e os créditos no ledger/carteiras existentes. Nenhuma tabela ou migration nova.

Confirmado no código-base: conciliação, confirmação imediata e webhook mudavam o financeiro sem avançar o estado operacional inicial. Os três caminhos agora usam `CASE` para avançar apenas `AWAITING_PAYMENT`. Não regridem processos posteriores, cancelados ou concluídos. Pedidos pagos anteriores podem ter o andamento ajustado pela ação administrativa auditada; não há atualização remota ou em startup nesta versão.

A estrutura anterior possuía enum de status e endpoint de alteração sem matriz de transições. A matriz agora reutiliza esses mesmos estados em `server/order-documents.js`, e o backend fornece à interface somente destinos permitidos. A conclusão bloqueia o pedido com `FOR UPDATE`, verifica pagamento e requisitos, atualiza o status e chama `creditPartnerForCompletedOrder`/`creditRepresentativeForCompletedOrder` na mesma transação. Uma segunda conclusão retorna reutilização sem repetir eventos/créditos. Os valores e beneficiários vêm dos snapshots contratados; pagamento líquido continua sem honorários no ledger.

## Recebimento de documentos externos

Na aba Documentos, use **Registrar recebimento externo**, informe uma observação e confirme a versão assinada quando exigida. O primeiro registro marca a solicitação como recebida. Use **Conferir recebimento externo** para aprovar após análise administrativa. A aprovação é válida para conclusão do pedido mesmo sem arquivo anexado na plataforma.

O endpoint é `POST /api/orders/:id/document-requests/:requestId/external-receipt`, com `action: RECEIVE|APPROVE`, `observation` e `signedConfirmed`. Ele bloqueia pedido/solicitação, preserva arquivos existentes, registra responsável e auditoria e sincroniza a exigência base/assinada da procuração ou declaração. Não cria upload fictício. Os eventos `DOCUMENT_EXTERNAL_RECEIVED` e `DOCUMENT_EXTERNAL_APPROVED` identificam expressamente a origem.

## Roteiro de homologação em staging/TEST

1. Abrir `/admin/servicos-solicitados`, pesquisar `OS-2026-000029` e conferir identidade, origem, parceiro, representante e snapshots antes de qualquer alteração.
2. Abrir o pedido `112a6c5e-8117-42e3-a8c5-ac83a46f5c4d`. Conferir abas, navegação por teclado e layout desktop/mobile.
3. Revisar documentos, versões, assinatura, OCR e geração existentes. Testar recebimento externo em um pedido fictício e conferir eventos/auditoria e contadores.
4. Editar ficha em teste, preservar dados de outros grupos e conferir a detecção de edição concorrente. Documentos históricos permanecem intactos.
5. Comparar financeiro com valores persistidos e comprovantes TEST. Campos sem confirmação do intermediador ficam não informados; o contratado nunca substitui o pago.
6. Antes de concluir um pedido fictício, aprovar requisitos recebidos pela plataforma ou por fora dela e encerrar tarefas. Conferir crédito único do representante elegível e parceiro, conforme modalidade, ambiente e snapshot.
7. Repetir a conclusão e verificar ausência de duplicação. Em pagamento líquido, conferir que os honorários retidos externamente não entram na carteira. Em link integral, conferir o crédito efetivo no ledger.

## Evidências e limitações

Suíte direcionada cumulativa: **103 testes únicos em 13 arquivos**, executados em processos com um worker e sem paralelismo entre arquivos. Reexecuções dos mesmos testes não entram novamente na contagem.

| Arquivo | Testes |
| --- | ---: |
| server/admin-order-completion.test.js | 23 |
| server/orders-reconciliation.test.js | 7 |
| server/wallet.test.js | 8 |
| server/orders-router.test.js | 6 |
| server/orders-payment-router.test.js | 3 |
| server/orders-webhook-router.test.js | 4 |
| server/order-documents.test.js | 12 |
| server/operational-documents.test.js | 10 |
| server/document-generation.test.js | 19 |
| server/document-template-roundtrip.test.js | 2 |
| src/orders/AdminOrderManagement.test.tsx | 4 |
| src/auth/admin-query-contracts.test.ts | 3 |
| src/orders/statuses.test.ts | 2 |

Lint, typecheck, branding guard, build, sintaxe Node.js e `git diff --check` fazem parte da validação final. O build mantém o aviso conhecido de chunks grandes; o teste PDF.js mantém aviso de fonte da matriz oficial.

- Testes de endpoint, autorização, repetição, concorrência serializada, rollback, comissão por snapshot, pagamento líquido/link integral e recebimento externo usam banco/provedor simulados e o ledger real do código.
- A simulação de lock/transação não comprova concorrência em MariaDB real; isso depende da homologação na Hostinger. Não houve SQL remoto, pagamento, saque, consulta paga ou alteração de pedido remoto.
- As validações preservam o gerador documental e seu teste de round-trip/baseline. Todas as pendências anteriores, incluindo financeiras da 0.10.4, continuam abertas até confirmação do proprietário.
- A amostra visual local em `docs/homologacao/0.14.11/admin-order-fixture.html` contém somente dados fictícios e respostas simuladas. Não usa banco ou documentos privados; não é uma rota de produção.
- Capturas reais do Chrome headless: `admin-desktop.png` (1440 × 1100) e `admin-mobile.png` (390 × 1000). A medição via protocolo do navegador confirmou viewport de 390 px e documento de 390 px, sem overflow horizontal. O fixture comprova composição local, não operação autenticada no servidor.
- Reprodução: iniciar Vite na porta 5174 e executar `node --experimental-websocket docs/homologacao/0.14.11/capture.mjs` no Node 20. O script usa perfil temporário e somente a amostra fictícia local.
