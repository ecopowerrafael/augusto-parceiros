# Matriz preliminar de exigências — modificações em São Paulo

Status: levantamento inicial da Fase 3.20. Esta matriz não é parecer jurídico, não libera contratação automática e não substitui a confirmação do Detran-SP, ITL, ECV, Senatran ou Inmetro para o caso concreto. Itens não comprovados permanecem `A_CONFIRMAR` e devem resultar em análise manual.

Data da consulta das fontes: 28/11/2026. A Resolução CONTRAN nº 916/2022 possui alterações posteriores listadas no portal oficial; a matriz deve ser revisada antes de transformar qualquer requisito em regra automática.

## Fase 0.10.16 — Grupo B: atualização de fontes e escopo

As cinco modalidades abaixo receberam referências oficiais e campos estruturados no código e no catálogo administrativo. A ação **Revisar e homologar** apresenta a recomendação e exige confirmação individual; `CONFIRMED` no catálogo significa apenas que a configuração foi confirmada administrativamente, não aprovação jurídica, autorização prévia concedida ou dispensa de CSV/ECV. O portal oficial deve ser consultado novamente porque a Resolução 916/2022 possui alterações posteriores.

| Modalidade | Base consultada | Escopo inicial do catálogo | Pendência que mantém análise manual |
|---|---|---|---|
| GNV instalação | Resolução 916/2022, art. 9 e Inmetro | automóvel, caminhonete/pickup, caminhão, ônibus e outras categorias persistidas compatíveis | motocicletas e equivalentes, registro Inmetro desconhecido, documentos incompatíveis |
| GNV retirada | Resolução 916/2022, Anexo IV | categorias automotivas persistidas compatíveis | divergência cadastral, documentação ou procedimento do caso |
| Alteração de combustível | Resolução 916/2022, Anexo IV | categorias automotivas persistidas compatíveis, exceto combinações não confirmadas | diesel/outro, troca de motor, mesmo combustível, documentação incompleta |
| Blindagem instalação | Resolução 916/2022, Anexo IV/V e Inmetro | categorias abrangidas pelo catálogo persistido | alteração estrutural, documentação desconhecida ou caso específico |
| Blindagem retirada | Resolução 916/2022, Anexo IV/V e Inmetro | categorias abrangidas pelo catálogo persistido | alteração estrutural, divergência ou documentação insuficiente |

Não foram adicionadas exigências obsoletas de autorização do Exército. A inspeção/CSV e a atualização cadastral continuam etapas operacionais quando aplicáveis.

## Fase 3.20 C.5 — integração contextual e habilitação comercial

`SUSPENSION_V1` e `MODIFICATIONS_V1` compartilham a lista e os componentes de detalhes, mas não o contexto comercial. No serviço independente, `WHEELS_TIRES` pode ser selecionado sem contratação de suspensão; na suspensão, rodas e pneus continuam na seção própria e não podem ser adicionados novamente. `ENGINE_REGISTRATION` permanece proibido como modificação genérica. A disponibilidade final depende do catálogo persistido, categoria, UF, status jurídico e configuração comercial publicada.

Para habilitar `OTHER_MODIFICATIONS`, o administrador deve usar o painel de Configuração de serviços: cadastrar ou localizar o serviço com código `OTHER_MODIFICATIONS`, mantê-lo ativo e disponível ao parceiro, criar uma nova versão, vincular somente itens de cobrança semanticamente adequados já existentes, revisar regras/documentos/mensagens e publicar a versão. O parceiro só recebe a definição e a simulação após serviço ativo, disponibilidade ao parceiro e versão publicada. A aplicação não cria seed, não fixa preços e não usa a configuração da suspensão como fallback. A ausência de itens de cobrança é reportada como configuração comercial ausente, sem valor zero fictício.

O catálogo continua preliminar: itens `A_CONFIRMAR`, combinações incompatíveis, outros estados e respostas negativas ou desconhecidas permanecem em análise manual. A publicação comercial exige conferência administrativa dos valores, comissão, documentos e status jurídico de cada item; esta matriz não constitui aprovação legal.

