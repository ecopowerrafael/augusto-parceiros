# Central de consultas — versão 0.10.7

## Escopo

A central usa exclusivamente `docs/catalogos/docmotor-catalogo-consultas-v2.json`, com 89 serviços inicialmente ativos. O serviço `VEICULAR_SIMPLES_INPUT_MOTOR` é apresentado como **Consulta por Motor**, com preço de R$ 79,90 e campo obrigatório Número do motor. O atendimento desta etapa é manual: não há seleção de fornecedor, variantes, fallback automático, integração externa, pedido financeiro, comissão ou carteira.

O preço final ao cliente é visível. Parceiros recebem, quando aplicável, referência de 30% de desconto; preço do parceiro, desconto e margem ficam ocultos até acionamento do ícone de olho. Esses valores são calculados pelo backend e não geram crédito.

Serviços que envolvem dados protegidos podem receber solicitação manual, mas CPF, CNPJ, CNH, e-mail e telefone nunca são colocados na URL do WhatsApp. O suporte confirma finalidade, autorização e disponibilidade antes da execução.

## Rotas

- Administrador: `/admin/consultas` (também compatível com `/admin/servicos/consultas`).
- Parceiro aprovado e ativo: `/parceiro/consultas`.
- Cliente ativo: `/cliente/consultas`.
- API autenticada de catálogo: `GET /api/consultations/catalog`.
- API administrativa: `GET/PATCH /api/admin/consultations` e `GET/PATCH /api/admin/consultations/crlv-prices/:uf`.

## Banco

Os arquivos `database/updates/025_consultation_catalog_precheck.sql`, `025_consultation_catalog.sql` e `025_consultation_catalog_verify.sql` foram entregues para importação manual pelo phpMyAdmin. A Migration 025 cria `consultation_catalog` e `consultation_uf_prices`, preserva preço/status/desconto personalizados em reimportação e registra a migration somente após 89 serviços e 27 UFs. O proprietário confirmou a importação e o verify no banco `u891593158_doc` em 02/12/2026, MariaDB 11.8.9: 89 serviços, 89 ativos, 27 UFs, 56 registros protegidos ativos, nenhuma duplicidade e nenhum registro sem modo de consulta.

Ordem: executar precheck, revisar dependências, importar o update uma única vez, executar verify e só então publicar serviços pelo painel. Não executar SQL remoto pelo agente.

## Administração e validação

`/admin/consultas` permite cadastrar e editar nome, descrição, categoria, campos disponíveis e obrigatórios, preço/modo, desconto inicial do parceiro, ordem, destaque e status. A tabela do CRLV permite editar individualmente preço ou “sob consulta” para cada UF. O backend valida que todo campo obrigatório esteja entre os campos disponíveis e preserva a confirmação necessária para publicação/preço quando aplicável.

O catálogo inicial continua com 89 entradas. A validação local atual tem 70 arquivos e 433 testes; a validação SQL local foi estática, sem servidor MariaDB descartável. A execução remota foi realizada e verificada pelo proprietário.

## Homologação pendente

Conferir visualmente as 27 UFs do CRLV, testar o desconto visual do parceiro e validar WhatsApp sem dados protegidos. A integração ainda não foi publicada na `main`.
