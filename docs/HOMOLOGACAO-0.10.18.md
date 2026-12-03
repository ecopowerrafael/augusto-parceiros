# Homologação 0.10.18

## Escopo

Esta versão separa o orçamento inicial das etapas posteriores de execução. Documentos que só existem depois da autorização não bloqueiam a contratação inicial, mas continuam no checklist operacional quando aplicáveis.

## Evidências recebidas do proprietário

- Mudança de cor: orçamento disponível.
- Rodas e pneus: orçamento disponível.
- Envelopamento: `DM-2026-000015`, R$ 975,80.
- Alteração de combustível sem substituição de motor: `DM-2026-000017`, R$ 975,80.
- Alteração de combustível com substituição de motor não cadastrado: `DM-2026-000016`, encaminhado para o cadastro de motor; o fluxo deve impedir contratação duplicada.

Esses registros são evidências fornecidas pelo proprietário e não foram reconsultados pelo agente.

## Roteiro manual

1. Testar instalação e retirada de GNV sem notas fiscais previamente emitidas.
2. Testar alteração de combustível sem substituição, com motor já cadastrado e com motor ainda não cadastrado.
3. Confirmar o encaminhamento para `/orcamento/cadastro-de-motor` e a preservação dos dados já informados.
4. Testar cadastro de motor com alteração de combustível complementar, sem cobrança duplicada.
5. Testar PCD, lotação e dispositivo de carga antes da execução.
6. Confirmar que blindagem, potência e cilindrada não aparecem em novas seleções de Outras Modificações, preservando históricos.
7. Conferir “Gasolina para Etanol” no resultado, PDF, WhatsApp e pedido.

## Limitações

Não houve execução contra MariaDB/Hostinger nesta etapa, nem chamadas pagas à Simples API. A homologação visual, os valores persistidos e os checklists operacionais devem ser confirmados na plataforma pelo proprietário.
