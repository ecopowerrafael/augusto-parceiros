# Roadmap

## 0.13.0 — revisão de integridade antes da Migration 034

A contratação pelo parceiro permanece em homologação na branch `feature/0-13-0-partner-order-checkout`. Os scripts da Migration 034 foram revisados para MariaDB, instalação parcial segura sem exclusão de dados, verificação nominal de cinco FKs e composição dos três índices únicos. Honorárias externas permanecem fora da carteira/ledger, com revisão em cancelamento, estorno ou chargeback; a comissão do representante continua condicionada a `COMPLETED`. Nenhuma importação remota ou pagamento real foi executado.

## 0.12.0 — representantes comerciais

Versão publicada na `main` a partir da branch `feature/0-12-0-commercial-representatives`. Representantes possuem cadastro pendente, aprovação administrativa, código de referência, vínculo ativo com empresas parceiras e painel próprio. A comissão inicial é R$ 75,00 por serviço elegível concluído, com snapshot no orçamento/pedido; o crédito usa as carteiras e o ledger existentes, somente em `COMPLETED`, com idempotência por pedido e beneficiário. A Migration 033 foi instalada e validada manualmente pelo proprietário na Hostinger; não reexecutar. Homologação funcional e financeira permanece em ambiente TEST.

## 0.11.4 — automação operacional preparada para homologação

Central operacional com tarefas derivadas de pedidos, documentos, assinaturas, vistorias, autorizações/CSV, revisão técnica e conclusão; notificações internas idempotentes, filtros por prioridade/serviço/responsável, paginação e indicadores separados por etapa operacional. As condições e documentos exigidos persistidos no workflow são aplicados na sincronização, com encerramento/reabertura idempotentes. A Migration 030 foi importada e validada manualmente na Hostinger, com 12 etapas iniciais e zero duplicidades. A versão 0.11.4 foi integrada na `main`; a homologação funcional/visual e a confirmação HTTP online permanecem pendentes por limitação de resolução de DNS neste ambiente.

## 0.11.3 — automação documental e complementação do painel

Ativar regularizações, pagamentos e suporte no painel do cliente e preparar extração local de dados documentais com revisão humana. A geração automática de procurações e declarações depende de modelos oficiais cadastrados pelo administrador; não gerar documentos oficiais sem esses modelos. OCR local de PDFs mistos, o painel versionado de modelos e a geração PDF efetiva estão implementados; a Migration 029 foi importada e validada manualmente pelo proprietário, e a geração oficial permanece bloqueada sem modelo publicado e dados confirmados.

## 0.11.2 — conclusão da homologação operacional

Refinamento da experiência de cliente, parceiro e administrador: ações diretas nos orçamentos, gestão documental nos detalhes do pedido, acompanhamento consolidado, download privado com extensão correta e visualização controlada. OCR e geração automática de documentos permanecem fora do escopo.

## 0.11.1 — acesso do cliente e parceiro aos pedidos

Correção de homologação para rotas por perfil, ações visíveis na listagem de orçamentos e consolidação do acompanhamento documental. Preservar a Migration 028, staging, noindex e Mercado Pago TEST; OCR e geração automática de documentos permanecem fora do escopo.

## 0.11.0 — central de operações e gestão documental

Branch `feature/0-11-0-operational-center`. Central operacional implementada com solicitações documentais posteriores, envio administrativo, devolução assinada, ficha operacional, autorização por destinatário e notificações com número comercial. A Migration 028 foi importada e validada manualmente na Hostinger; geração automática de documentos e OCR ficam para 0.11.1.

## 0.10.21 — escopos por categoria veicular

Branch `fix/0-10-21-vehicle-category-scopes` em preparação. A matriz persistida passa a contemplar as cinco categorias sem liberar indiscriminadamente todas as modalidades. A Migration 027 foi preparada com precheck, atualização incremental e verify, mas aguarda importação manual; não iniciar a versão 0.11.0.

## 0.10.20 — homologação comercial consolidada

Branch `fix/0-10-20-commercial-homologation` em preparação. Escopo: aviso compartilhado de vistorias fora do orçamento, regras estruturadas de lotação e dispositivos de carga, descrições em português, redirecionamento seguro de combustível para cadastro de motor e revisão das listagens administrativas prioritárias. Não iniciar a próxima etapa antes da homologação prática.

## 0.10.19 — orçamento público e orientações operacionais

- Corrigir a renovação segura de CSRF quando uma sessão válida chega ao orçamento público com token ausente ou desatualizado.
- Diferenciar erros de sessão, CSRF, origem, conta inativa e autorização insuficiente.
- Reutilizar orientações operacionais responsivas nas modalidades que começam pela solicitação de autorização, sem transformar documentos futuros em bloqueios comerciais.

