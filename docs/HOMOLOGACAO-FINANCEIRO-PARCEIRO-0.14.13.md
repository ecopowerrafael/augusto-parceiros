# 0.14.13 — demonstrativo financeiro do parceiro

Base: `1403abead93d9774f213a56d356b36f8a69fce75`. Branch: `feature/0-14-13-partner-financial-dashboard`. Versão sincronizada em package, lockfile e manifest. Entrega somente na branch, sem merge/deploy.

## Evidência fornecida pelo proprietário

O proprietário confirmou em TEST o crédito em carteira quando o cliente paga pelo link, a retenção externa sem duplicação no pagamento líquido e a comissão do representante após conclusão. Esta homologação é do proprietário, anterior ao demonstrativo; o agente não executou pagamentos, saques ou conclusão de pedidos remotos.

## Projeção e critérios

- `/parceiro` e `/parceiro/carteira` usam `PartnerFinancialDashboard` e `GET /api/wallet/report`.
- Ganhos em carteira: soma de `COMMISSION_CREDIT` e `COMMISSION_REVERSAL` efetivamente registrados no ledger, pela data do lançamento. A fonte é o crédito confirmado pelo fluxo existente, nunca a expectativa do orçamento. Reversões pendentes, com lançamento zero, são identificadas no histórico e continuam dependentes do ajuste administrativo existente; não se inventa débito nem se altera saldo.
- Ganhos externos: `order_external_settlements` com `EXTERNAL_SETTLED`, empresa correspondente, pedido pago/não cancelado e modalidade `PARTNER_NET_PAYMENT`. Valor/data são os da liquidação persistida. `EXTERNAL_REVIEW_REQUIRED` permanece visível no histórico e é excluído dos ganhos. Não cria crédito na carteira.
- Ganhos totais: carteira líquida de estornos registrados + externos elegíveis. Saques/reservas não entram nessa soma. O extrato contábil continua separado pelo filtro de tipo.
- Saldo disponível atual: `available_cents - reserved_cents`, sem incluir recebimentos externos; nunca depende do período selecionado. Reservas e saques pagos vêm das estruturas existentes.
- Honorários a receber: pedidos pagos, não encerrados, contratados no período e ainda sem crédito/liquidação, usando o snapshot do pedido e o snapshot legado de comissão. Não consulta comissão ou preço atual.
- Serviços contratados/concluídos são contagens dos pedidos contratados no período; a legenda deixa explícito esse universo. Ticket médio = ganhos líquidos divididos pelos pedidos distintos com recebimento positivo no período; se não houver denominador, apresenta zero.
- Datas de períodos são dias de America/Sao_Paulo, início inclusivo/fim exclusivo. Registros da aplicação são posteriores à extinção do horário de verão; limites UTC usam 03:00 e agrupamento mensal usa UTC−3. Datas personalizadas aceitas entre 2020 e 2099. O gráfico limita a apresentação aos 240 meses mais recentes; os totais e histórico paginado não têm esse limite.
- `CLIENT_CHECKOUT` e `PARTNER_CUSTOMER_PAYMENT_LINK` aparecem por seus créditos existentes; `PARTNER_NET_PAYMENT` aparece por sua liquidação externa. Não há migração, recuperação de crédito ou movimentação durante a consulta.
- Histórico com dez eventos por página, ordenação por data/id e tipos honorários, ledger, saques ou todos. Reserva e desfecho do saque são eventos distintos; `WITHDRAWAL_PAID` do ledger não é repetido na visão unificada. Na visão contábil, o lançamento original é preservado.

## Autorização e desempenho

Sessão PARTNER, conta ativa e vínculo OWNER/COLLABORATOR com empresa ACTIVE. É a permissão existente da carteira; não há permissão financeira granular na estrutura atual. Parâmetros de empresa/ambiente enviados pelo navegador não concedem acesso. Fontes filtram empresa, beneficiário e ambiente TEST/PRODUCTION; a resposta seleciona somente propriedades comerciais permitidas, sem comissões internas ou snapshots brutos.

