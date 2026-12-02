# Regras declarativas de modificações — 0.10.11

## Escopo e fonte

Esta matriz descreve o comportamento implementado para as 24 modalidades do serviço `OTHER_MODIFICATIONS`. Ela não constitui homologação jurídica nem substitui autorização prévia, CAT, CSV, ECV, notas fiscais ou a conferência do órgão executivo de trânsito.

Fontes oficiais consultadas em 02/12/2026:

- [Resolução CONTRAN 916/2022](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf) e [Anexo](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf).
- [Resoluções vigentes do CONTRAN](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes).
- [Poupatempo — alteração de características](https://poupatempo.sp.gov.br/carta/3C5B0216-DF40-4427-BAB4-A6E5FF55B353).
- [Poupatempo — autorização prévia](https://poupatempo.sp.gov.br/carta/164A8FA3-1786-4544-981D-30E0C543EAF4).
- [CTB — Lei 9.503/1997](https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm).

A lista oficial registra alterações posteriores da Resolução 916, inclusive a Resolução 958/2022 e a Resolução 1021/2026. Por isso, itens dependentes de enquadramento, documentos ou atualização normativa permanecem em análise manual até confirmação administrativa.

## Matriz implementada

| Código | Modalidade | Caminho automático condicionado | Encaminhar para análise manual | Fonte de referência |
|---|---|---|---|---|
| `COLOR_CHANGE` | Mudança de cor | Tipo, nova cor, cobertura e situação informados; cobertura não ambígua | Cobertura desconhecida ou documentação pendente | Res. 916, art. 14 |
| `WRAPPING` | Envelopamento | Mesmos requisitos de alteração de cor | Cobertura desconhecida ou documentação pendente | Res. 916, art. 14 |
| `WHEELS_TIRES` | Rodas e pneus | Conformidade, limites, contato e diâmetro compatíveis | Resposta negativa/desconhecida ou contato | Res. 916, Anexo V, item 37 |
| `GNV_INSTALLATION` | Instalação de GNV | Registro Inmetro e notas do serviço/componentes válidos | Moto, registro ausente ou documentação insuficiente | Res. 916, art. 7 |
| `GNV_REMOVAL` | Retirada de GNV | Registro e documentação da retirada informados | Situação documental inconclusiva | Res. 916, art. 7 |
| `FUEL_CHANGE` | Alteração de combustível | Combustíveis distintos, sem troca de motor e documentação válida | Diesel/outro combustível, troca de motor ou documentos pendentes | Res. 916, art. 7 |
| `SECURITY_ARMOR_INSTALLATION` | Instalação de blindagem | Sem alteração estrutural e notas válidas | Alteração estrutural ou documentação pendente | Res. 916, Anexos IV/V |
| `SECURITY_ARMOR_REMOVAL` | Retirada de blindagem | Sem alteração estrutural e notas válidas | Alteração estrutural ou documentação pendente | Res. 916, Anexos IV/V |
| `POWER_CHANGE` | Alteração de potência | Motor não substituído, valores válidos e documentação; até 10% em veículos leves | Moto, motor substituído, variação superior a 10% em veículo leve | Res. 916, Anexo IV, item 04 |
| `CYLINDER_CHANGE` | Alteração de cilindrada | Mesmos critérios da potência | Enquadramento ou documentação inconclusiva | Res. 916, Anexo IV, item 04 |
| `SPECIES_COLLECTION` | Veículo de coleção | Mais de 30 anos, original e certificado informado | Veículo jovem, modificado ou sem certificado | Res. 957/2022 |
| `SPECIES_COMPETITION` | Veículo de competição | Não há aprovação automática | Sempre exige análise de circulação, finalidade e classificação | CTB e Detran-SP |
| `PCD_ADAPTATION` | Adaptação PCD | Sem alteração estrutural/segurança e notas válidas | Estrutura, segurança ou documentação pendentes | CTB e Detran-SP |
| `DRIVING_SCHOOL_CONTROLS_INSTALLATION` | Comandos de autoescola | Não aplicado | Sempre análise do procedimento e do veículo | Res. 1020/2025 |
| `DRIVING_SCHOOL_CONTROLS_REMOVAL` | Retirada de comandos de autoescola | Não aplicado | Sempre análise do procedimento e do veículo | Res. 1020/2025 |
| `PASSENGER_CAPACITY_CHANGE` | Alteração de lotação | Redução de lotação, sem rearranjo/cintos e documentos válidos | Aumento, rearranjo, cintos ou documentos pendentes | Res. 916, Anexos IV/V |
| `BODY_CHANGE` | Alteração de carroceria | Transição declarada, homologação e documentos válidos | Transição ausente ou documentação inconclusiva | Res. 916, Anexos I/IV/V, art. 15 |
| `CHASSIS_LENGTHENING` | Alongamento de chassi | Não aplicado | Medidas, construção e enquadramento exigem conferência | Res. 916, Anexo V, item 39 |
| `CHASSIS_SHORTENING` | Encurtamento de chassi | Não aplicado | Medidas, construção e enquadramento exigem conferência | Res. 916, Anexo V, item 39 |
| `AXLE_ADDITION` | Inclusão de eixo | Não aplicado | Eixo, ART, conformidade, CSV e configuração exigem conferência | Res. 916, arts. 10–12 |
| `MOTORHOME_CONVERSION` | Conversão para motorcasa | Não aplicado | Motorcasa, camper, trailer, CAT e classificação exigem conferência | Res. 743/2018 e Res. 916 |
| `LOAD_DEVICE_CHANGE` | Dispositivo de carga | Tipo conhecido, limites e documentação válidos | Outro tipo, limites desconhecidos ou documentos pendentes | Res. 916 e Detran-SP |
| `SPECIES_OTHER` | Outra alteração de espécie | Não aplicado | Espécie atual/pretendida e enquadramento exigem conferência | Res. 916, Anexos I/IV/V |
| `OTHER_MODIFICATION` | Outra modificação | Não aplicado | Descrição excepcional e homologação individual | Res. 916, Anexos I/IV/V |

## Regras de decisão

- O catálogo persistido continua sendo a fonte das opções, escopos por categoria/UF, estado ativo, documentos e `legal_status`.
- O registro `legal_status` diferente de `CONFIRMED` ou `requires_manual_review` ativo mantém o resultado em `MANUAL_REVIEW`, mesmo que os campos específicos estejam completos.
- Resposta negativa ou desconhecida nunca é convertida em aprovação. Campos ocultos são removidos antes da avaliação quando a condição deixa de ser aplicável.
- `OTHER_STATE`, combinações incompatíveis, descrições ausentes e configuração comercial incompleta permanecem em análise manual, sem total comercial definitivo.
- O frontend apenas coleta campos estruturados. A validação, a autorização e o cálculo permanecem no backend; preços e regras não são hardcoded no formulário.

## Limitações conhecidas

Não há, nesta versão, base normativa automatizada suficiente para aprovar individualmente todas as transições de carroceria, eixos, chassi, motorcasa, competição, autoescola e espécies. Esses casos são intencionalmente conservadores e devem ser confirmados pelo administrador e pelo suporte antes de qualquer contratação.

## Homologação administrativa e carroceria

O painel deve distinguir a existência de uma regra de sua liberação comercial. A liberação automática exige simultaneamente modalidade ativa, `legal_status = CONFIRMED`, ausência de `requires_manual_review` e vínculo de cobrança. Itens `A_CONFIRMAR`, inativos, sem cobrança ou marcados para revisão são contabilizados como bloqueados pela configuração persistida; nenhuma atualização automática de `legal_status` é realizada.

Para alteração de carroceria, o formulário coleta seletores estruturados para tipo de veículo, espécie atual, carroceria atual, espécie pretendida, nova carroceria, transição e condição do equipamento. A matriz automática local é deliberadamente restrita a duas transições de referência (`UTILITY_TO_CARGO` e `CARGO_TO_UTILITY`), com combinação exata de tipo, espécie e carroceria. `OTHER`, códigos arbitrários e combinações fora da matriz permanecem em análise individual. Observações e exceções continuam em texto livre.

Não há SQL ou migration nesta atualização. A confirmação administrativa individual deve ser feita pelo catálogo persistido, preservando auditoria, escopos, documentos, preços e vínculos existentes. Uma futura atualização SQL somente deverá ser preparada após uma lista revisada de registros, valores anteriores, valores pretendidos e fundamentação normativa individual.