## 0.10.18 — simplificação comercial e operacional das modificações

Branch `fix/0-10-18-modifications-commercial-flow` em preparação. A etapa separa contratação da execução operacional, simplifica GNV/PCD/lotação/dispositivo de carga, integra a alteração de combustível ao cadastro de motor e retira blindagem, potência e cilindrada das novas contratações genéricas. Não criar ou executar migration; aguardar validação final e homologação prática.

## 0.10.17 — catálogo completo de modificações

Branch `feature/0-10-17-complete-modifications` em preparação. A etapa remove a homologação administrativa redundante e consolida os 24 códigos de Outras Modificações, mantendo caminhos automáticos fundamentados e análise individual para exceções. Nenhuma Migration 027 foi criada ou executada; merge e homologação online aguardam revisão do proprietário.

## 0.10.16 — Grupo B: GNV, combustível e blindagem

Branch `feature/0-10-16-gnv-fuel-armor` em preparação. O escopo adiciona campos específicos, avaliação preliminar e homologação administrativa individual para cinco modalidades do catálogo. A Migration 027 foi removida; não iniciar o Grupo C, não integrar na main e não executar SQL remoto nesta etapa.

## 0.10.15 — experiência e e-mails institucionais

Branch `fix/0-10-15-budget-scroll-email-branding` em preparação. O escopo cobre rolagem para resultados, estados de processamento, descrição automática de rodas/pneus e template institucional de recuperação de senha. A branch ainda aguarda validação final e autorização de integração; não iniciar o Grupo B nem a versão 0.11.0.

## 0.10.14 — publicada para homologação

Publicada na `main` pelo commit `3e36c6a557ab3fda1afa7d1c9a4f1895b58d1c57`, com rollback `rollback-before-0.10.14`. Corrige o fluxo de conformidade declarada, recuperação de senha e motivos técnicos de análise manual entre Suspensão e Outras Modificações. A confirmação online e homologação funcional continuam pendentes; não iniciar o Grupo B nem a versão 0.11.0.

## 0.10.13 — simplificação de rodas e pneus

Integrada na `main` no commit `d251211c4aa37a2cbae3e26a38c4d0f6720e41af`, com rollback `rollback-before-0.10.13`. A implementação usa divulgação progressiva e componente compartilhado em Suspensão e Outras Modificações, sem migration ou SQL remoto. A confirmação online e a homologação funcional/visual permanecem pendentes; não iniciar o Grupo B nem a versão 0.11.0.

## 0.10.12 — regras operacionais do Grupo A

Publicada na `main` no commit `d93b4198b4fce27fda408833eac5ef3f7b18378e`, com rollback `rollback-before-0.10.12` apontando para `e64d6717b42c8d2f1bbfd5f580d12691dff6116f`. A versão online ainda aguarda verificação, pois `docmotor.online` não resolveu por DNS. A correção preserva os dados na transição pintura/envelopamento, limita a seleção ao catálogo ativo compatível e mantém motivos específicos de análise manual no orçamento. Não iniciar o Grupo B ou a versão 0.11.0.

## 0.10.11 — motor de regras de Outras Modificações

Publicada na `main` e na Hostinger para homologação. O Grupo A de São Paulo (`COLOR_CHANGE`, `WRAPPING`, `WHEELS_TIRES`) foi preparado com campos estruturados, cálculo de rodas/pneus e Migration 026 validada manualmente. A matriz completa continua conservadora: `legal_status`, cobrança, documentos e escopos persistidos permanecem autoridades. Persistem a homologação funcional dos orçamentos e a confirmação online da persistência de documentos privados.

## 0.10.9 — refinamento da central de consultas

Branch `fix/0-10-9-consultations-branding`: identidade azul `#1942E8`, textos e modal simplificados, preço do CRLV reativo por UF e fechamento global por Escape. Validação local concluída; publicação e homologação visual/WhatsApp permanecem pendentes. Não iniciar a versão 0.11.0 antes da homologação visual.

## 0.10.8 — navegação e central pública de consultas

Em preparação na branch `fix/0-10-8-consultations-navigation-ui`. O escopo separa a central pública `/consultas` dos painéis autenticados, preserva o atendimento manual e melhora o catálogo administrativo. A correção final do editor de preços usa conversão única e consistente para prévia e salvamento. Não criar migration: a Migration 025 permanece instalada e imutável. O merge na `main` depende da publicação autorizada e da validação online.

## 0.10.7 — central de consultas e emissão de CRLV

