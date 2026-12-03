# Homologação — Grupo B (0.10.16)

Esta etapa prepara cinco modalidades do catálogo de modificações para triagem declarativa e orçamento persistente quando os dados técnicos e documentais forem favoráveis. A publicação não representa aprovação do Detran, Senatran, Inmetro ou de qualquer órgão público. Respostas desconhecidas, incompatíveis, documentos insuficientes e combinações fora do escopo permanecem em análise manual.

| Código | Modalidade | Dados estruturados | Caminho automático preliminar | Análise manual |
|---|---|---|---|---|
| `GNV_INSTALLATION` | Instalação de GNV | nota do serviço, registro Inmetro, nota dos componentes | veículo compatível, empresa registrada, documentação favorável | motocicletas/ciclomotores/triciclos, desconhecido ou documentação incompatível |
| `GNV_REMOVAL` | Retirada de GNV | nota do serviço, retirada ainda não realizada ou documentada | retirada sem conflito e documentação favorável | respostas desconhecidas, divergências e procedimento específico do veículo |
| `FUEL_CHANGE` | Alteração de combustível | combustível atual/novo, substituição do motor, notas e declaração quando aplicável | combustível diferente e permitido, sem troca de motor e documentação favorável | diesel/outro, mesmo combustível, troca de motor ou documentação incompleta |
| `SECURITY_ARMOR_INSTALLATION` | Instalação de blindagem | notas do serviço/materiais e alteração estrutural | sem alteração estrutural e documentação favorável | alteração estrutural, desconhecido, documentos incompletos ou caso de blindagem específico |
| `SECURITY_ARMOR_REMOVAL` | Retirada de blindagem | nota do serviço e alteração estrutural | sem alteração estrutural e documentação favorável | alteração estrutural, desconhecido ou divergência cadastral |

## Referências oficiais consultadas

- [Portal de Resoluções do CONTRAN/Senatran](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/resolucoes-contran), inclusive alterações posteriores.
- [Resolução CONTRAN nº 916/2022](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf) e [Anexo](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf).
- [Inmetro — instalação e utilização de sistemas GNV](https://www.gov.br/inmetro/pt-br/centrais-de-conteudo/noticias/informacoes-sobre-instalacao-e-utilizacao-de-sistemas-gnv).
- [Inmetro — inspeção de veículo blindado](https://www.gov.br/inmetro/pt-br/acesso-a-informacao/perguntas-frequentes/acreditacao/como-realizar-inspecao-em-veiculo-blindado).
- [Poupatempo/Detran-SP — alteração de características do veículo](https://servicos.sp.gov.br/fcarta/2084B43C-E42C-49EB-9607-495E24315996).

As fontes indicam procedimentos, inspeção e documentação que dependem do caso concreto. A aplicação preserva `legal_status`, categorias, referências e exigências persistidas; a homologação recomendada é exibida no catálogo administrativo e só é gravada após confirmação explícita. Não há Migration 027 ativa.

## Roteiro de homologação

1. Acessar **Administração → Catálogo de modificações** e conferir cada modalidade. A etapa não exige uma ação separada de homologação.
2. Conferir diferenças, categorias, referência oficial e orientação; confirmar individualmente somente quando a fundamentação for suficiente. A operação é auditada e não altera preços.
3. Se necessário, usar **Editar** para revisar descrição, status jurídico, autorização, CSV, ECV, análise manual, categorias, referências, orientações, documentos e cobranças vinculadas.
4. Testar um automóvel de São Paulo com respostas favoráveis para cada modalidade e confirmar orçamento persistente com valor, recuperação e PDF.
5. Repetir com respostas `UNKNOWN`, documentos ausentes, alteração estrutural, troca de motor e combustível incompatível; confirmar `ANALYSIS_REQUIRED`, total nulo e contato manual.
6. Confirmar que GNV instalação e retirada não aparecem como uma operação duplicada e que blindagem instalação/retirada mantêm exigências próprias.
7. Confirmar que nenhuma etapa de CSV, ECV, autorização ou CRLV é apresentada como concluída apenas pela simulação.

## Limitações

- A Migration 027 foi removida e não deve ser importada; a homologação é administrativa.
- Não houve execução em MariaDB real nem homologação visual autenticada.
- Não foram realizadas chamadas à Simples API, pagamentos ou contatos externos.
- Ambiente de entrega permanece staging, com noindex e Mercado Pago TEST.

