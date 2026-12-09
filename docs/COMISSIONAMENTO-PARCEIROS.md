# Comissionamento de parceiros

## Estado

A Fase 3.5 implementa o modelo genérico de comissão, mas o modelo inicial instalado é `NONE`: nenhum valor comercial é calculado ou publicado. A API nunca deve confiar em valores enviados pelo frontend.

## Modelos previstos

`NONE`, `SERVICE_PERCENTAGE`, `HONORARIUM_PERCENTAGE`, `FULL_HONORARIUM` e `FIXED_AMOUNT`. Os valores são calculados em centavos no backend e os itens elegíveis dependem de classificação semântica (`charge_nature = HONORARY` e `is_public_fee`), não do nome do serviço. Sem override individual, aplica-se a configuração global; `NONE` é uma escolha explícita de desativação.

Alterações de honorários não alteram percentuais ou políticas. A simulação administrativa usa o avaliador real e distingue valor de referência de crédito devido; pedidos e comissões anteriores permanecem imutáveis.

## Banco

O proprietário importou `migrations/004_partner_commissions.sql` manualmente pelo phpMyAdmin no banco `u891593158_doc`. O verify confirmou as duas tabelas, registro da migration, configuração `NONE` e zero overrides inválidos. Não importe novamente.

## Snapshot e indicações — Fase 0.10.4

Orçamentos novos persistem o modelo, a configuração, o beneficiário, a origem comercial, os totais elegíveis e `commissionCents` calculado em centavos. O cálculo exclui taxas públicas por `is_public_fee`/`charge_nature`, sem confiar no frontend ou em descrições.

A atribuição por indicação é persistida separadamente na Migration 023. O código do parceiro é único, não contém PII e a proteção comercial dura 15 dias. Dentro do prazo, outro acesso não substitui a indicação; repetição do mesmo link não renova o prazo. Depois do prazo, um retorno direto mantém a atribuição anterior até que uma nova indicação válida a substitua. A tabela `referral_events` registra acessos válidos e retidos para auditoria e filtros de período, sem armazenar PII ou fingerprinting invasivo. A carteira permanece a autoridade para comissão efetivamente creditada.

O painel do parceiro consulta `/api/partner/referrals?from=AAAA-MM-DD&to=AAAA-MM-DD` e exibe somente contagens e valores derivados de `referral_events`, `referral_attributions`, `budgets`, `service_orders` e `wallet_ledger`. A desabilitação administrativa altera apenas novos acessos; não apaga histórico nem altera orçamentos, pedidos ou créditos existentes.

## Homologação

Use os casos unitários em `server/commissions.test.js`. Antes de ativar qualquer modelo, valide no ambiente real a leitura da configuração, a persistência do override e a auditoria administrativa.

## Segregação financeira por ambiente

A carteira de homologação usa o ambiente `TEST`. Créditos TEST podem ser conferidos no extrato e usados para solicitar saques simulados, mas nunca geram pagamento bancário, saque real ou tratamento como dinheiro real. A Migration 024 está instalada e verificada pelo proprietário, com `partner_wallet_balances` por empresa/ambiente e `financial_environment` no ledger e nos saques.