Publicada na `main` em `746ff38ea5497e992ae8445b2d9a001b0a14c3c1`, com rollback `rollback-before-0.10.7` apontando para `9bff02f13507fbf0c604912fdf02330ffd144c4f`. O deploy Hostinger foi confirmado por HTTP em 02/12/2026 na versão `0.10.7`, mantendo staging e noindex. O catálogo v2 possui 89 entradas, a Migration 025 foi importada/verificada pelo proprietário no MariaDB 11.8.9 e a validação local concluiu 70 arquivos/433 testes. Permanecem a homologação visual autenticada e a confirmação manual do WhatsApp.

## 0.10.6 — performance e otimização

Publicada na `main` no commit `74270ba5fe61b61975bf400f2a82965069e71107`, com rollback `rollback-before-0.10.6` apontando para `32d9273a52a319cf7a96c12aac1ca7b6d4cec16b`. Permanecem pendentes a medição de rede completa por rota, métricas reais de navegador, homologação visual/autenticada, otimização do chunk de PDF e conversão futura de imagens para WebP.

## 0.10.5 — crescimento comercial e aquisição de parceiros

Em desenvolvimento na branch `feature/0-10-5-commercial-growth`, baseada na `main` em `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`. A etapa cria páginas comerciais segmentadas e uma central autenticada de divulgação reutilizando cadastro, aprovação, indicações e carteira existentes. A pendência financeira da 0.10.4 continua formalmente aberta e impede liberação comercial definitiva do comissionamento em produção.

## 0.10.4 — experiência de parceiros e afiliados

Implementação e auditoria concluídas na branch `feature/0-10-4-partner-affiliate-experience`, integrada à `main` no commit `3e1f76fc52fd284dda589f431d9642620987650f`. O rollback `rollback-before-0.10.4` aponta para `424dec3ea7556cb26f50bf04c6d4bf71aeb42807`. As Migrations 023 e 024 foram importadas e verificadas manualmente pelo proprietário no banco remoto. A homologação visual/funcional online ainda está pendente; a resolução DNS não esteve disponível nesta sessão.

## 0.10.3 — dashboards premium mobile

Branch `feature/0-10-3-premium-app-dashboards` integrada à `main` no commit `3032e561ea94735c95e39bb24bdcabff0f1ab1c8`, com rollback `rollback-before-0.10.3` apontando para `8b60b07b5c5627222059218dba390ba63b575aa2`. Evolui os painéis autenticados para uma experiência mobile compartilhada, responsiva e acessível, sem alterar APIs, regras ou persistência. A homologação visual humana permanece pendente.

## 0.10.2 — correção mobile da home publicada

Branch `fix/0-10-2-mobile-hero-menu` integrada à `main` no commit `4ef11574292331ca2833b58d80b634d64d734bd7`, com rollback `rollback-before-0.10.2` apontando para `f6f9c32144bd107f93100d8fbe2e16f71ffbf98c`. Escopo visual/frontend, sem alterações em backend, banco, pagamentos ou integrações. Aguardando homologação visual do proprietário.

## Etapa 0.10.1-B1 — hero e acompanhamento mobile

Correção preparada na branch `fix/0-10-1-hero-mobile-button`: hero mobile com largura total e altura natural, além de acabamento azul em relevo no botão contextual “Acompanhar pedido”. Escopo exclusivamente visual, sem banco, backend ou integrações. Aguardando homologação visual e autorização de merge.

## Etapa 0.10.1-B1 — ajustes complementares mobile

Branch `fix/0-10-1-mobile-app-experience` recebeu o refinamento final da hero, quatro cards em duas colunas, card estático de consultas, alinhamento de etapas e acabamento do acompanhamento contextual. O escopo continua exclusivamente visual/frontend; a homologação real em viewport mobile deve ocorrer após o próximo deploy.

## Etapa 0.10.1-B1 — experiência mobile

Branch `fix/0-10-1-mobile-app-experience` integrada à `main` no commit `77a57757cab4224ec72dabeddadd6c19fef36d18`, com rollback `rollback-before-0.10.1-mobile-app-experience` apontando para `885798829ac3ad3cad1390569f64946cc8f88b20`. O escopo corrige o menu mobile, compacta a home para uso em telas estreitas e ajusta o vínculo semântico das imagens dos serviços. Desktop, APIs, autenticação, catálogo, pagamentos, banco e integrações permanecem fora do escopo. Homologação visual humana ainda pendente.

## Etapa 0.10.1-B1 — ajustes finais da home premium

Branch `fix/0-10-1-premium-home-adjustments` integrada à `main` no commit `6dfe57bd8fa97430e10635e3763a3b3261b262a4`, acionando o deploy automático da Hostinger. Escopo restrito à correção de imagens, conteúdo da home e acompanhamento contextual no menu mobile, preservando regras de negócio, formulários, checkout, pagamentos, integrações e banco. A homologação visual humana permanece pendente.

