# Design System dos painéis — Fase 3.6 e fundação premium 0.10.1

## Diretrizes administrativas 0.11.7

Guias usam `admin-section-tabs`, azul institucional `#1942E8`, foco visível e layout responsivo. Campos monetários usam prefixo visual `R$`, entrada numérica e valores persistidos em centavos; vermelho fica reservado para erro e ações destrutivas.

## Painéis autenticados 0.12.3

- A ação primária usa `.auth-button`: fundo `var(--dm-blue)`, texto branco, ícones em `currentColor`, foco visível e estado desabilitado legível.
- A variante `.auth-button.auth-secondary` usa fundo branco, borda e texto azul; regras genéricas de `.admin-actions` não devem sobrescrever `.auth-button`.
- Estados de carregamento, vazio, erro e sucesso devem ser distintos. Valores financeiros aparecem somente após resposta válida do backend.
- Novas telas devem reutilizar `DashboardFrame`, `SharedNavigation`, `auth-field`, `metric`, `admin-table` e `admin-row`, mantendo português brasileiro e responsividade.

## Experiência SaaS premium 0.12.4

- `PageHeader` organiza eyebrow, título, descrição e ações; `SectionHeader` separa grupos de conteúdo; `MetricCard` é reservado para um indicador com ícone, valor principal e contexto.
- `Card` agrupa conteúdo relacionado; não usar `dashboard-notice` como contêiner genérico para telas novas.
- Jornadas densas usam grade de duas colunas no mobile quando houver espaço, controles com área mínima de toque de 42px e conteúdo sem rolagem horizontal.
- Valores financeiros devem vir de respostas autoritativas e manter o ambiente `TEST`/`PRODUCTION` visível. Quando uma série ou dado não existir, usar `EmptyState`/estado informativo, nunca números fictícios.
- Estados técnicos devem ser apresentados em português e não podem alterar os valores persistidos.

## Refinamento premium 0.12.5

- Cada jornada deve ter um único responsável pelo título principal: `DashboardFrame` fornece o shell e `PageHeader` fornece o cabeçalho interno quando a tela usa composição premium; use `hideHeading` no frame para evitar duplicação semântica.
- Ações rápidas devem formar um grupo compacto, com ícone, texto e área de toque adequada; no mobile, os indicadores comerciais vêm antes das ações.
- Grades de indicadores devem usar duas colunas no mobile quando houver quatro itens e três colunas compactas quando a tela comportar três indicadores de uma mesma seção.
- Formulários extensos, como solicitação de saque, permanecem fechados até ação explícita. O estado TEST e as validações financeiras do backend nunca são substituídos por aparência visual.
- Use espaçamentos de 12–16px entre seções/cards e 6–10px entre elementos internos, preservando foco, contraste, quebra de textos longos e ausência de overflow horizontal.

## Performance 0.10.6

- Estados de rota usam `RouteLoading` com `aria-live="polite"`; a divisão de código não altera os tokens Luxury Premium nem cria uma navegação paralela.
- Skeletons e estados existentes continuam responsáveis por carregamento, vazio, erro e indisponibilidade dentro dos painéis; não exibir indicadores financeiros fictícios.
- Imagens acima da primeira dobra são priorizadas; imagens editoriais abaixo da dobra usam lazy loading e dimensões explícitas para reduzir deslocamento de layout.

## Frente comercial de parceiros — 0.10.5

- Páginas públicas segmentadas usam `PartnerGrowthPage` e os tokens Luxury Premium existentes, com azul institucional `#1942E8`, azul-marinho, branco, cinza e verde apenas para confirmações.
- A central autenticada usa cartões, botões e estados do shell SaaS existente; QR Codes são gerados localmente e não expõem credenciais ou dados internos.
- Materiais de divulgação não publicados permanecem explicitamente indisponíveis; não usar imagens fictícias ou links quebrados.

## Objetivo

As áreas autenticadas usam um shell SaaS consistente, separado visualmente do site comercial. O backend continua sendo a autoridade para permissões, dados, cálculos e estados.

## Estrutura

