# Arquitetura

## 0.17.0 — comunicação assíncrona

A comunicação reutiliza o shell SaaS e mantém consentimento por usuário. notification-events.js projeta fontes transacionais persistidas em fila própria. Deduplicação e fan-out são transacionais. notification-worker.js mantém leases e tentativas. SMTP usa integrations/smtp.js. Web Push restringe destinos no agente HTTPS. Ver 0.17.0-notifications.md.

## 0.14.13 — projeção financeira compartilhada do parceiro

`server/partner-financial-reporting.js` é somente leitura e usa a transação existente para obter uma visão consistente de carteira, agregações e histórico. A empresa vem de `company_members`, nunca do parâmetro do cliente; cada fonte possui escopo de empresa e ambiente e exclui beneficiários representantes. Não cria ledger, liquidações, carteiras ou regras de remuneração paralelas.

`PartnerFinancialDashboard` atende `/parceiro` e `/parceiro/carteira`, com o mesmo contrato de indicadores e filtros. O extrato usa projeções de fontes existentes, paginação no servidor e identificação de origem. Reservas/saques não entram na soma de ganhos. Ver `HOMOLOGACAO-FINANCEIRO-PARCEIRO-0.14.13.md` para semântica das datas e ressalvas.

# 0.14.7 — calibração PDF_FORM e assinatura Gov.br

- Novas calibrações de `PDF_FORM` persistem `baseline` normalizado em origem superior, enquanto campos antigos sem baseline seguem uma conversão legada explícita. O gerador usa as dimensões reais da página, métricas da fonte e ajuste de texto antes de desenhar; versões publicadas não são reescritas automaticamente.
- O editor administrativo compartilha a mesma geometria normalizada do gerador, oferece zoom, fonte, alinhamento, ajuste fino, redimensionamento e alerta de sobreposição. A prévia definitiva continua sendo produzida pelo endpoint do gerador, não por uma camada visual paralela.
- Os cards de procuração e declaração reutilizam o componente documental compartilhado e o asset `public/assets/assinar-govbr.png`; somente a apresentação do CTA mudou, mantendo o destino `https://assinador.iti.br/`.

## 0.14.6 — ficha operacional compartilhada e edição documental

`ClientOrderAddressPanel` e `OperationalDocumentsClientPanel` compõem uma jornada única para CLIENT, PARTNER e colaboradores autorizados. O endereço é uma ficha operacional canônica: a primeira etapa consulta somente o CEP, a segunda permite revisar todos os campos e o backend persiste a confirmação em `service_order_operational_data` com `source_metadata_json`, `updated_by` e auditoria. O painel documental recebe uma atualização explícita após o salvamento, sem duplicar estado de endereço.

`server/document-generation-routes.js` grava os campos confirmados antes de gerar a procuração ou a declaração, preserva fontes anteriores e reutiliza a solicitação de assinatura pendente. Uma nova geração só cria nova versão quando os valores mudam; `document_generation_records` e os arquivos privados preservam o histórico. O envio de documento assinado bloqueia nova edição pelo fluxo do cliente/parceiro. `checkDocumentEligibility` aplica a mesma verificação de consistência material aos dois documentos e devolve os conflitos para revisão administrativa.

## 0.14.5 — jornada documental compartilhada por dependências

`server/operational-documents.js` concentra a política `operationalDocumentJourney`, separando exigência persistida, etapa liberada, pendência executável e conclusão. As rotas de acompanhamento e geração consultam essa mesma política; o frontend não libera uma etapa apenas por ocultação visual.

`OperationalDocumentsClientPanel` é o componente compartilhado de CLIENT, PARTNER e colaboradores autorizados. `CLIENT_CHECKOUT`, `PARTNER_CUSTOMER_PAYMENT_LINK` e `PARTNER_NET_PAYMENT` percorrem as mesmas dependências; somente autorização, navegação e linguagem distinguem os perfis. CRLV e identificação liberam a procuração, e CRLV, identificação e ECV liberam a declaração. `ENGINE_INVOICE` permanece imediato quando a condição contratada exigir. Exigências futuras continuam persistidas no checklist, sem inflar o contador de ações disponíveis.