## Etapa 0.10.1-B1 — home institucional Luxury Premium

Publicada na `main` no commit `f050e2a`, com rollback `rollback-before-0.10.1-premium-home` apontando para `793e6b5fc6b13c9b958072688ccfb61369c8946e`. A etapa reorganiza a frente pública para vender facilidade, transparência e acompanhamento digital, preservando os fluxos de orçamento existentes. Não inclui novas integrações, alterações de banco, checkout ou etapas C, D e E. A homologação visual do proprietário permanece pendente.

## Hotfix administrativo premium 0.10.1 — publicado

Integração concluída na `main` no commit `285a95d3f8513a76a0309d59a0982371545929b7`, com rollback `rollback-before-0.10.1-admin-orders-fix` apontando para `950a7e7cc858126f1c0a8ca3945653628b5e8008`. A homologação online/visual ainda aguarda validação do proprietário porque o domínio não resolveu DNS nesta sessão.

## Hotfix administrativo premium 0.10.1

Correções preparadas na branch `hotfix/0-10-1-admin-orders`: contrato correto da listagem de pedidos, filtros completos de orçamentos e estados de consulta resilientes. A versão continua `0.10.1`, sem alteração de banco, pagamentos, formulários ou integrações. A publicação e a homologação online permanecem pendentes até o merge autorizado após as validações.

## Fundação premium 0.10.1 — em branch

A branch `feature/0-10-1-premium-foundation` consolida os tokens azul-marinho/royal blue, tabelas administrativas reutilizáveis, primitives de interface e a derivação do número da ordem a partir do orçamento. Foi integrada à `main` no merge `399b5c09c487e42f633ace2a50215fd8e468a523`, mantendo a versão `0.10.1`, staging, noindex, Mercado Pago TEST e sem alterar formulários, preços ou regras técnicas. O deploy automático aguarda confirmação porque o domínio não resolveu DNS nesta sessão.

## Frente de experiência comercial — etapa A publicada para homologação

Versão `0.10.1` integrada à `main` no commit `5b2253ed5c29e3e25b8498f082df08a1eb0fb532` e publicada no GitHub para deploy da Hostinger. A homologação online permanece pendente; a resolução DNS não permitiu confirmação HTTP nesta sessão.

- Simplificar a jornada para orçamento → identificação necessária → pagamento → acompanhamento.
- Unificar visualmente contratação e checkout, mantendo aceite jurídico, idempotência, snapshots e vínculo seguro.
- Modernizar acompanhamento e painéis sem alterar formulários, regras técnicas, preços, comissões ou exigências documentais.
- Validar Pix, cartão, recuperação de pedido, histórico financeiro e responsividade diretamente na Hostinger.

O escopo 0.10.1-B não foi iniciado.

## Complemento 0.10.0.1

Concluir a homologação técnica do pagamento Pix Mercado Pago em ambiente TEST. A tokenização definitiva de cartão permanece pendente e não deve ser tratada como checkout comercial disponível.

## Hotfix 0.10.0.1

Correção dedicada para webhook Mercado Pago Orders e gestão mascarada de credenciais. A integração permanece em TEST e a publicação na `main` aguarda autorização.

## Fase 0.10.0 — gestão operacional e proteção contratual

Implementada na branch `feature/0-9-2-contratacao-pagamentos`, commit `27dc81c`. As Migrations 017, 018, 019 e 020 foram importadas e verificadas pelo proprietário na Hostinger. O código possui pedidos, documentos privados, lembretes idempotentes, revisão administrativa, carteira e saques manuais, com as correções finais de idempotência, aceite legal, pagamentos e QR Pix. Pedidos de teste concluídos pelo administrador geram créditos de comissão para homologação, sem transferência bancária real. Permanecem necessários o teste online da persistência de arquivos, a homologação visual/operacional e a definição dos dados legais completos do prestador antes de cobrança real; a `main` ainda não foi alterada.

## Fase 7 — contratação, pedidos e Mercado Pago — versão 0.9.2

Consolidada na branch `feature/0-9-2-contratacao-pagamentos`. A Migration 017 foi importada e verificada. Pagamentos continuam em ambiente de teste, sem cobrança real durante a validação; a integração na `main` aguarda autorização explícita.

## Fase 6.2 — orçamentos persistentes — versão 0.8.5

Em implementação na branch `feature/0-8-5-orcamentos-persistentes`. A fase adiciona snapshots comerciais, recuperação segura, listagem por perfil e evolução do PDF, sem pedidos, pagamentos ou chamadas reais à Simples API. A Migration 016 foi importada e verificada manualmente pelo proprietário; a integração na `main` foi autorizada para esta missão e a homologação online continua pendente.

## Hotfix 0.8.4 — publicado em staging

