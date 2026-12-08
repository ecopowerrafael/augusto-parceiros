# Geração de resultados e documentos

## 0.14.1 — matriz oficial da declaração de procedência

O modelo `DECLARACAO_PROCEDENCIA_LICITA_MOTOR_DETRAN_SP` é um formulário `PDF_FORM` baseado no PDF oficial fornecido pelo proprietário (`server/assets/declaracao-procedencia-licita-detran-sp.pdf`). O arquivo original não é reconstruído: a geração aplica uma camada de texto com coordenadas normalizadas e preserva a página, identidade visual e conteúdo jurídico da matriz.

No painel `/admin/modelos-documentos`, o administrador usa `Carregar declaração oficial Detran-SP`, revisa o rascunho, anexa/substitui a matriz quando necessário, ajusta os campos sobre a prévia, testa o preenchimento e publica a versão. A rota administrativa usa o armazenamento privado existente; o navegador não expõe o arquivo para o cliente final. A configuração não exige migration nova.

Campos do Anexo III: nome completo, nome social opcional, RG, órgão expedidor, CPF, dados opcionais de pessoa jurídica, endereço, número do motor instalado, marca/modelo, placa, chassi e município/data da declaração. RENAVAM e informações de origem não são adicionados ao documento.

Antes da geração, o backend reutiliza os dados de CNH, CRLV, endereço e ficha operacional confirmados. Quando houver dados autoritativos conflitantes, a geração é bloqueada com indicação de revisão; não são inventados valores nem removidas divergências silenciosamente. A homologação visual do PDF preenchido e a validação com pedido real ainda dependem do proprietário.

## 0.14.0 — procedência condicional do motor

O checklist de pedidos de motor usa a resposta `engine.has_invoice` persistida no orçamento contratado. Quando a resposta é `YES`, a solicitação obrigatória é `ENGINE_INVOICE`, com o texto: `Envie a nota fiscal de aquisição do motor instalado no veículo. O documento será analisado pela nossa equipe.` Quando a resposta é `NO`, a solicitação é `ENGINE_ORIGIN_DECLARATION` e a nota fiscal não é solicitada. O código histórico `ENGINE_NO_INVOICE` é tratado como sem nota quando não existe resposta conflitante.

A declaração de procedência é gerada somente por modelo administrativo publicado do tipo `LEGAL_DECLARATION`, compatível com o serviço e com a UF. O fluxo reutiliza os dados operacionais confirmados, exige conferência humana, cria uma solicitação `ENGINE_ORIGIN_DECLARATION_SIGNED`, mantém o PDF em armazenamento privado e é idempotente por pedido/modelo/valores. O cliente ou parceiro pode visualizar, baixar, assinar e enviar o documento; a ajuda cria a tarefa operacional idempotente `LEGAL_DECLARATION_ASSISTANCE`. Nenhum texto jurídico é criado automaticamente sem modelo publicado.

Ao abrir um pedido antigo, o backfill consulta o snapshot do orçamento e cria apenas a exigência condicional ausente. Não remove documentos, não duplica solicitações ativas e não altera preço, pagamento, comissão ou histórico. Os contadores e a próxima ação vêm da checklist persistida e são atualizados após cada mutação, sem recarregar a página inteira.

## 0.11.14 — diagnóstico e interpretação estruturada

O extrator local mantém, por página, os elementos de texto do PDF.js com posição, tamanho e transformação, além das palavras/caixas/confiança fornecidas pelo Tesseract local. O interpretador agrupa linhas e candidatos por rótulo, proximidade, região e formato; valores divergentes, resíduos como `/VERSÃO` e campos rejeitados permanecem visíveis no diagnóstico para revisão humana.

No painel administrativo `/admin/documentos-operacionais`, a seção `Diagnóstico de leitura documental` permite selecionar documentos já anexados ao pedido e analisar localmente texto PDF.js, texto OCR, imagem enviada ao OCR, confiança, tempo, campos, origem, candidatos, ausências, rejeições e erros. O conteúdo bruto não é persistido nem transmitido a serviços externos.