Nove consultas de leitura por resposta, dentro da transação existente para visão consistente, independentemente da quantidade de linhas. Agregações e paginação no banco, sem N+1 nem download do histórico completo. Pagamentos são consultados por subconsulta escalar determinística, evitando multiplicar liquidações por tentativas de pagamento.

## Validação executada

116 testes únicos em nove arquivos, cumulativamente, com um worker e sem paralelismo entre arquivos:

| Arquivo | Aprovados |
| --- | ---: |
| `server/partner-financial-reporting.test.js` | 37 |
| `src/wallet/PartnerFinancialDashboard.test.tsx` | 12 |
| `server/admin-order-completion.test.js` | 33 |
| `server/orders-router.test.js` | 6 |
| `server/orders-reconciliation.test.js` | 7 |
| `server/wallet.test.js` | 8 |
| `server/representatives.test.js` | 3 |
| `src/auth/MobileApp.test.tsx` | 5 |
| `src/error-messages.test.ts` | 5 |

Cobertura direcionada: R$ 160 + R$ 160 = R$ 320, saldo sacável de R$ 160 antes de reservas; três modalidades, ganho versus expectativa, reversões, revisão externa, reservas/saques, períodos/fuso, paginação, parâmetros SQL, ausência de escrita, autorização/escopo da empresa, collaborator, erro sem fallback fictício, submissão de saque simulada, preservação dos campos na falha e proteção contra resposta antiga de filtro.

Lint, typecheck, branding guard, build, sintaxe Node.js e diff-check aprovados. O build preserva o aviso conhecido de chunks maiores que 500 kB. A suíte completa não foi repetida.

## Capturas e reprodução

Chrome real em 1440×1100 e 390×1000, dashboard e carteira. Sem overflow horizontal; inspeção das capturas completas inclui indicadores, gráficos, histórico e formulário compacto. A barra inferior fixa aparece sobre a posição inicial da captura longa; no navegador acompanha o viewport.

- [Dashboard desktop](homologacao/0.14.13/partner-desktop.png), [mobile](homologacao/0.14.13/partner-mobile.png).
- [Dashboard completo](homologacao/0.14.13/partner-desktop-full.png).
- [Carteira desktop](homologacao/0.14.13/partner-wallet-desktop.png), [mobile completa](homologacao/0.14.13/partner-wallet-mobile-full.png).
- Dimensões medidas: `docs/homologacao/0.14.13/viewport-checks.json`.

Reprodução exclusivamente local: iniciar Vite em `127.0.0.1:5174`, abrir `/docs/homologacao/0.14.13/partner-financial-fixture.html` e adicionar `?view=wallet` para carteira. O fixture importa os componentes reais e substitui apenas HTTP por dados fictícios, sem banco ou provedores. Capturar com `node --experimental-websocket docs/homologacao/0.14.13/capture.mjs`, com Chrome instalado.

## Limitações e homologação pendente

Não há MariaDB local disponível; as agregações SQL foram verificadas por contratos e resultados simulados, não executadas em MariaDB real. As capturas comprovam a interface local com fixtures, não a integração autenticada da Hostinger. Permanecem pendentes execução do novo demonstrativo no banco real, conferência de seu plano de consultas/volume e aprovação visual/funcional pelo proprietário. As pendências anteriores não são encerradas por esta entrega.

Na homologação TEST, acessar `/parceiro`, comparar os dois recebimentos existentes, trocar períodos e confirmar que o saldo atual não muda; em `/parceiro/carteira`, alternar honorários/extrato/saques. Confirmar que tentativas repetidas de pagamento não duplicam os registros, que estornos usam os lançamentos existentes e que outra empresa não tem acesso. Não realizar novo pagamento para conferir os registros anteriores.

Não foram executados SQL remoto, migrations, pagamentos, saques ou deploy. Nenhuma regra de crédito, liquidação, comissão, checkout, máquina de estados, documento ou OCR foi alterada. Nove SQLs e três PDFs locais protegidos permanecem fora do commit.