Branch `fix/0-8-4-collation-publicacao`, versão `0.8.4`, integrada na `main` pelo commit `626847eeccf36bf2a2f43c479c4e3f78b83c78ca`. Corrige a publicação comercial no MariaDB, o contrato do pool `mysql2` e a manutenção automática, idempotente e conservadora das configurações legadas conhecidas. Deploy em staging confirmado por HTTP; homologação funcional/visual continua pendente.

## Hotfix 0.8.3 — publicado na main

Integração concluída pelo commit `b64d9ea681e7a26b91d337f75c9117d30344d804`, com rollback `rollback-before-0-8-3`. A validação online e a confirmação do deploy Hostinger continuam pendentes por indisponibilidade de DNS/conector nesta sessão. Não iniciar a próxima fase antes da homologação.

## Hotfix 0.8.3 — publicação de serviços

Em preparação na branch `fix/0-8-3-publicacao-servicos`, versão `0.8.3`. Corrige o tratamento de rejeições assíncronas na publicação comercial e torna publicação, arquivamento e auditoria atômicos. Nenhuma migration ou operação remota é necessária. A integração na `main` aguarda autorização posterior à homologação.

## Hotfix 0.8.1 — administração comercial e orçamentos públicos

Implementação preparada na branch `fix/0-8-1-orcamentos-publicos`. Corrige a classificação de despesas de terceiros, publicação cliente-only, diagnóstico comercial e a jornada pública de orçamento sem cadastro. Nenhuma migration ou alteração remota foi necessária. A publicação e a homologação online aguardam autorização explícita; a Fase 6.2 não foi iniciada.

## Fase 6.1 — frente comercial pública — versão 0.8.0

Implementação preparada na branch `feature/fase-6-1-frontend-comercial`: home cliente-primeiro, páginas comerciais específicas, catálogo público orientado pelo backend, rodas/pneus vinculados a `OTHER_MODIFICATIONS`, rotas amigáveis, orçamento público sem login obrigatório para iniciar e apresentação comercial do resultado/PDF. A publicação na `main`, deploy e homologação visual aguardam autorização explícita e conferência do proprietário. Fase 6.2 permanece pendente.

## Fase 5.3 — design system e experiência do usuário — versão 0.7.6

Publicada na `main` pelo commit `4b33acc`, com rollback `rollback-before-0-7-6` → `4cd6ef4`. Modernização visual dos painéis, formulários e resultados com tokens CSS centralizados, sem alteração de regras ou contratos. Deploy online confirmado; homologação visual manual permanece pendente.

## Hotfix 0.7.5 — contrato do cache e apresentação veicular

Publicada na `main` pela implementação `669fe37` e documentação final `36a342a`, com rollback `rollback-before-0-7-5` → `8c32d46`. Cache e consulta externa usam o mesmo contrato HTTP, cache legado continua compatível e a interface operacional não expõe a origem dos dados. Deploy 0.7.5 confirmado na Hostinger; homologação visual aguarda o proprietário. Nenhuma migration ou consulta real foi necessária.

## Fase 5.2 — identificação visual veicular — versão 0.7.4

Em implementação para homologação: identificação visual por marca/modelo, dados complementares permitidos, transmissão `exact`, cilindrada nominal com confirmação, diagnóstico de disponibilidade pública e preservação do cache legado. Nenhuma migration ou consulta real é necessária.

## Fase 5.1 — homologação da API e orçamentos públicos (0.7.3)

- Contrato OpenAPI oficial salvo em `docs/simples-api-openapi.json` e usado como referência da integração.
- Simulações públicas reutilizam o avaliador declarativo e somente versões publicadas/disponíveis ao cliente; não criam orçamento, pedido ou cobrança persistida.
- Normalizador preserva somente dados técnicos permitidos, oferece opções para potência FIPE ambígua e mantém o preenchimento manual editável.
- Homologação online, ativação da Simples API e validação visual permanecem pendentes; não executar chamadas reais durante os testes locais.

## Fase 4.1 — Simples API e cache veicular (0.7.0)

- Preparar consulta por placa somente no `MOTOR_V1`, com preenchimento assistido, confirmação manual de potência e alternativa manual.
- Migration 014 aplicada e verificada pelo proprietário; a integração permanece desabilitada até ativação autorizada. O cache guarda somente potência, cilindrada e combustível técnicos diretos.
- Entregar SQL Hostinger, testes com mocks e painel administrativo de integração sem expor a chave.
- Não iniciar a Fase 5, não armazenar orçamentos e não realizar consultas reais nesta etapa.

## Fase 3.21 — configuração administrativa híbrida (0.6.0)