## Complemento da Fase 3.20 C.1

### Mudança de cor e envelopamento

`COLOR_CHANGE` e `WRAPPING` permanecem códigos internos distintos por compatibilidade, mas são apresentados no mesmo escopo comercial: **Mudança de cor / Envelopamento**. O formulário solicita tipo de alteração, nova cor em texto livre, abrangência superior a 50% da superfície sem considerar os vidros, realização da alteração e descrição complementar quando necessária. A resposta `UNKNOWN` permanece `A_CONFIRMAR` e encaminha para análise manual. A resposta `NO` indica, em princípio, que a alteração não caracteriza mudança de cor para fins de registro; não gera cobrança específica automaticamente.

### Rodas e pneus

`WHEELS_TIRES` utiliza o mesmo sentido semântico nos dois serviços: `CONTACT_PRESENT` significa contato confirmado e `NO_CONTACT` significa ausência de contato. O checklist complementar pergunta limites externos dos para-lamas, contato durante o funcionamento e tolerância do diâmetro externo. Um checklist totalmente favorável permite análise preliminar; resposta negativa ou desconhecida não resolvida permanece em análise manual. A referência geral de 3% para mais ou para menos é orientação preliminar e não substitui as exceções regulamentares nem a conferência da especificação do fabricante.

## Complemento da Fase 3.20 C.2

### GNV

`GNV_INSTALLATION` e `GNV_REMOVAL` usam o catálogo persistido para definir a operação. O formulário diferencia nota fiscal do serviço, registro da empresa no Inmetro e, somente na instalação, nota fiscal dos componentes. A ausência da nota fiscal do serviço, empresa sem registro ou resposta desconhecida encaminha para análise manual; a falta da nota fiscal dos componentes não é tratada como dispensa da nota fiscal do serviço. A instalação em motocicleta, motoneta, ciclomotor ou triciclo não recebe orçamento automático. Retirada não é bloqueada por categoria apenas por ser retirada. CSV/ECV permanecem requisitos internos condicionais, não documentos iniciais.

### Alteração de combustível

`FUEL_CHANGE` solicita combustível atual e novo, substituição do motor, nota fiscal do serviço, eventual declaração do responsável e nota fiscal das peças. O mesmo combustível é rejeitado como serviço automaticamente cobrável; diesel, combustível desconhecido/outro e substituição do motor seguem para análise especializada. O formulário não inclui GNV.

### Blindagem

`SECURITY_ARMOR_INSTALLATION` e `SECURITY_ARMOR_REMOVAL` solicitam notas fiscais aplicáveis e se houve alteração estrutural. Alteração estrutural ou resposta desconhecida encaminha para análise especializada. A retirada sem alteração estrutural é registrada como análise inicial, sem transformar o formulário em garantia de aprovação. A Resolução 916/2022 e seu Anexo V permanecem referências a conferir no caso concreto; não foi criada exigência de autorização do Exército no fluxo.

Esses componentes foram implementados para coleta e classificação preliminar, mas os itens continuam sujeitos a `legal_status` e configuração comercial persistidos. Nenhum item `A_CONFIRMAR` é liberado automaticamente.

## Complemento da Fase 3.20 C.3

### Potência e cilindrada

`POWER_CHANGE` e `CYLINDER_CHANGE` coletam os valores original e pretendido, notas fiscais, substituição do motor e descrição complementar. O backend normaliza cilindradas informadas em litros ou cm³ e calcula a variação real; qualquer percentual enviado pelo cliente é ignorado. Para automóveis e categorias equivalentes, redução e aumento de até 10%, inclusive, podem seguir o fluxo preliminar quando o catálogo estiver publicado e confirmado; aumento superior a 10% segue para análise manual. Caminhões e ônibus não recebem a regra automática de 10%; motocicletas não recebem aprovação automática neste fluxo e o `MOTOR_V1` permanece separado. Valores iguais não geram cobrança adicional.

### Veículo de coleção

