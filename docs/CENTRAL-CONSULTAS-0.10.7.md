# Central de consultas — versão 0.10.7

## Escopo

A central usa exclusivamente `docs/catalogos/docmotor-catalogo-consultas-v2.json`, com 89 serviços. O atendimento desta etapa é manual: não há seleção de fornecedor, variantes, fallback automático, integração externa, pedido financeiro, comissão ou carteira.

O preço final ao cliente é visível. Parceiros recebem, quando aplicável, referência de 30% de desconto; preço do parceiro, desconto e margem ficam ocultos até acionamento do ícone de olho. Esses valores são calculados pelo backend e não geram crédito.

Serviços que envolvem dados protegidos ou exigem revisão de privacidade permanecem em rascunho até revisão explícita do administrador. CPF, CNPJ, CNH, e-mail e telefone nunca são colocados na URL do WhatsApp.

## Rotas

- Administrador: `/admin/consultas` (também compatível com `/admin/servicos/consultas`).
- Parceiro aprovado e ativo: `/parceiro/consultas`.
- Cliente ativo: `/cliente/consultas`.
- API autenticada de catálogo: `GET /api/consultations/catalog`.
- API administrativa: `GET/PATCH /api/admin/consultations` e `GET/PATCH /api/admin/consultations/crlv-prices/:uf`.

## Banco

Os arquivos `database/updates/025_consultation_catalog_precheck.sql`, `025_consultation_catalog.sql` e `025_consultation_catalog_verify.sql` são para importação manual pelo phpMyAdmin. A Migration 025 cria `consultation_catalog` e `consultation_uf_prices`, preserva preço/status personalizados em reimportação e registra a migration somente após 89 serviços e 27 UFs.

Ordem: executar precheck, revisar dependências, importar o update uma única vez, executar verify e só então publicar serviços pelo painel. Não executar SQL remoto pelo agente.

## Homologação pendente

Confirmar no MariaDB MariaDB 11.8.x a Migration 025, publicar apenas serviços revisados, conferir as 27 UFs do CRLV, testar o desconto visual do parceiro e validar WhatsApp sem dados protegidos. A integração ainda não foi publicada na `main`.
