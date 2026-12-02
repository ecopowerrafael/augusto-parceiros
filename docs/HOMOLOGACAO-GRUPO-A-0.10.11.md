# Homologação do Grupo A — 0.10.11

Escopo: São Paulo, somente `COLOR_CHANGE`, `WRAPPING` e `WHEELS_TIRES`.

## Base normativa e procedimento

As referências utilizadas são a [Resolução CONTRAN 916/2022](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf), sua [página oficial](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucao-contran-no-916-de-28-de-marco-de-2022), o [Anexo V](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf) e o procedimento [Detran-SP/Poupatempo](https://poupatempo.sp.gov.br/carta/164A8FA3-1786-4544-981D-30E0C543EAF4).

O procedimento consultado exige autorização prévia antes da alteração, veículo sem bloqueios impeditivos, execução da alteração, inspeção veicular por ECV e atualização cadastral. Para cor, envelopamento e conjunto de rodas/pneus, a página consultada não indica ITL/CSV específico; isso não elimina documentos ou inspeções eventualmente exigidos pelo caso concreto.

## Matriz do Grupo A

| Código | Critério para caminho automático em SP | Campos estruturados | Documentos/encaminhamento | Estado anterior | Estado proposto |
|---|---|---|---|---|---|
| `COLOR_CHANGE` | Alteração predominante superior a 50% da área não envidraçada; cores atual e pretendida distintas; alteração ainda pretendida; autorização prévia confirmada | tipo pintura, cor atual, cor pretendida, predominância, cobertura, realizada/pretendida, autorização | ECV; sem CSV específico no procedimento consultado; desconhecido, já realizado sem comprovação ou inconsistência → análise manual | ACTIVE / A_CONFIRMAR; autorização, CSV e ECV não exigidos | ACTIVE / CONFIRMED; autorização e ECV exigidos; CSV não exigido |
| `WRAPPING` | Mesmo critério de área e autorização, com tipo `WRAPPING`; não confundir envelopamento parcial com mudança predominante | mesmos campos, tipo envelopamento | Mesmo encaminhamento de cor; cobertura até 50% normalmente não caracteriza a alteração definida no art. 14, mas deve permanecer documentada | ACTIVE / A_CONFIRMAR; autorização, CSV e ECV não exigidos | ACTIVE / CONFIRMED; autorização e ECV exigidos; CSV não exigido |
| `WHEELS_TIRES` | Diâmetro externo calculado dentro de ±3% do original, sem contato e sem projeção além dos para-lamas; conformidade declarada e exceção conhecida como inexistente | medidas originais/pretendidas, diâmetro calculado, diferença percentual, contato, para-lamas, exceção | ECV; sem CSV específico no procedimento consultado; medidas ausentes, contato, projeção, exceção ou desconhecimento → análise manual | ACTIVE / A_CONFIRMAR; autorização, CSV e ECV não exigidos | ACTIVE / CONFIRMED; autorização e ECV exigidos; CSV não exigido |

Para cor, a Resolução 916/2022 define alteração de cor como pintura ou adesivamento em área superior a 50% do veículo, excluídas as áreas envidraçadas; cor fantasia é tratada quando não for possível identificar a cor predominante. O Anexo V, item 12, relaciona cor às exigências dos arts. 3º e 14. O conjunto de rodas/pneus é tratado no Anexo V, item 41, e o art. 10 veda contato com partes do veículo e projeção além dos para-lamas. O percentual é calculado pelo backend a partir de `diâmetro = aro × 25,4 + 2 × largura × perfil / 100`.

Casos em que a alteração não ultrapassa 50%, não há alteração predominante ou a regularização é desnecessária não recebem cobrança automática específica. Respostas desconhecidas, negativas, alteração já realizada sem autorização comprovável, medidas incompatíveis e escopos não confirmados permanecem em análise individual. A confirmação do usuário não substitui ECV, documentos ou decisão do órgão de trânsito.

## Configuração persistida e SQL

A Migration 026 foi preparada para atualizar somente os três códigos já existentes, preservar preços/vínculos, preencher referência oficial apenas quando vazia e registrar-se somente após as três linhas atingirem o estado esperado. Ela não altera outras modalidades nem executa SQL automaticamente.

Arquivos para importação manual, após revisão e autorização do proprietário:

- `database/updates/026_group_a_modifications_homologation_precheck.sql`
- `database/updates/026_group_a_modifications_homologation.sql`
- `database/updates/026_group_a_modifications_homologation_verify.sql`
- `database/updates/026_group_a_modifications_homologation_rollback.sql`

O precheck é somente leitura; o verify confere contagens, flags, referências, documentos, vínculos de cobrança e duplicidades. A execução real em MariaDB/Hostinger ainda não foi feita nesta sessão.

## Homologação operacional pendente

Antes de considerar o grupo liberado, o proprietário deve importar manualmente o precheck, revisar a configuração, importar o update, executar o verify e testar um caso favorável e um caso manual de cada modalidade. Também devem ser conferidos o endpoint de orçamento persistente, recuperação, PDF e WhatsApp. Não houve merge na `main`, deploy, SQL remoto ou chamada à Simples API.
