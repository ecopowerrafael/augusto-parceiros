# Homologação completa de modificações — 0.10.17

Documento de preparação para homologação. A matriz abaixo descreve o comportamento implementado; não é declaração de aprovação oficial pelo Detran.

Fontes oficiais consultadas: [Resolução CONTRAN 916/2022](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf), [lista de resoluções do CONTRAN/SENATRAN](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes), [orientações do INMETRO para GNV](https://www.gov.br/inmetro/pt-br/assuntos/avaliacao-da-conformidade/gnv) e [serviços de alteração de características do Poupatempo](https://www.poupatempo.sp.gov.br/).

## Matriz consolidada

| Modalidade | Disponibilidade | Caminho automático | Análise individual | Requisitos operacionais e referência | Configuração comercial |
|---|---|---|---|---|---|
| COLOR_CHANGE | Ativa por padrão | Cor atual/nova e cobertura compatíveis | Dados contraditórios ou UF fora do escopo | Características; Res. 916/2022, art. 14 | Cobrança persistida |
| WRAPPING | Ativa por padrão | Cor e cobertura compatíveis | Exceção técnica ou dados incompletos | Características; Res. 916/2022, art. 14 | Cobrança persistida |
| WHEELS_TIRES | Ativa por padrão | Medidas/tolerância e conformidade compatíveis | UNKNOWN incompleto, contato ou projeção incompatível | Rodas, pneus e vistoria quando aplicável | Cobrança persistida |
| GNV_INSTALLATION | Ativa por padrão | Dados estruturados compatíveis | Equipamento, documentação ou categoria inconclusivos | Certificação e inspeção conforme INMETRO | Cobrança persistida |
| GNV_REMOVAL | Ativa por padrão | Remoção declarada e compatível | Resíduo estrutural/documental | Procedimento e inspeção conforme INMETRO | Cobrança persistida |
| FUEL_CHANGE | Ativa por padrão | Combustível original/pretendido compatíveis | Combinação não reconhecida | Características e inspeção aplicável | Cobrança persistida |
| SECURITY_ARMOR_INSTALLATION | Ativa por padrão | Dados de proteção e estrutura compatíveis | Peso, categoria ou documentação inconclusivos | Características, segurança e vistoria | Cobrança persistida |
| SECURITY_ARMOR_REMOVAL | Ativa por padrão | Remoção compatível | Alteração estrutural inconclusiva | Características e vistoria | Cobrança persistida |
| POWER_CHANGE | Ativa por padrão | Valores original/pretendido dentro do caminho conhecido | Categoria ou diferença fora do conhecimento implementado | Dados do motor e características | Cobrança persistida |
| CYLINDER_CHANGE | Ativa por padrão | Cilindradas e categoria compatíveis | Transformação não reconhecida | Dados do motor e características | Cobrança persistida |
| SPECIES_COLLECTION | Ativa por padrão | Idade/classificação informadas | Certificação ou classificação inconclusiva | Certificação de coleção quando aplicável | Cobrança persistida |
| BODY_CHANGE | Ativa por padrão | Transição de carroceria conhecida | Estrutura, espécie ou exceção documental | Carroceria atual/pretendida; Res. 916/2022 | Cobrança persistida |
| PCD_ADAPTATION | Ativa por padrão | Condução/transporte e equipamento conhecidos | Segurança ou estrutura inconclusiva | Adaptação e vistoria aplicável | Cobrança persistida |
| PASSENGER_CAPACITY_CHANGE | Ativa por padrão | Lotação, bancos e cintos compatíveis | Layout ou segurança inconclusivos | Lotação original/pretendida | Cobrança persistida |
| LOAD_DEVICE_CHANGE | Ativa por padrão | Tipo de dispositivo conhecido | Motofrete, estrutura ou carroceria inconclusos | Dispositivo e característica alterada | Cobrança persistida |
| DRIVING_SCHOOL_CONTROLS_INSTALLATION | Ativa | Não automático por insuficiência normativa no catálogo | Sempre que houver requisito específico | Comandos, segurança e procedimento vigente | Cobrança persistida |
| DRIVING_SCHOOL_CONTROLS_REMOVAL | Ativa | Não automático | Sempre que houver requisito específico | Remoção e recomposição do veículo | Cobrança persistida |
| CHASSIS_LENGTHENING | Ativa | Não automático | Medidas/estrutura exigem análise | Dimensões, tipo construtivo e CAT quando aplicável | Cobrança persistida |
| CHASSIS_SHORTENING | Ativa | Não automático | Medidas/estrutura exigem análise | Dimensões, tipo construtivo e CAT quando aplicável | Cobrança persistida |
| AXLE_ADDITION | Ativa | Não automático | Quantidade, carga ou estrutura inconclusivas | Eixos, dimensões e pesos | Cobrança persistida |
| MOTORHOME_CONVERSION | Ativa | Não automático | Motorcasa/camper/trailer e CAT | Tipo, lotação, estrutura, pesos e dimensões | Cobrança persistida |
| SPECIES_COMPETITION | Ativa | Não automático | Regra excepcional e finalidade esportiva | Espécie, finalidade e documentação | Cobrança persistida |
| SPECIES_OTHER | Ativa | Não automático | Caso não coberto por regra específica | Espécie pretendida e documentação | Cobrança persistida |
| OTHER_MODIFICATION | Ativa | Não automático | Descrição excepcional | Descrição e documentos necessários | Cobrança persistida |
| SUSPENSION_FIXED | Existente | Fluxo de suspensão preservado | Respostas desconhecidas/incompatíveis | Altura, contato e características | Configuração existente |
| SUSPENSION_AIR | Existente | Fluxo de suspensão preservado | Respostas desconhecidas/incompatíveis | Tipo de suspensão e checklist | Configuração existente |
| SUSPENSION_LIFT | Existente | Fluxo de suspensão preservado | Respostas desconhecidas/incompatíveis | Kit lift, altura e checklist | Configuração existente |

As 15 modalidades com `AUTOMATIC_WITH_REQUIREMENTS` são: COLOR_CHANGE, WRAPPING, WHEELS_TIRES, GNV_INSTALLATION, GNV_REMOVAL, FUEL_CHANGE, SECURITY_ARMOR_INSTALLATION, SECURITY_ARMOR_REMOVAL, POWER_CHANGE, CYLINDER_CHANGE, SPECIES_COLLECTION, BODY_CHANGE, PCD_ADAPTATION, PASSENGER_CAPACITY_CHANGE e LOAD_DEVICE_CHANGE. As demais permanecem disponíveis comercialmente, mas seguem análise individual.

## Configuração e evidências

- O catálogo administrativo permite alterar status, preço/cobrança, descrição, documentos, orientações, escopos e requisitos; a desativação intencional continua respeitada.
- Não foi necessária a Migration 027. A alteração usa o catálogo e o motor de regras existentes; nenhum registro remoto foi alterado.
- Os testes automatizados cobrem os caminhos existentes e regressões do catálogo. A confirmação de orçamento persistente de todas as 24 modalidades, PDF, WhatsApp e MariaDB real ainda depende da execução desta bateria e da homologação do proprietário.
- Ausência de autorização, CSV ou ECV não deve, isoladamente, impedir a contratação da assistência; esses itens continuam como requisitos operacionais quando aplicáveis.