CRLV prioriza placa, RENAVAM, chassi, marca/modelo e anos de fabricação/modelo; o ano de exercício não é usado como ano do veículo. Identificação prioriza nome, CPF, RG, órgão emissor e UF, evitando confundir o RG com `ÓRG. EMISSOR` e tratando MRZ apenas como sugestão de conferência. QR codes não são enviados a provedores externos nem usados para presumir dados.

Fixtures PDF fictícias reais cobrem CRLV em múltiplas colunas e identificação com rótulos compostos. A validação do motor OCR em navegador e de documentos reais continua pendente; não declarar reconhecimento homologado sem evidência.

### CNH Digital e OCR por regiões

Quando faltam campos da identificação, a leitura local pode complementar a página inteira com recortes normalizados da região frontal e da zona de leitura mecânica. Os recortes são processados pelo mesmo worker Tesseract, com imagem, resolução, confiança, tempo e candidatos separados no diagnóstico. O MRZ só pode sugerir o nome quando sua estrutura for compatível; não é fonte presumida de CPF ou RG. O QR Code permanece fora da interpretação automática e nenhuma tentativa de decifração externa é realizada.

Os recortes são heurísticos para acomodar formatos diferentes de CNH Digital e não substituem a conferência humana. O ambiente atual não executou OCR real de uma CNH Digital do proprietário nem comprovou a qualidade dos recortes em Chromium; essa homologação permanece pendente.

## 0.11.12 — estabilidade do OCR no navegador

O OCR local usa Tesseract.js `7.0.0` e os assets da mesma versão publicados em `public/tesseract`. As URLs são construídas a partir de `window.location.origin`, sem domínio fixo ou CDN; o worker é iniciado com `workerBlobURL: false` e o `corePath` aponta para o diretório local, permitindo a seleção das variantes LSTM SIMD/relaxed-SIMD compatíveis com o dispositivo. O idioma usa `por.traineddata` descompactado (`gzip: false`).

A inicialização possui limite de 30 segundos, cada página 45 segundos e a operação completa 120 segundos. Timeout, falha do worker, falha de WASM/idioma, cancelamento ou desmontagem encerram o worker quando possível, liberam a interface e mantêm dados já extraídos. O cliente pode cancelar a leitura, preencher manualmente, tentar novamente ou solicitar ajuda pela tarefa operacional existente. Nenhuma mensagem técnica ou documento é enviado a serviço externo.

Os testes verificam as URLs absolutas e a presença/estrutura dos assets, mas reconhecimento efetivo em Chromium e homologação com documentos reais dependem de execução no navegador/Hostinger e não devem ser declarados sem evidência.

## 0.11.11 — extração e revisão antes da procuração

O fluxo do cliente combina os documentos privados recebidos, sem enviá-los a serviços externos: PDF.js lê o texto digital e, quando faltam campos esperados, o Tesseract local em português processa as páginas renderizadas. O CRLV procura placa, RENAVAM, chassi, marca/modelo, ano de fabricação e ano do modelo; a identificação procura nome, CPF, RG, órgão emissor e UF. O ano de exercício não é usado como ano do veículo.

A tela de revisão é construída a partir do modelo esperado, e não somente dos campos encontrados. Assim, uma extração vazia ainda apresenta os campos editáveis para preenchimento manual, informa que os dados não foram identificados e mantém a geração desabilitada até nome, CPF, RG, dados do veículo e endereço estarem completos. A API recebe os nomes do contrato `confirmedFields` e continua rejeitando dados incompletos ou conflitantes.

O formulário é independente do sucesso do extrator: documentos anexados liberam a revisão, dados existentes da ficha e a placa do pedido são reaproveitados, e uma falha no segundo documento não descarta o primeiro resultado. O cliente pode tentar a leitura novamente ou usar `Solicitar ajuda da equipe`, que chama a tarefa operacional idempotente `POWER_OF_ATTORNEY_ASSISTANCE` do próprio pedido.