- `app-shell`: ocupa a viewport inteira e evita o layout centralizado da área pública.
- `dashboard-sidebar`: navegação por perfil, grupos de operação/configuração/conta e itens futuros marcados como “Em breve”.
- `dashboard-topbar`: identidade do usuário e perfil atual.
- `dashboard-content`/`page-heading`: título objetivo da tela, sem saudação repetida.
- Cards e tabelas: fundo branco, bordas sutis, raio pequeno e espaçamento consistente.

## Tokens visuais

- Primário de interação: azul royal `#1942e8`.
- Sidebar: midnight `#0b1220` e navy `#17233c`.
- Fundo: `#f4f6f8`.
- Texto: `#172033`; texto auxiliar: `#64748b`.
- Erro/destrutivo: vermelho; sucesso: verde; pendência: amarelo.

## Regras de interface

- Layout responsivo sem overflow horizontal; em telas menores a navegação passa para bloco recolhível visualmente compacto.
- Formulários com dependências técnicas devem usar divulgação progressiva: mostrar primeiro a decisão principal e revelar medidas, exceções ou checklists somente quando a resposta exigir esses dados. Campos ocultos não podem ser obrigatórios nem influenciar avaliação, cobrança ou mensagens.

## Fundação mobile dos painéis — 0.10.3

- `MobileAppHeader`, `MobileNavigationDrawer` e `MobileBottomNavigation` formam o chrome compartilhado por cliente, parceiro e administrador.
- `DashboardShortcutGrid`, `DashboardShortcutCard`, `DashboardMetricCard` e `DashboardEmptyState` são componentes reutilizáveis para atalhos, indicadores e estados de dados.
- A navegação mobile não cria rotas artificiais: destinos inexistentes ou ainda não liberados são apresentados como “Em breve” e não são clicáveis.
- O drawer fecha por seleção, backdrop ou Escape, restaura o scroll do documento e mantém foco visual nativo; a validação final em leitores de tela e dispositivos reais permanece necessária.
- O breakpoint mobile oculta a navegação desktop e mantém área segura para a barra inferior, respeitando `prefers-reduced-motion`.
- `ResponsiveFilterToggle` apresenta filtros de listagens em um painel compacto no mobile, sem duplicar estado ou contrato de API; a pesquisa permanece visível e os demais critérios são expandidos sob demanda.
- Valores monetários aparecem em reais na interface e permanecem em centavos no backend.
- Códigos técnicos e status são traduzidos antes da exibição.
- Itens não implementados não simulam operação: usam o rótulo “Em breve” e não são links acionáveis.
- Alteração de senha fica em “Minha conta”, não repetida em todas as telas.

## Componentes compartilháveis

`src/components/admin/AdminDataTable.tsx` concentra a moldura de tabelas administrativas e o menu compacto de ações. As telas de orçamentos e serviços solicitados devem usar essa mesma base, com ações por ícone em desktop e menu de três pontos em larguras menores. `SuccessState.tsx` oferece uma celebração em português, com armazenamento de sessão para não repetir o evento e respeito a `prefers-reduced-motion`.

Os primitives compartilhados de `src/components/ui/DesignSystem.tsx` concentram botões, botões de ícone, badges de status, cartões, campos, checkbox, paginação, carregamento, estado vazio, etapas e avisos. Eles usam os tokens premium e mantêm a interface em português; módulos de negócio existentes podem adotá-los progressivamente sem duplicar regras ou criar outro shell autenticado.

Não usar vermelho em botões normais, links, títulos ou seletores. Não exibir textos em inglês na interface.

## 0.11.5 — tokens e semântica

As ações comuns usam `--dm-blue: #1942E8`, `--dm-blue-dark: #1231ad`, `--dm-bg: #F4F7FC` e `--dm-text: #17233C`. Vermelho é reservado para erro, recusa, falha, invalidação e destruição; o guard `npm run check:branding` deve ser executado antes da entrega.

## Limites da fase

O construtor no-code continua usando o avaliador declarativo existente. A Fase 3.6 não integra a Simples API real, não cria orçamento definitivo e não persiste resultados de simuladores como registros financeiros.

Configurações gerais são dados comerciais persistidos pela Migration 005; informações de ambiente, versão, indexação e segredos continuam somente leitura e nunca são editáveis pela interface.
