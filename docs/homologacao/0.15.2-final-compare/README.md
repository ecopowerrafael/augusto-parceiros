# Homologação visual mobile — versão 0.15.2

Capturas realizadas em `390x844` após o build de produção, usando servidor HTTP estático local com fallback SPA e fixtures controladas interceptadas pelo Playwright.

Rotas cobertas:

- `/servicos`
- `/orcamento/cadastro-de-motor`
- `/cliente/orcamento/fixture-budget`
- `/cliente/orcamento/revisar/fixture-budget`
- `/cliente/pedido/fixture-order/pagamento?state=pix`
- `/cliente/pedido/fixture-order/pagamento?state=paid`
- `/cliente/pedido/fixture-order`
- `/cliente/pedido/fixture-order#documentos`
- `/parceiro/servico/fixture-order#documentos`

O relatório `visual-results.json` registra largura do documento e do corpo em todas as rotas; não foi detectado overflow horizontal. Os dados são fictícios: não houve autenticação real, MariaDB, pagamento, upload ou chamada à Hostinger nesta captura.

As imagens `*-390.png` são a evidência visual final da composição mobile. As referências fornecidas permanecem em `docs/homologacao/0.15.2-reference-compare/`.
