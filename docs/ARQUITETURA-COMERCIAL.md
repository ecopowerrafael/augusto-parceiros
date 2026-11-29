# Arquitetura comercial pública

## Fase 6.1 — versão 0.8.0

A experiência comercial pública usa `CommercialServicesPage`, `CommercialServicePage` e `PartnerCommercialPage` em `src/commercial/CommercialPages.tsx`. O catálogo exibido é consultado em `/api/services/catalog`, que retorna somente serviços ativos, publicados e disponíveis ao cliente.

As páginas comerciais não duplicam `MotorForm`, `SuspensionForm`, `ModificationsForm`, `ServiceResultView` ou o gerador de PDF. As rotas de orçamento continuam usando os formulários operacionais compartilhados, com apresentação pública orientativa e sem login obrigatório para iniciar a análise.

Nenhum orçamento, pedido ou pagamento é persistido nesta fase. Valores, regras, documentos e disponibilidade continuam sob autoridade do backend e das configurações publicadas. Quando o serviço não está disponível no catálogo público, a interface oferece atendimento especializado pelo WhatsApp, sem criar botão quebrado ou preço fictício.

O modo comercial do resultado é inferido nas rotas `/orcamento/*`; o modo legado de simulação permanece em painéis e construtor. O PDF real continua sendo gerado por `src/simulator/document.ts`, com a marca oficial e os valores retornados pelo backend.

As classes CSS públicas usam o prefixo `commercial-` para evitar regressões nos painéis autenticados. A integração Simples API, persistência financeira, checkout e analytics não fazem parte desta fase.