## 0.11.6 — automação documental sem nova estrutura

A procuração reutiliza `service_order_document_requests`, `service_order_documents`, `document_templates`, `document_representatives`, `document_generation_records`, eventos, auditoria e `service_order_tasks`. A reconciliação ocorre ao consultar o pedido e é idempotente; não há executor de migration no startup. O detalhe administrativo dedicado apenas organiza os painéis existentes em guias, preservando a autoridade do backend.

## 0.10.11 — SMTP e armazenamento privado

SMTP usa `server/integrations/smtp.js` como fonte única de configuração efetiva, credenciais criptografadas ou variáveis de ambiente, modo SSL/TLS ou STARTTLS e classificação sanitizada de falhas. O painel administrativo nunca recebe o segredo completo.

Documentos de pedidos usam `PRIVATE_DOCUMENTS_DIR` através de `server/private-storage.js`. A chave persistida é relativa, o caminho físico é validado contra traversal e pastas públicas, o diretório é criado com permissão restrita e o acesso ocorre somente por endpoints autenticados/autorizados.

## 0.10.11 — regras de modificações

`server/modification-details.js` mantém o catálogo de regras específicas e a função `assessModificationRule`, enquanto `server/service-config.js` continua como autoridade de validação e cálculo. O catálogo persistido em `vehicle_modifications` mantém status, escopos, documentos e `legal_status`; metadados da regra não substituem essa configuração. O frontend recebe a definição estruturada e não decide permissões, preços ou homologação. Modalidades sem enquadramento seguro permanecem em `MANUAL_REVIEW`.

## 0.10.6 — carregamento por rota

`src/App.tsx` mantém o roteamento existente, mas importa autenticação, páginas comerciais, pedidos, orçamento, documentos e formulários operacionais por `React.lazy`. O backend, as permissões e os contratos HTTP não mudam: code splitting é uma otimização de carregamento, não uma fronteira de segurança. `Suspense` apresenta um estado breve e acessível enquanto o chunk é baixado. O gerador de PDF/QR continua isolado nos módulos funcionais que já os utilizam.

## Fase 7 — pedidos e pagamentos

`server/orders.js` converte um orçamento `AVAILABLE` em `service_orders` dentro de uma transação, bloqueando o orçamento por ID e reutilizando pedido existente em repetições. O pedido conserva snapshots técnicos, financeiros e de comissão; `order_events`, `order_payments` e `payment_events` formam o histórico persistente.

A vinculação de orçamento público a uma conta exige confirmação explícita em tela; login ou cadastro não reivindicam o orçamento silenciosamente. O cliente autenticado consulta o orçamento por ID e só prossegue para contratação após a vinculação autorizada.

`server/integrations/mercado-pago.js` concentra assinatura de webhook, montagem de payload, consulta autenticada do pedido e resolução de credenciais. O adapter não armazena cartão bruto e não realiza chamadas externas durante os testes. A confirmação financeira só ocorre após conferência de referência, ambiente e valor; a entrega real permanece pendente de homologação.

## Fase 3.21 — configuração administrativa híbrida

`server/commercial-config.js` concentra a leitura dos serviços comerciais, diagnóstico dos pré-requisitos e preparação idempotente de `OTHER_MODIFICATIONS`. A nova rota administrativa exige sessão de administrador, conta ativa e CSRF; sua operação de preparação usa transação, reutiliza `billing_items` existentes e cria somente serviço/versão DRAFT quando necessário. Não há fallback de preços em código.

`CommercialServicesPage` é a interface simplificada para status, versão, disponibilidade, cobranças e pendências. O `ServiceBuilder` continua em `/admin/configuracao-servicos` por compatibilidade, mas foi retirado da navegação principal. A publicação de versões híbridas valida requisitos comerciais no backend e não depende do carregamento de campos no-code; os fluxos `MOTOR_V1`, `SUSPENSION_V1` e `MODIFICATIONS_V1` permanecem preservados.