Profissão, nacionalidade, estado civil, e-mail, telefone e complemento do outorgante não são solicitados para modelos simplificados. O procurador continua vindo da configuração administrativa protegida. Divergências de titularidade, falhas de download, MIME inválido e falhas de OCR devem ser encaminhados à equipe; não há aprovação automática nem OCR externo.

## 0.11.6 — procuração operacional

### Configuração administrativa

Em `/admin/modelos-documentos`, o administrador deve configurar primeiro os dados do procurador em `/admin/dados-procurador`. Em seguida, use `Carregar modelo inicial de procuração`: a ação mostra a prévia, cria `PROCURACAO_REGULARIZACAO_VEICULAR` somente como `DRAFT`, é idempotente e não reativa modelos inativos nem substitui versões personalizadas. Revise serviço, UF, variáveis e campos obrigatórios, visualize o PDF de exemplo e publique somente após confirmação administrativa explícita. O botão `Desativar` preserva documentos já gerados.

O modelo inicial associa cadastro de motor, motor sem nota fiscal, suspensão e outras modificações. Os dados gerais do outorgante são nome, CPF, identificação quando disponível, endereço e veículo; profissão, nacionalidade, estado civil, e-mail, telefone e complemento não são obrigatórios. Dados completos do procurador vêm da configuração administrativa, mas e-mail e telefone nunca entram na procuração.

O arquivo `docs/exemplos/procuracoes/procuracao-regularizacao-veicular.pdf` é uma prévia preenchida com dados fictícios e a marca `EXEMPLO — SEM VALIDADE JURÍDICA`; ele não é um documento contratual nem substitui a publicação do modelo.

Pedidos pagos elegíveis de motor, suspensão e outras modificações recebem `POWER_OF_ATTORNEY` como requisito operacional idempotente. O cliente pode conferir dados extraídos localmente de CRLV/CNH e solicitar a geração somente após confirmação; o backend valida pedido, titularidade, modelo publicado, representante e campos permitidos. O PDF é privado, auditado e gerado de forma idempotente. A devolução assinada usa a solicitação documental `POWER_OF_ATTORNEY_SIGNED`; falhas podem abrir a tarefa operacional `POWER_OF_ATTORNEY_ASSISTANCE`. Não há OCR externo nem aprovação automática. Modelos simplificados podem incluir nacionalidade, estado civil, profissão e órgão expedidor quando esses dados estiverem disponíveis, mas complemento, e-mail e telefone não bloqueiam a geração; e-mail e telefone nunca são escritos no documento.

## Escopo da Fase 3.9

O simulador administrativo recebe um resultado visual reutilizável, sem exibir JSON bruto como apresentação principal. O resultado é derivado exclusivamente da resposta validada pelo avaliador declarativo do backend.

Documentos do simulador interno exibem `SIMULAÇÃO — SEM VALIDADE COMERCIAL`. Os fluxos operacionais e públicos usam `ORÇAMENTO`, mas continuam sem numeração enquanto não houver persistência; não geram pedido ou comissão automaticamente.

## Arquitetura

- `ServiceResultView` apresenta situação, dados analisados, cobranças, subtotal conhecido, documentos e diagnóstico técnico recolhido.
- `generateSimulationPdf` usa `pdf-lib`, sem Chromium, APIs pagas ou serviço externo. Gera A4 em texto selecionável, incorpora o logotipo oficial, usa azul/preto/cinza, cabeçalho em duas colunas, barras de seção, comparação técnica, tabela comercial, total destacado, documentos, observações e rodapé paginado.
- O modelo aceita identificador, responsável e parceiro reais quando o fluxo comercial persistido os fornecer; simulações exibem explicitamente `SIMULACAO` e não inventam códigos.
- Impressão usa a mesma representação visual e uma folha de estilo de impressão A4.
- Download e visualização geram o PDF a partir do mesmo modelo de resultado.
- Web Share API compartilha o arquivo quando `navigator.canShare({ files })` estiver disponível. Caso contrário, o PDF é baixado e o WhatsApp é aberto com orientação para anexá-lo.