`SPECIES_COLLECTION` coleta ano de fabricação, condição original/modificada/desconhecida, CVCOL e, quando modificado, a situação da regularização e descrição. A idade é apenas triagem: o critério de 30 anos, a certificação e a originalidade precisam ser conferidos no caso concreto. Ausência de certificado, idade limítrofe ou modificação não regularizada encaminha para análise manual; não são criados documentos automáticos nesta fase.

### Veículo de competição

`SPECIES_COMPETITION` exige modalidade, descrição das alterações e aceite explícito de que veículos de competição possuem restrições de circulação em vias públicas. O resultado é sempre especializado/manual e não promete regularização nem orçamento automático.

As fontes normativas foram mantidas como referência de conferência, sem transformar a matriz em parecer jurídico: [Resolução CONTRAN nº 916/2022 e Anexo](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf), [Resolução CONTRAN nº 957/2022](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9572022.pdf), [Código de Trânsito Brasileiro](https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm) e [orientações do Poupatempo/Detran-SP](https://www.poupatempo.sp.gov.br/carta/3C5B0216-DF40-4427-BAB4-A6E5FF55B353). O status jurídico e a disponibilidade comercial continuam determinados pelo catálogo persistido.

### Modalidades ainda sem checklist específico nesta fase

Coleção, competição, potência, cilindrada, PCD, comandos de autoescola, lotação, carroceria, chassi, eixos, motorcasa, dispositivos de carga e iluminação futura continuam `A_CONFIRMAR` ou em análise manual. Esta matriz não transforma esses itens em checklists executáveis nem em garantia de aprovação.

## Fontes oficiais consultadas

- [Poupatempo/Detran-SP — Alterar Características do Veículo](https://www.poupatempo.sp.gov.br/carta/3C5B0216-DF40-4427-BAB4-A6E5FF55B353): autorização prévia, sequência do procedimento, CSV quando aplicável, ECV e exemplos sem CSV específico.
- [Poupatempo/Detran-SP — Solicitar Autorização Prévia para Modificações no Veículo](https://www.poupatempo.sp.gov.br/carta/164A8FA3-1786-4544-981D-30E0C543EAF4): autorização prévia para transformação e documentação inicial.
- [Poupatempo — Documentos adicionais](https://www.poupatempo.sp.gov.br/carta/2084B43C-E42C-49EB-9607-495E24315996): notas fiscais, CSV/CAT quando necessários e laudo ECV quando o escopo não exigir CSV.
- [Portal oficial das Resoluções CONTRAN](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/resolucoes-contran): situação normativa e alterações posteriores.
- [Resolução CONTRAN nº 916/2022](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/resolucao-contran-no-916-de-28-de-marco-de-2022): regras gerais e referência aos Anexos IV e V.
- [Anexo IV da Resolução 916/2022](https://www.gov.br/transportes/pt-br/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf): transformações sujeitas a homologação compulsória; exige conferência da redação vigente.

## Critérios usados

- `Obrigatório`: consta expressamente na fonte para o escopo indicado.
- `Condicional`: depende do tipo exato da alteração, veículo, etapa ou enquadramento.
- `A_CONFIRMAR`: a consulta inicial não foi suficiente para uma regra segura por item.
- `Dispensado`: somente quando a fonte consultada afirma a dispensa para aquele escopo; não significa dispensa de autorização, vistoria ou outros documentos.
- A carta do Poupatempo informa que a autorização prévia deve preceder a alteração e que, quando não houver CSV, o procedimento ainda pode exigir vistoria ECV. Não se deve confundir ausência de CSV com dispensa de todo o processo.

## Itens do catálogo

| Código / nome comercial | Modificação ou transformação / categorias | Autorização / CSV / ECV | CAT / CCT / documentos / limites | Perguntas e combinação | Situação |
|---|---|---|---|---|---|
| `SUSPENSION_LOWERING` — Rebaixamento de suspensão | Modificação; categorias e escopo exatos a confirmar | Autorização: Condicional; CSV: Condicional; ECV: Condicional | NF peças/serviço e limites técnicos: A confirmar | Altura, contato, instalação, rodas/pneus e conjunto do processo; combinação: A confirmar | A_CONFIRMAR; manter no fluxo de suspensão |
| `SUSPENSION_LIFT` — Elevação / Kit Lift | Modificação ou transformação: A confirmar; categorias: A confirmar | Autorização/CSV/ECV: A confirmar | PBT, limites físicos e documentação: A confirmar | Tipo, altura, contato, PBT e alteração conjunta: A confirmar | A_CONFIRMAR |
| `SUSPENSION_OTHER` — Outras alterações de suspensão | Modificação; enquadramento: A confirmar | Autorização/CSV/ECV: A confirmar | Descrição, NF e limites: A confirmar | Descrição obrigatória e análise individual | A_CONFIRMAR |
| `WHEELS_TIRES` — Rodas e pneus | Modificação; aplicação exata por categoria: A confirmar | Autorização: Obrigatório antes da alteração; CSV: Dispensado no exemplo geral da carta; ECV: Condicional/normalmente necessário | NF, medidas e limites: Condicional; CAT/CCT: A confirmar | Medidas, contato, para-lamas e diâmetro; pode ser solicitado sem suspensão | A_CONFIRMAR; fonte indica ausência de CSV específico em certos escopos |
| `GNV_INSTALLATION` — Instalação de GNV | Modificação/transformação: A confirmar; categorias: A confirmar | Autorização/CSV/ECV: Condicional | CAT/CCT, certificado do sistema, NF e inspeção: A confirmar | Combustível, sistema, instalação e documentos; combinação: A confirmar | A_CONFIRMAR |
| `GNV_REMOVAL` — Retirada de GNV | Modificação; categorias: A confirmar | Autorização/CSV/ECV: Condicional | Comprovação da retirada e documentos: A confirmar | Combustível anterior, retirada e vistoria | A_CONFIRMAR |
| `FUEL_CHANGE` — Alteração de combustível | Modificação; categorias: A confirmar | Autorização/CSV/ECV: Condicional | CAT/CCT, NF e limites: A confirmar | Combustível original/novo e sistema instalado | A_CONFIRMAR |
| `SECURITY_ARMOR_INSTALLATION` — Instalação de blindagem | Modificação/transformação: A confirmar; categorias: A confirmar | Autorização/CSV/ECV: Condicional | CAT, certificado/empresa, NF e documentos: A confirmar | Blindagem de fábrica ou posterior, nível e origem | A_CONFIRMAR |
| `SECURITY_ARMOR_REMOVAL` — Retirada de blindagem | Modificação; categorias: A confirmar | Autorização/CSV/ECV: Condicional | Documentos da retirada e inspeção: A confirmar | Situação original, retirada e atualização cadastral | A_CONFIRMAR |
| `POWER_CHANGE` — Alteração de potência | Modificação ou transformação: A confirmar; categorias: A confirmar | Autorização/CSV/ECV: Condicional | Anexo IV/V, CAT/CCT e limites: A confirmar | Potência original/pretendida, combustível e motor; combinação: A confirmar | A_CONFIRMAR; não confundir com cadastro de motor |
| `CYLINDER_CHANGE` — Alteração de cilindrada | Modificação ou transformação: A confirmar; categorias: A confirmar | Autorização/CSV/ECV: Condicional | CAT/CCT, NF e limites: A confirmar | Cilindrada original/pretendida e conjunto mecânico | A_CONFIRMAR |
| `BODY_CHANGE` — Alteração de carroceria | Inclusão/substituição ou transformação conforme o equipamento e a classificação resultante; não classificar genericamente | Autorização/CSV/ECV: Condicional | Documentação do equipamento, projeto e limites: A confirmar; data de 07/05/2002 depende do art. 15 | Carroceria atual/nova, condição, homologação e processo separado | A_CONFIRMAR |
| `MOTORHOME_CONVERSION` — Conversão para motorcasa | Transformação somente quando o enquadramento aplicável assim caracterizar; não confundir com camper removível | Autorização/CSV/ECV: Condicional | CAT, equipamentos e limites: A confirmar | Empresa especializada, CAT, equipamentos e processo separado | A_CONFIRMAR |
| `CHASSIS_LENGTHENING` — Alongamento de chassi | Alteração de chassi abrangida ou não pelo item 39; não classificar todo caso como transformação | Autorização/CSV/ECV: Condicional | Medidas, construção, materiais e limites: A confirmar | Chassi independente/monobloco, medidas conhecidas e processo separado | A_CONFIRMAR |
| `CHASSIS_SHORTENING` — Encurtamento de chassi | Alteração de chassi abrangida ou não pelo item 39; não classificar todo caso como transformação | Autorização/CSV/ECV: Condicional | Medidas, construção, materiais e limites: A confirmar | Chassi independente/monobloco, medidas conhecidas e processo separado | A_CONFIRMAR |
| `AXLE_ADDITION` — Inclusão de eixo | Inclusão de eixo sujeita ao art. 12/item 42 quando aplicável; não classificar todo caso como transformação | Autorização/CSV/ECV: Condicional | Eixo novo/usado, comprimento e limites: A confirmar | Quantidades, tipo, condição, semirreboque e processo separado | A_CONFIRMAR |
| `PCD_ADAPTATION` — Adaptação para PCD | Modificação; categorias: A confirmar | Autorização/CSV/ECV: Condicional | Projeto, NF, laudo e documentos: A confirmar | Adaptação, condutor, equipamento e compatibilidade | A_CONFIRMAR |
| `DRIVING_SCHOOL_CONTROLS_INSTALLATION` — Comandos de autoescola | Modificação; categorias: A confirmar | Autorização/CSV/ECV: Condicional | NF, laudo e documentos: A confirmar | Equipamento, instalação e finalidade | A_CONFIRMAR |
| `DRIVING_SCHOOL_CONTROLS_REMOVAL` — Retirada de comandos de autoescola | Modificação; categorias: A confirmar | Autorização/CSV/ECV: Condicional | Comprovação da retirada: A confirmar | Situação anterior e atualização cadastral | A_CONFIRMAR |
| `PASSENGER_CAPACITY_CHANGE` — Alteração da capacidade de passageiros | Modificação ou transformação; categorias: A confirmar | Autorização/CSV/ECV: Condicional | Lotação e limites da Resolução aplicável: A confirmar | Número de assentos, PBT e classificação; pode exigir processo separado | A_CONFIRMAR |
| `COLOR_CHANGE` — Mudança de cor | Modificação; aplicação geral sujeita ao escopo oficial | Autorização: Obrigatório antes da alteração; CSV: Dispensado no exemplo geral; ECV: Condicional | NF/declaração e atualização cadastral: Condicional; CAT/CCT: A confirmar | Cor original/nova, envelopamento e combinação: A confirmar | Parcialmente confirmado; não automatizar além da fonte |
| `WRAPPING` — Envelopamento | Modificação; aplicação e limites: A confirmar | Autorização: Obrigatório antes da alteração; CSV: Dispensado no exemplo geral; ECV: Condicional | Material, cor predominante e comprovação: A confirmar | Cor declarada, área coberta e combinação com mudança de cor | Parcialmente confirmado |
| `LOAD_DEVICE_CHANGE` — Dispositivo de carga | Modificação/transformação: A confirmar; categorias: A confirmar | Autorização: Condicional; CSV: Dispensado no exemplo citado para dispositivo de carga em transporte remunerado; ECV: Condicional | NF, finalidade, CMT/PBT e CAT/CCT: A confirmar | Tipo, capacidade, finalidade remunerada e combinação | Parcialmente confirmado |
| `SPECIES_COLLECTION` — Alteração para coleção | Modificação; categorias e requisitos: A confirmar | Autorização: Condicional; CSV: Dispensado no exemplo geral; ECV: Condicional | Certificação de coleção, documentos e critérios: A confirmar | Espécie, finalidade e elegibilidade | Parcialmente confirmado |
| `SPECIES_COMPETITION` — Alteração para competição | Modificação; categorias e requisitos: A confirmar | Autorização: Condicional; CSV: Dispensado no exemplo geral; ECV: Condicional | Documentos e critérios de competição: A confirmar | Espécie, finalidade e uso | Parcialmente confirmado |
| `SPECIES_OTHER` — Outras alterações de espécie | Modificação ou transformação: A confirmar | Autorização/CSV/ECV: A confirmar | Documentação, CAT/CCT e limites: A confirmar | Espécie atual/nova e processo separado | A_CONFIRMAR |
| `OTHER_MODIFICATION` — Outra modificação | Enquadramento por descrição; não presumir | Autorização/CSV/ECV/CAT/CCT: A confirmar | Descrição e documentos conforme análise | Descrição distinta e incompatibilidades; sempre análise manual | A_CONFIRMAR |

## Complemento da Fase 3.20 C.4 — formulários restantes

Os componentes React são formulários de coleta preliminar e não alteram o enquadramento jurídico do catálogo. Todos os códigos abaixo permanecem em análise especializada/manual, com descrições e documentos sujeitos à configuração persistida e ao caso concreto:

- `PCD_ADAPTATION`: finalidade, instalação/retirada, estrutura, segurança, notas fiscais e descrição; não coleta a deficiência do cliente.
- `DRIVING_SCHOOL_CONTROLS_INSTALLATION` e `DRIVING_SCHOOL_CONTROLS_REMOVAL`: operação definida pelo código; não presume duplo comando para todo veículo.
- `PASSENGER_CAPACITY_CHANGE`: lotação atual/pretendida, rearranjo, cintos, notas e descrição; igualdade não é tratada como alteração automática.
- `BODY_CHANGE`: carroceria atual/nova, condição, data do equipamento, notas, homologação e descrição; a data do equipamento não é o ano do veículo.
- `CHASSIS_LENGTHENING` e `CHASSIS_SHORTENING`: construção, medidas opcionais, materiais e serviço; monobloco não recebe regra automática de caminhão.
- `AXLE_ADDITION`: quantidade, condição, tipo, notas e comprimento de semirreboque quando pertinente; eixo usado não é aprovado automaticamente.
- `MOTORHOME_CONVERSION`: empresa especializada, CAT, equipamentos, serviço e descrição; não é combinado automaticamente com processos distintos.
- `LOAD_DEVICE_CHANGE`: comercializado como “Regularização de dispositivo de carga — Motofrete” para coleta orientada; categoria de automóvel/caminhão não recebe aprovação por esse escopo.
- `SPECIES_OTHER`: espécie atual, pretendida e descrição livre; não presume dispensa de homologação.

Status da fase: formulário implementado; requisitos jurídicos, disponibilidade comercial, preços, comissões e publicação do serviço permanecem `A_CONFIRMAR` até conferência administrativa. As fontes oficiais continuam sendo [Resolução CONTRAN 916/2022 e Anexo V](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf), [Resolução CONTRAN 957/2022](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9572022.pdf) e [Código de Trânsito Brasileiro](https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm); a matriz não constitui parecer jurídico.

### Atualizações normativas verificadas

Na lista oficial consultada do CONTRAN, a Resolução 1020/2025 aparece como vigente para formação de condutores e revoga normas anteriores sobre aprendizagem, e a Resolução 1021/2026 aparece como alteração do Anexo IV da Resolução 916/2022. Por isso, comandos de autoescola, carroceria, chassi, eixos e demais enquadramentos continuam `A_CONFIRMAR` até a conferência da redação vigente aplicável ao caso concreto; nenhum formulário desta fase converte essas referências em aprovação automática.

## Transformação e modificação no mesmo processo

A carta de serviços do Detran-SP/Poupatempo e o enquadramento normativo precisam ser confrontados individualmente antes de combinar itens. O sistema pode registrar várias intenções, mas esta fase não presume que possam ser protocoladas juntas. Quando houver possibilidade de processos distintos, o resultado deve indicar análise manual e não somar automaticamente taxas únicas como se houvesse um único processo.

## Decisão de implementação da Fase 3.20

Esta matriz é informativa e não é consumida pelo avaliador como regra legal. A interface permite registrar as informações e o backend preserva os itens; enquanto `legal_status` não for `CONFIRMED`, o resultado é encaminhado para análise manual. Nenhuma Migration 013 foi importada ou criada nesta fase.
