# Homologação 0.10.21 — escopos por categoria veicular

Esta versão corrige a origem persistida do catálogo vazio para Motocicleta, Caminhão e Ônibus. A matriz não é parecer jurídico nem aprovação automática; disponibilidade comercial e viabilidade técnica são decisões distintas.

## Matriz inicial

| Categoria | Modalidades disponíveis no catálogo | Observação |
|---|---|---|
| Automóvel | Cor/envelopamento, rodas/pneus, GNV, combustível, carroceria, lotação, chassi, motorcasa, PCD, autoescola, espécies, outra | Caminhos automáticos continuam condicionais; exceções seguem análise manual. |
| Picape | Cor/envelopamento, rodas/pneus, GNV, combustível, carroceria, lotação, chassi, eixos, PCD, autoescola, espécies, carga, outra | A finalidade e os limites do dispositivo de carga continuam obrigatórios. |
| Motocicleta | Cor/envelopamento, rodas/pneus, dispositivo de carga, espécies, outra | GNV, carroceria, lotação e demais combinações não são liberadas por este escopo. |
| Caminhão | Cor/envelopamento, rodas/pneus, GNV, combustível, carroceria, lotação, chassi, eixos, espécies, carga, outra | Dados técnicos e documentação podem encaminhar para análise individual. |
| Ônibus | Cor/envelopamento, rodas/pneus, GNV, combustível, carroceria, lotação, chassi, eixos, espécies, outra | Não há promessa de aprovação; a análise considera a configuração do veículo. |

Blindagem, potência e cilindrada continuam fora de `OTHER_MODIFICATIONS`; cadastro de motor e suspensão permanecem em seus serviços próprios.

## Testes manuais após Migration 027

1. Abrir Outras Modificações e verificar o catálogo para as cinco categorias.
2. Confirmar mudança de cor em motocicleta, caminhão e ônibus.
3. Confirmar dispositivo de carga em motocicleta.
4. Confirmar alteração de carroceria em caminhão e lotação em ônibus.
5. Confirmar que Automóvel e Picape mantêm o catálogo anterior.
6. Tentar uma combinação fora da matriz e confirmar bloqueio ou análise manual clara.
7. Repetir os casos pelo endpoint de orçamento persistente, sem alterar preços, pagamentos ou comissões.

## Banco

Importar manualmente, nesta ordem, somente se autorizado:

1. `database/updates/027_vehicle_modification_category_scopes_precheck.sql`
2. `database/updates/027_vehicle_modification_category_scopes.sql`
3. `database/updates/027_vehicle_modification_category_scopes_verify.sql`

A atualização usa `INSERT IGNORE` e não remove vínculos existentes. Não executar o rollback durante a instalação normal; ele ainda não é necessário porque a migration somente acrescenta escopos.