## Privacidade e autorização

O componente está atualmente acessível no construtor administrativo protegido. O diagnóstico técnico fica recolhido e não deve ser reutilizado em documentos de cliente ou parceiro sem filtragem de dados internos. UUIDs, expressões declarativas, margens e comissões não são incluídos no PDF.

Contatos comerciais por perfil, códigos públicos persistentes e orçamentos comerciais numerados ainda dependem dos módulos futuros de orçamento e operação. A Fase 3.8 não inventa esses dados.

## Diagnóstico local da extração — 0.11.12

Em `/admin/documentos-operacionais`, o administrador autorizado encontra a ferramenta `Diagnóstico local da extração`. Ela recebe um arquivo selecionado no navegador e reutiliza `extractDocumentData`, o mesmo extrator empregado na jornada do cliente. O resultado separa informações do arquivo, páginas e texto do PDF.js, páginas/imagens/texto/confiança/tempo do Tesseract e o resultado final com origem, ausências e rejeições de validação.

O diagnóstico não chama APIs externas, não envia o texto para o servidor, não persiste o documento e não registra dados pessoais em logs. As imagens encaminhadas ao Tesseract são exibidas por URLs temporárias locais e liberadas quando o painel é limpo ou desmontado. A ferramenta é administrativa porque está dentro do shell protegido de documentos operacionais.

Na homologação online da 0.11.12, a versão implantada foi confirmada nos endpoints de saúde, runtime-config e manifest, em `staging`, com `allowIndexing=false` e `noindex`. O relato de somente a placa aparecer ainda não permite concluir se a causa é PDF.js, Tesseract, interpretação ou validação; o painel foi criado para distinguir essas quatro possibilidades com o documento real do proprietário, sem incorporá-lo ao repositório.

## Limitações homologadas

- O compartilhamento de arquivo depende do navegador e do sistema operacional.
- No desktop sem Web Share, o usuário deve anexar manualmente o PDF baixado.
- Os três exemplos visuais em `docs/exemplos/procuracoes/` usam dados fictícios identificados, foram gerados pelo mesmo gerador oficial e renderizados em PNG para inspeção. O vínculo com pedido persistido depende de modelo publicado e configuração administrativa.
- Validação visual final em Hostinger permanece manual quando o navegador automatizado não estiver disponível.

## 0.11.5 — procurador e snapshots

O procurador é configurado por administrador em `/admin/dados-procurador`. A geração utiliza modelos publicados e variáveis permitidas, registra template, versão, valores, hash, autor e data, e mantém o arquivo em armazenamento privado. A configuração posterior não reescreve documentos já gerados.

## 0.11.5 — vistoria do Cadastro de Motor

`ECV_REPORT` é o requisito canônico de laudo de vistoria veicular (ECV) para `ENGINE_REGISTRATION` e `ENGINE_NO_INVOICE`. Pedidos legados que contenham `INSPECTION_REPORT` são reconhecidos como equivalentes apenas nesse contexto: a aplicação não remove solicitações, arquivos, análises ou eventos existentes, evita novas pendências equivalentes e mantém documentos distintos disponíveis no histórico administrativo. A orientação detalhada é exibida no cartão do cliente e pode receber complemento da descrição persistida do documento; prazos de retorno gratuito só aparecem quando configurados, sem prazo fixado no React.

## Critérios de teste

Os testes verificam regras declarativas por categoria, modo manual sem placa doadora, filtragem de ações vazias, cenários de potência/combustível e geração de um PDF real com assinatura `%PDF-`. A inspeção visual local confirmou os três exemplos sem sobreposição, cortes ou páginas vazias.