- Reorganizar o painel em Serviços e preços, catálogo, comissões, configurações gerais e integrações.
- Entregar diagnóstico e preparação segura de `OTHER_MODIFICATIONS`, sem publicação automática, sem fallback de preço e sem migration.
- Manter o editor no-code apenas como compatibilidade/rollback e preservar os três fluxos operacionais híbridos.
- Homologação visual e confirmação da configuração comercial online permanecem pendentes. Implementação `e239e2a`, merge `1c86f6f`, rollback `rollback-before-0-6-0` para `b78d04e26ef9619ce32f030a4265b897fc82f84e`.

## Fase 3.20 C.5 — integração comercial (0.5.11)

- Integração contextual entre suspensão e Outras Modificações concluída no código, preservando `MOTOR_V1` e o catálogo persistido.
- A habilitação comercial de `OTHER_MODIFICATIONS` continua dependente de serviço/versão publicada e itens de cobrança configurados pelo administrador.
- Publicada na `main` como merge `d921a89`, com rollback `rollback-before-0-5-11-20261128` para `53baaad`.
- Homologação online e confirmação dos cenários financeiros permanecem pendentes; nenhum teste HTTP foi declarado devido à falha de resolução DNS local.

## Fase 3.20 C.4 — versão 0.5.10

Publicada na `main` pelo merge `6677d74` (implementação `ec44812`): formulários específicos compartilhados para as demais modalidades do catálogo, análise manual conservadora e diagnóstico da configuração comercial de `OTHER_MODIFICATIONS`. Não criar migration, não alterar preços/comissões e não iniciar a Fase 3.21; homologação online permanece pendente.

## Fase 3.20 C.3 — versão 0.5.9

Publicada na `main` pelo merge `40903cb` (implementação `ca4c0c2`): campos específicos compartilhados para potência, cilindrada, coleção e competição, com validação backend e apresentação preservada em resultado/PDF/WhatsApp. Não criar migration nem alterar preços/comissões; homologação visual e configuração comercial permanecem pendentes.

## Fase 3.20 C.2 — versão 0.5.8

Publicada na `main` pelo commit `4debc8e`: checklists específicos compartilhados para GNV, alteração de combustível e blindagem, correções de descrição e semântica de rodas e validação backend. Não criar migration, não alterar preços/comissões e manter itens `A_CONFIRMAR` em análise manual; homologação online permanece pendente.

## Fase 3.20 C.1 — versão 0.5.7

Publicada na `main` pelo commit `fd10815`: padronização comercial, checklists específicos de cor/envelopamento e rodas/pneus, validação backend e preservação dos fluxos `MOTOR_V1` e `SUSPENSION_V1`. Não criar migration; homologação visual será feita pelo proprietário.

## Fase 3.20 — branch `feature/fase-3-20-outras-modificacoes` — versão 0.5.6 publicada

Publicada na `main` pelo merge `7665cab`: correção da lista de catálogo da suspensão, componente compartilhado `ModificationList`, fluxo independente `MODIFICATIONS_V1` e matriz preliminar de exigências. A homologação visual e a avaliação da matriz pelo proprietário permanecem pendentes.

## Publicação 0.5.5

A versão `0.5.5` integra o acabamento de modificações adicionais e os textos finais de motocicletas na `main`. Não altera banco, migrations, preços, comissões ou integrações externas. A homologação visual pelo proprietário permanece pendente.

Acabamento 0.5.4 — `fix/0-5-4-modificacoes-moto-textos`: conformidade obrigatória por modificação adicional e textos finais de motocicleta. Integrado na `main` como versão `0.5.5`.

Hotfix 0.5.4 — apresentação comercial e aviso de compatibilidade publicado na `main` pelo merge `264e7f7`; não altera banco, preços, comissões ou regras técnicas. Homologação visual pelo proprietário permanece pendente.

Hotfix 0.5.3 — normalização do cadastro de motor e correção do modal de análise manual publicado na `main` pelo merge `25cb106`. Sem migration adicional; homologação visual pelo proprietário permanece pendente.

3.16. Acabamento visual e gestão de parceiros — versão histórica `0.4.12` em `feature/fase-3-16-acabamento-documentacao`; a Migration 013 foi suspensa e não deve ser importada.

3.14. Correções de usabilidade do serviço de suspensão — versão `0.4.10` em `feature/fase-3-14-usabilidade-suspensao`; renderização compartilhada, UF SP/Outros estados, PBT condicional e modificações repetíveis em validação local. Não publicar na `main` sem autorização.

3.13. Regularização de suspensão e catálogo de modificações — versão local `0.4.9` em `feature/fase-3-13-suspensao-modificacoes`; implementação e validação local concluídas. Migration 010 gerada para importação manual, pendente revisão/importação/verificação do proprietário. Não publicada na `main`.