## Fase 3.20 — fluxo independente de modificações

O serviço `MODIFICATIONS_V1` é um fluxo operacional React/Express independente que consulta o catálogo persistido em `vehicle_modifications`. `src/suspension/ModificationList.tsx` é o componente compartilhado de cartões, seleção, descrição, conformidade, adição e remoção; ele não contém catálogo comercial fixo. `server/modifications-flow.js` reutiliza normalização de placa, avaliação, catálogo e resultado existentes. Se não houver cobrança persistida para o serviço, o resultado não inventa valores; itens sem confirmação técnica permanecem em análise manual.

O fluxo de suspensão continua usando `SUSPENSION_V1` e o motor continua usando `MOTOR_V1`. O novo serviço não exige migration: ele usa estruturas já existentes. Uma alteração futura de exigências legais deve primeiro atualizar a matriz e só depois, se houver configuração persistente necessária, ser avaliada como mudança de schema.

## Estado atual — Fase 3.2

Monorepo simples, um único deploy Node.js. O build do Vite gera o frontend estático e o Express serve `dist` no mesmo domínio, com fallback para SPA. A API REST da Fase 2 está no mesmo processo e usa MySQL via `mysql2`.

O módulo `server/config.js` centraliza `NODE_ENV`, `APP_ENV`, `ALLOW_INDEXING`, `APP_DEBUG`, porta e versão. `server/auth.js` concentra contratos Zod, hash de senha, sessão, CSRF, rate limit e auditoria. Rotas autenticadas exigem banco; o site público continua inicializando sem `DATABASE_URL`.

## Metodologia de ambientes

O computador local é usado para edição, lint, testes unitários e build. A Hostinger Node.js Web App é o ambiente de teste funcional real, recebendo a branch `main`. O ciclo é: implementar → validar localmente → commit → push → deploy Hostinger → testar por HTTP → corrigir → registrar. A inspeção visual é manual quando a automação do navegador não estiver disponível.

## Direção futura

### Fundação híbrida — Fase 3.18

O serviço de regularização de motor é o primeiro fluxo migrado para componentes React específicos e regras técnicas versionadas em `server/motor-flow.js`. O contrato `MOTOR_V1` define campos, opções e versão das regras sem depender de `service_form_sections`, `service_form_fields` ou `service_field_options` para renderização operacional. O backend continua carregando preços e permissões do banco e é a autoridade do resultado.

O fluxo declarativo permanece como compatibilidade e rollback. Suspensão e demais serviços não foram migrados nesta fase. Não há feature flag complexa: o roteamento explícito `/api/admin/motor` e `/api/partner/motor` seleciona o novo fluxo, enquanto as demais rotas continuam no pipeline declarativo.

### Estrutura operacional — Fase 3.15

O painel mantém o construtor e o simulador declarativo no contexto administrativo. Rotas operacionais são orientadas pelo código persistido do serviço e reutilizam `DeclarativeSimulationPage`, `ServiceFieldRenderer`, `ServiceResultView` e o gerador único de PDF. Serviços sem configuração adequada exibem estado de desenvolvimento, sem simular disponibilidade comercial. A autorização continua sendo feita no servidor por sessão, perfil, aprovação e empresa; o menu não é mecanismo de segurança.

Migrations SQL versionadas foram escolhidas para reduzir dependência de binários no ambiente compartilhado. Prisma não é necessário. O modelo no-code separa `services` de `service_versions`; formulário, cobranças, regras, documentos e mensagens apontam para a versão. O avaliador em `server/service-config.js` aceita somente operadores e ações enumerados, não usa `eval`, SQL do usuário ou scripts configuráveis. Na Fase 3.7, normalizadores reutilizáveis convertem combustível, placas e cilindradas antes do cálculo; o frontend não é autoridade para totais ou viabilidade.

