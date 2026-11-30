# Homologação da Fase 7 — contratação, pedidos e pagamentos

Versão da branch: `0.9.2`  
Branch: `feature/0-9-2-contratacao-pagamentos`

Este roteiro é para o ambiente de homologação da Hostinger. Não executar cobranças reais, não habilitar produção no Mercado Pago e não utilizar dados reais de clientes.

## 1. Banco de dados

No phpMyAdmin, com o banco `u891593158_doc` selecionado, executar nesta ordem:

1. `database/updates/017_orders_payments_precheck.sql`
2. `database/updates/017_orders_payments.sql`
3. `database/updates/017_orders_payments_verify.sql`

O precheck é somente leitura. Interromper se houver dependência ausente ou inconsistência. O verify deve confirmar o registro único da Migration 017, as tabelas `order_sequences`, `service_orders`, `order_events`, `order_payments` e `payment_events`, além das configurações de pagamento.

Não executar migrations anteriores, não repetir uma Migration 017 já registrada e não usar SQL destrutivo.

## 2. Configuração inicial

No painel administrativo:

- Acessar `Administração → Integrações e APIs → SMTP`.
- Informar servidor, porta, TLS, usuário, remetente e nome do remetente.
- Salvar e usar `Testar envio` somente para um endereço autorizado.
- Confirmar que a senha não aparece na tela, na resposta HTTP ou nos logs.

Na configuração do Mercado Pago:

- Manter ambiente `TEST`.
- Habilitar somente após a Migration 017 e a conferência das credenciais de teste.
- Habilitar `PIX` e/ou `CARD` conforme as credenciais disponíveis.
- Nunca inserir Access Token ou segredo de webhook em código, documentação ou chamado.

## 3. Recuperação de orçamento

1. Criar um orçamento público com dados fictícios.
2. Conferir número comercial, valor, emissão, validade e link de recuperação.
3. Abrir o link em janela anônima e confirmar que somente dados autorizados são exibidos.
4. Cadastrar ou acessar uma conta de cliente ativa.
5. Confirmar que o sistema apresenta a tela `Vincular orçamento à minha conta`.
6. Tentar continuar sem marcar a confirmação e confirmar o bloqueio.
7. Marcar a confirmação e verificar o orçamento em `Meus orçamentos`.
8. Repetir a tentativa com outro cliente e confirmar que a vinculação é recusada.

## 4. Contratação

1. Abrir diretamente o orçamento autenticado pelo seu ID.
2. Conferir serviço, veículo, valor, documentos e validade originais.
3. Tentar contratar sem aceitar as condições.
4. Aceitar explicitamente as condições e continuar.
5. Confirmar a criação de um único pedido com status operacional `AWAITING_PAYMENT` e financeiro `PENDING`.
6. Repetir o clique ou atualizar a página e confirmar que o pedido não é duplicado.
7. Conferir o pedido no painel `Administração → Serviços solicitados`, incluindo histórico e identificação do cliente.

## 5. Pagamento em teste

1. Abrir o pedido pela área do cliente.
2. Iniciar um Pix de teste e conferir o valor persistido do pedido.
3. Repetir a mesma tentativa com a mesma chave de idempotência e confirmar o reaproveitamento.
4. Testar cartão somente com tokenização do SDK oficial; nunca enviar número ou CVV ao backend.
5. Enviar um webhook de teste com assinatura inválida e confirmar HTTP 401.
6. Reenviar o mesmo evento válido e confirmar tratamento idempotente.
7. Confirmar que o pedido só muda para `PAID` após consulta autenticada ao provedor, com referência, moeda e valor correspondentes.
8. Testar rejeição, expiração e divergência sem marcar pagamento como recebido.

## 6. Endpoints de conferência

- `/api/health`
- `/api/runtime-config`
- `/manifest.json`
- `/api/budgets/public/:token`
- `/api/budgets/pending/:token`
- `/api/orders/:id`
- `/api/orders/webhooks/mercado-pago`

Confirmar `APP_ENV=staging`, `ALLOW_INDEXING=false`, `X-Robots-Tag: noindex, nofollow`, cookies seguros e headers de segurança.

## 7. Critérios de aprovação

- Nenhum orçamento ou pedido duplicado.
- Nenhum valor recebido do frontend substitui o valor persistido.
- Nenhuma comissão ou dado administrativo aparece na recuperação pública.
- Cliente e parceiro só acessam registros autorizados.
- Webhooks inválidos, duplicados ou divergentes não confirmam pagamento.
- Nenhuma chamada real à Simples API é necessária nesta fase.
- Nenhuma cobrança real do Mercado Pago é criada durante a homologação.

Registrar data, conta fictícia utilizada, resultado de cada cenário e eventuais IDs técnicos sem incluir tokens, credenciais ou dados pessoais.