3.12. Ajustes finais do simulador — versão `0.4.8` autorizada para publicação; Migration 009 importada/verificada manualmente na Hostinger. Homologação funcional online pendente dos testes do proprietário.

1. Fundação e site comercial — concluída.
1.1. Preparação do ambiente online de homologação — concluída.
1.4. Identidade visual oficial e encerramento da homologação inicial — concluída.
2. Autenticação segura e PWA instalável — implementação 0.2.1 em homologação.

   Entregue: perfis ADMINISTRATOR/PARTNER/CLIENT, cadastros, aprovação de parceiro, login/logout, sessões, CSRF, rate limit, bcrypt, auditoria, reset SMTP, migrations e painéis iniciais.
   Pendente: importar o banco pelo phpMyAdmin, configurar SMTP/admin, executar testes HTTP com contas fictícias e validação visual manual.
   Conexão MySQL comprovada em ambiente real usando `127.0.0.1`; banco inicialmente vazio.
   Ajustes 0.2.1: políticas de senha por perfil, colaboradores, mostrar/ocultar senha e status traduzidos.
3. Painel administrativo e configurações comerciais — Fase 3.1 implementada; Fase 3.2 em homologação autenticada / versão 0.3.0 publicada.
   Construtor no-code, composição de cobranças, regras declarativas e simulador implementados. Migrations 001, 002 e 003 confirmadas no MySQL remoto; pendente apenas a execução dos cenários pelo proprietário e a criação do segundo serviço demonstrativo pela interface.
3.3. Fluxo de cadastro e aprovação de parceiros — correção 0.3.1 preparada.
   Integração dos CTAs comerciais com o cadastro real, acompanhamento seguro de pendentes, busca/filtros administrativos e transições de status com auditoria. Pendente validar o fluxo completo online com contas fictícias.
3.4. Usabilidade, cadastro e mensagens — correção 0.3.2 publicada.
   Documento CPF/CNPJ automático, remoção de nome de acesso, máscaras reutilizáveis e tradução centralizada de erros; sem alteração de schema.
3.5. Reestruturação administrativa e comissionamento — versão 0.3.3 integrada na `main`; Migration 004 instalada e validada.
3.6. Design system, painéis profissionais e homologação do simulador — versão 0.3.5. Shell autenticado, navegação por perfil, correção de cidade/UF, comissão condicional, simulador sem persistência e Migration 005 instalada/validada.
3.7. Correção do simulador no-code — versão 0.3.6. Normalização de combustível, placas e cilindradas, fixture do cenário comercial, erros específicos e Migration 006 incremental aguardando importação manual. Não iniciar a Fase 4.
3.7.1. Correção da configuração real do simulador — versão 0.3.7. Campos derivados de placa reconhecidos pelo validador, conversão visual de cilindrada no blur, detalhes de erro no simulador e teste de integração equivalente às migrations 001–006. Sem nova migration.
3.7.2. Correção da normalização de combustíveis — versão 0.3.8. Compatibilidade completa entre valores internos persistidos, aliases do frontend e respostas futuras da API. Sem alteração de banco.
3.9. Regras declarativas, simulador comercial e PDF profissional — versão `0.4.2` publicada na `main`; Migration 007 instalada e verificada na Hostinger; homologação funcional online pendente.
3.9.1. Hotfix do editor HTTP 503 — versão `0.4.3` publicada na `main` pelo commit `27c8b190938aa7f7b687a2c53282e28178aef3e2`; homologação online pendente.
3.9.2. Hotfix 0.4.4 de diagnóstico do erro interno após as consultas do editor; normalização JSON e regressão ampliada implementadas. Homologação online pendente.
3.9.3. Hotfix 0.4.5 corrige a validação de campos declarativos legados da Migration 007; 127 testes aprovados. Homologação online pendente.
3.10. Fluxo condicional, análise manual e PDF — versão `0.4.6` integrada na `main` pelo merge `aa20697`; rollback `rollback-before-0-4-6-20261126`; sem nova migration. Homologação funcional do proprietário pendente.
3.11. Correção funcional do simulador — versão `0.4.7` integrada na `main` pelo merge `365980a`; rollback `rollback-before-0-4-7-20261126`; Migration 008 importada e verificada manualmente pelo proprietário. Homologação visual online pendente.
3.14. Usabilidade do simulador de suspensão — versão `0.4.10` publicada na `main` pelo merge `f649d70`; rollback `rollback-before-0-4-10-20261127`. Migrations 011 e 012 aplicadas/verificadas pelo proprietário. Homologação visual e funcional online ainda pendente.
3.15. Estrutura operacional, navegação e padronização visual — versão `0.4.11` integrada na `main` pelo merge `4778456`; rollback `rollback-before-0-4-11-20261127`. Homologação visual e funcional na Hostinger permanece pendente.
4. Integração Simples API, após validação contratual e técnica.
5. Motor de regras de cadastro de motor.
6. Orçamentos em PDF e conversão em solicitação.
7. Solicitações, checklist e anexos.
8. Documentação digital privada e links seguros.
9. Acompanhamento por linha do tempo.
10. Financeiro, relatórios e expansão.

