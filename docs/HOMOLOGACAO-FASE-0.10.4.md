# Homologação pendente — versão 0.10.4

Esta pendência permanece aberta durante o desenvolvimento da versão 0.10.5.

Referências:

- Commit de referência: `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`.
- Implementação: `3e1f76fc52fd284dda589f431d9642620987650f`.
- Rollback: `rollback-before-0.10.4`.
- Migrations 023 e 024: importadas e verificadas manualmente pelo proprietário; não reexecutar.

## Pendências financeiras e comerciais

- Confirmar crédito de comissão por orçamento criado pelo parceiro.
- Confirmar crédito por indicação.
- Confirmar `FULL_HONORARIUM`, percentuais e valores fixos.
- Confirmar preservação do beneficiário após contratação.
- Confirmar idempotência da conclusão do pedido.
- Conferir consistência entre saldo e extrato.
- Conferir segregação TEST/PRODUCTION e bloqueio de saques TEST.
- Testar estornos e contestações.
- Testar proteção comercial de 15 dias entre dispositivos e contas.
- Conferir prioridade de orçamentos criados diretamente pelo parceiro.
- Realizar homologação visual e funcional online.

A versão 0.10.4 não deve ser declarada integralmente homologada nem liberada comercialmente para comissionamento em produção até a conclusão desses testes. A retomada deve utilizar o commit de referência, sem rollback automático da `main`.
