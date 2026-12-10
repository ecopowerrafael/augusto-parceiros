# Doc Motor — referência visual mobile 0.15.2

Abra `prototipo.html` diretamente no navegador. O arquivo é autônomo, sem CDN ou servidor. Use o seletor de telas para revisar os nove estados. Os dados, preços, confirmação e uploads são demonstrativos; nenhuma API é chamada.

## Integração pelo Codex

- `MobilePrototype.tsx`: fonte React/TypeScript da referência visual, com componentes Card, Action, Disclosure, DocumentCard, UploadSheet e Icon exportados. `MobilePrototype` é a demonstração, não um componente de produção pronto para substituir as rotas.
- `mobile.css`: tokens e classes visuais. Prefixo `dmx-`. Escopar os estilos globais de demonstração (`:root`, `body`, `*`, `.dmx-demo`, `.dmx-review`) antes de integrar; manter regras de produção isoladas.
- `prototipo.html`: referência executável gerada do TSX e CSS, com React/ReactDOM UMD locais (licença MIT preservada nos cabeçalhos).

Manter a branch `fix/0-15-2-native-mobile-service-experience`; conferir SHA atual antes de editar. A main deve permanecer em `526d9e157cb50313dbea589bf7009bcdc65671d8` até autorização.

Portar as composições visuais, sem copiar dados de demonstração, regras hipotéticas, navegação de revisão, ações simuladas ou valores hardcoded. Usar as rotas reais, catálogo e formulários dinâmicos, estados autoritativos, client HTTP canônico, CSRF, DocumentCapture e OperationalDocumentsClientPanel. Preservar desktop e todas as funcionalidades, incluindo endereço, documentos gerados, assinatura, substituição, histórico, todos os métodos e modalidades de pagamento. Não duplicar lógica, API ou upload. Usar o SDK seguro existente para cartão; nunca utilizar o QR ilustrativo. Não considerar o protótipo um checkout funcional.

Prioridade: orçamento, resultado e documentos. Depois, contratação, checkout, sucesso, lista e acompanhamento. Comparar capturas reais com este protótipo em 390×844, com mesmos dados. Preservar regras, acessibilidade, foco e teclado; integrar o bottom sheet ao modal acessível existente. Não executar SQL, migrations, pagamentos, saques, Recovery, merge ou deploy. Executar typecheck, build, lint, branding guard, testes direcionados e diff-check. Entregar SHA e evidências visuais.