`server/services.js` concentra a API administrativa com autorização de administrador, CSRF, validação Zod, transações e auditoria. A interface `ServiceBuilder` é genérica: os campos do simulador são renderizados pelas linhas do banco, não por componentes de cadastro de motor. Fontes externas são apenas registros de adaptadores permitidos; a Simples API real continua fora da fase.

Versões são rascunhos até publicação posterior. O serviço inicial de cadastro de motor é semeado como `DRAFT`, com campos e cobranças informados pelo proprietário. A duplicação de serviço copia a configuração da versão para um novo serviço e cria nova versão rascunho.

## Limites da infraestrutura

Hostinger Web Apps suporta Node 18/20/22/24, React/Vite/Express, variáveis de ambiente, deploy via GitHub e MySQL. A hospedagem compartilhada encerra requisições em 120 segundos e não oferece workers permanentes ou WebSockets de entrada; tarefas assíncronas futuras devem usar cron ou serem reavaliadas para VPS.
# Fase 3.5

A área administrativa usa rotas independentes sobre o mesmo shell autenticado. A aprovação de parceiro é uma transação única que bloqueia a empresa, sincroniza os usuários membros e registra auditoria. Falhas retornam request ID e são observáveis somente nos logs privados.
# Fase 3.19 — fronteira híbrida da suspensão

`SUSPENSION_V1` possui formulário e avaliador próprios em `src/suspension` e `server/suspension-flow.js`. O fluxo consulta no banco apenas catálogo, vínculos e preços comerciais; perguntas, opções, condições e semântica técnica ficam em uma única definição versionada no código. O `MOTOR_V1` não é alterado. O simulador declarativo legado continua disponível para rollback e serviços ainda não migrados.

Os endpoints operacionais rejeitam `fixtureContext` enviado pelo cliente. Parceiros usam somente a versão publicada e cobranças não ativas são ignoradas; administradores usam a configuração mais recente do ambiente de homologação.
# Fase 5.1 — superfície pública e contrato de integração

As simulações públicas usam rotas backend próprias para selecionar apenas serviços ativos, disponíveis ao cliente e com versão publicada. O cálculo continua no avaliador existente; a camada pública não persiste orçamento, pedido, pagamento ou comissão e rejeita `fixtureContext` enviado pelo cliente. `MOTOR_V1`, `SUSPENSION_V1` e `MODIFICATIONS_V1` reutilizam seus formulários operacionais próprios, com limites persistidos para simulações públicas.

O contrato oficial da Simples API está em `docs/simples-api-openapi.json`. O adaptador armazena somente dados técnicos normalizados, opções de potência e procedência; credenciais continuam no backend e a flag de integração permanece desabilitada.
# Fase 6.2 — camada de orçamentos

Os formulários públicos continuam usando os avaliadores existentes. O endpoint `POST /api/budgets/public` carrega a versão publicada, reavalia as respostas no backend, gera o número concorrente e salva o snapshot. `GET /api/budgets/public/:token` expõe somente a visão comercial autorizada; a vinculação após login usa `POST /api/budgets/:token/claim` com sessão e CSRF.

As áreas autenticadas usam `GET /api/budgets` com filtros derivados do perfil: administrador vê todos, cliente apenas seus registros e parceiro apenas registros da empresa vinculada. Nenhum filtro é aceito do frontend para ampliar escopo.
# Central de consultas 0.10.7

O catálogo de consultas é persistido em `consultation_catalog` e `consultation_uf_prices`, com autoridade no backend. A interface autenticada carrega as telas sob demanda dentro do módulo de autenticação; o catálogo não entra no bundle inicial da home. A etapa usa atendimento manual pelo suporte e não cria pedidos, comissões, carteiras, pagamentos ou integrações externas.
A administração usa a mesma fonte persistida para campos, obrigatoriedade, preços, desconto, ordem, destaque e status. O CRLV mantém seus preços por UF em `consultation_uf_prices`; a camada pública consulta as UFs com placeholders individuais, sem assumir a primeira linha como preço do serviço.
