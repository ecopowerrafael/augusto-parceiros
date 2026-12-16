export const INITIAL_POWER_OF_ATTORNEY_CODE = 'PROCURACAO_REGULARIZACAO_VEICULAR'
export const INITIAL_POWER_OF_ATTORNEY_NAME = 'Procuração para regularização veicular'
export const INITIAL_POWER_OF_ATTORNEY_SERVICE_CODES = ['ENGINE_REGISTRATION', 'ENGINE_NO_INVOICE', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS', 'VEHICLE_TRANSFER']
export const INITIAL_POWER_OF_ATTORNEY_REQUIRED_FIELDS = [
  'requerente.nome', 'requerente.cpf', 'endereco.completo',
  'procurador.nome', 'procurador.nacionalidade', 'procurador.estado_civil', 'procurador.profissao', 'procurador.cpf', 'procurador.rg', 'procurador.orgao_expedidor', 'procurador.uf_expedicao', 'procurador.endereco',
  'veiculo.marca_modelo', 'veiculo.placa', 'veiculo.renavam',
  'processo.cidade', 'processo.data'
]
export const INITIAL_POWER_OF_ATTORNEY_CONTENT = `PROCURAÇÃO PARTICULAR

PARA REPRESENTAÇÃO ADMINISTRATIVA E REGULARIZAÇÃO VEICULAR

OUTORGANTE: {{requerente.nome}}, inscrito(a) no CPF sob o nº {{requerente.cpf}}, residente e domiciliado(a) em {{endereco.completo}}.

OUTORGADO: {{procurador.nome}}, {{procurador.nacionalidade}}, {{procurador.estado_civil}}, {{procurador.profissao}}, inscrito no CPF sob o nº {{procurador.cpf}}, portador do RG nº {{procurador.rg}}, expedido por {{procurador.orgao_expedidor}}/{{procurador.uf_expedicao}}, residente e domiciliado em {{procurador.endereco}}.

IDENTIFICAÇÃO DO VEÍCULO

Marca/Modelo: {{veiculo.marca_modelo}}

Placa: {{veiculo.placa}}

RENAVAM: {{veiculo.renavam}}

PODERES CONFERIDOS

Pelo presente instrumento particular de procuração, o(a) OUTORGANTE nomeia e constitui o OUTORGADO como seu legítimo procurador, conferindo-lhe poderes para representá-lo(a) perante os Departamentos Estaduais de Trânsito — DETRAN, Circunscrições Regionais de Trânsito — CIRETRAN, Secretaria Nacional de Trânsito — SENATRAN, demais órgãos e entidades da administração pública, empresas credenciadas de vistoria, instituições técnicas licenciadas e demais entidades relacionadas à documentação e regularização do veículo acima identificado.

Para tanto, confere poderes para solicitar, protocolar, instruir, acompanhar e concluir processos administrativos relativos à regularização veicular, incluindo cadastro, substituição, regularização e atualização de numeração de motor, solicitação de autorização para modificações de características veiculares, regularização de suspensão, alterações de características originais, atualização de dados cadastrais e demais procedimentos administrativos relacionados ao veículo identificado neste instrumento.

Poderá, ainda, apresentar e retirar documentos, preencher e assinar requerimentos administrativos cuja representação seja admitida, solicitar informações, certidões, autorizações e documentos veiculares, atender exigências, prestar esclarecimentos, apresentar manifestações, pedidos de reconsideração e recursos administrativos, acompanhar protocolos, solicitar correções cadastrais e praticar os demais atos necessários ao fiel cumprimento deste mandato.

Os poderes ora conferidos restringem-se à representação administrativa e à regularização documental do veículo identificado. Quando o serviço contratado for comunicação de venda ou transferência digital, ficam limitados aos atos administrativos e ao canal oficial admitido pelo Detran-SP para esse procedimento. Em qualquer hipótese, não abrangem venda, alienação por iniciativa do procurador, constituição de gravames, contratação de financiamentos ou recebimento de valores em nome do(a) OUTORGANTE.

A presente procuração terá validade de 1 (um) ano a contar da data de sua assinatura, podendo ser revogada a qualquer tempo pelo(a) OUTORGANTE.

{{processo.cidade}}, {{processo.data}}.


________________________________________

{{requerente.nome}}

OUTORGANTE

---

Fim do conteúdo jurídico.`

export const INITIAL_POWER_OF_ATTORNEY_SERVICE_LABELS = {
  ENGINE_REGISTRATION: 'Cadastro de motor',
  ENGINE_NO_INVOICE: 'Cadastro de motor sem nota fiscal',
  LOWERED_SUSPENSION: 'Regularização de suspensão',
  OTHER_MODIFICATIONS: 'Outras modificações veiculares',
  VEHICLE_TRANSFER: 'Transferência de veículo'
}
