# Gestão de serviços — Fase 3

## 0.11.10 — editor comercial por guias

Na rota `/admin/servicos-e-precos/:serviceId`, a edição é organizada nas guias Identificação, Preços, Formulário, Documentos, Regras e Avançado. Apenas a guia ativa é exibida; o construtor legado não aparece integralmente abaixo da página e a criação de serviço permanece somente na listagem.

A guia **Preços** carrega os valores efetivos da versão publicada, mantém as alterações em estado local e usa a prévia e a publicação comercial existentes. O administrador confirma uma única operação; o backend clona a versão publicada, valida a integridade, publica transacionalmente e preserva rascunhos administrativos e snapshots. Não editar preços via `onBlur`.

## Escopo e implementação

O menu agrupa serviços e preços, catálogo de modificações e consultas sem remover rotas legadas. A publicação de preços em lote cria uma nova versão comercial a partir da versão publicada.

O catálogo administrativo possui serviços principais e complementares, código estável, slug amigável, descrições, categoria, ordem de exibição, status, disponibilidade para clientes e parceiros e associação opcional a categorias de veículo e UFs. O editor em `src/auth/AuthPages.tsx` usa a mesma experiência genérica para qualquer serviço.

As tabelas são `services`, `vehicle_categories`, `brazilian_states`, `service_vehicle_categories`, `service_ufs` e `service_relations`. A landing page existente continua sendo conteúdo comercial; o catálogo administrativo será sua fonte operacional futura.

## Regras de operação

- `code` e `slug` são únicos e não devem ser reutilizados para outro serviço.
- Desativar é preferível a apagar quando houver histórico ou referência.
- Serviço complementar pode ser relacionado a um serviço principal com condição textual.
- A disponibilidade por UF/categoria é configuração; não representa aprovação do Detran.
- Toda alteração administrativa deverá registrar usuário responsável e auditoria quando o CRUD for implementado.

## Dependência de implantação

O backend implementa criação, edição, duplicação, versões, seções, campos, opções, cobranças, regras, ações, documentos e simulador. Todas as configurações novas iniciam como rascunho e são protegidas por perfil administrativo, CSRF e auditoria. A funcionalidade depende da importação manual pelo phpMyAdmin para execução online.

## 0.11.9 — gestão unificada

`/admin/servicos-e-precos` passa a consultar todos os serviços persistidos, com pesquisa, filtros, criação com código/slug gerados pelo backend, duplicação, ativação/desativação e exclusão segura. A exclusão bloqueia serviços com orçamento ou pedido e preserva o editor declarativo em `/admin/configuracao-servicos`. As cobranças podem ser adicionadas, removidas e ajustadas em rascunhos; publicar continua sendo uma ação explícita validada pelo backend.

Ao selecionar **Editar**, o serviço abre em `/admin/servicos-e-precos/:serviceId`, com a guia escolhida preservada pelo parâmetro `tab`; a listagem e o editor não são renderizados simultaneamente. URLs legadas continuam apontando para o construtor compatível.
O detalhe também permite revisar e salvar categorias veiculares e UFs usando as tabelas persistidas existentes, com validação, transação e auditoria.

Esta etapa reutiliza o schema instalado e não cria migration. A homologação autenticada em MariaDB e navegador permanece pendente nesta branch.