Fases posteriores dependem de validação das regras operacionais e não devem ser inferidas como aprovação pelo Detran.

## Fase 0.9.0 — experiência comercial

- Padronizar a linguagem de contratação nos serviços de motor, suspensão e outras modificações.
- Ajustar resultado, CTA, PDF, recuperação de orçamento, cadastro, login e painéis sem expor conceitos internos.
- Concluir a liberação controlada da consulta pública de placas ou manter fallback manual claro até que cache, limites e proteção contra abuso estejam habilitados.
- Homologação visual manual na Hostinger antes da integração na `main`.
- Fase 3.5: reestruturação administrativa e preparação de comissionamento integradas na `main`; Migration 004 confirmada pelo proprietário. Pendentes propagação online e homologação autenticada.
## Fase 3.8 — resultado visual, PDF e compartilhamento

Concluída e incorporada à Fase 3.9 na versão `0.4.2`. A Migration 007 foi instalada manualmente no phpMyAdmin; a homologação funcional online permanece pendente.
# Fase 3.18 — fundação híbrida e regularização de motor — publicada na `main` — versão `0.5.0`

- Implementada na branch `feature/fase-3-18-arquitetura-hibrida-motor` e integrada na `main` pelo commit `b039b77f0ddef8f31ddb4ca44c16417d8877b504`.
- O serviço de motor utiliza formulário React próprio e regras `MOTOR_V1` em código.
- O fluxo declarativo legado permanece para rollback e para suspensão, modificações, CRLV e consultas.
- A Migration 013 está suspensa e não integra o instalador nem os SQLs gerados.
- Homologação visual e funcional na Hostinger aguarda conferência manual do proprietário.
# Fase 3.19 — arquitetura híbrida da suspensão

- Formulário próprio `SUSPENSION_V1` para admin, parceiro e construtor.
- Regras técnicas semânticas centralizadas no backend, catálogo e preços persistidos reutilizados.
- Documentos informativos de peças/instalação em React, sem nova migration.
- Aguardar testes locais, publicação da branch e homologação manual antes de integrar à `main`.
# Atualização 0.10.1 — fundação premium

Em preparação na branch `feature/0-10-1-premium-foundation`: alinhamento de numeração comercial, base visual premium dos painéis e componentes reutilizáveis. A branch não foi integrada à `main` nem publicada nesta missão.
# Próxima homologação — versão 0.10.10

- Corrigir e homologar o orçamento persistente de `OTHER_MODIFICATIONS` usando o avaliador híbrido e os 27 itens do catálogo da Migration 010.
- Revisar no painel `/admin/catalogo-modificacoes` os requisitos jurídicos, documentos, categorias e UFs antes de publicar qualquer combinação.
- Validar os fluxos público, cliente, parceiro e administrador; manter itens não confirmados em análise manual.
- Não executar migrations, SQL remoto, chamadas pagas ou iniciar a versão 0.11.0 nesta etapa.
# 0.11.9 — em homologação na branch

Gerenciador unificado de serviços em implementação na branch `feature/0-11-9-service-management`, sem alteração estrutural de banco. A integração na `main` depende das validações direcionadas e homologação administrativa.
# 0.11.20 — perfis documentais

- [x] Calibrador reutilizado no diagnóstico e preparado para perfis versionados persistidos.
- [x] Migration 032 importada e validada manualmente; permanece pendente a homologação funcional dos perfis com documentos reais.
# 0.11.21 — integração do calibrador

- [x] Salvar e publicar calibrações pela persistência existente.
- [x] Recuperar perfis sem exportar/importar JSON manualmente.
- [ ] Homologar perfis publicados com documentos reais.
# 0.11.22 — integração operacional de perfis

- Conectar perfis publicados ao diagnóstico administrativo e à jornada documental do cliente, com fallback explícito e preservação da calibração existente.
- Completar critérios de compatibilidade por versionamento administrativo antes da aplicação automática.
# 0.11.23 — gestão de perfis documentais

- Finalizar a administração visual dos perfis e critérios de compatibilidade antes da homologação de novos layouts, incluindo CNH Digital.
# 0.11.24 — estabilidade do gerenciador documental

- Corrigir carregamento local, testes regionais e identificação independente de perfis antes da homologação de novos layouts.
