/* global console */
import fs from 'node:fs/promises'
import path from 'node:path'
import { buildDocumentValues, generateDocumentPdf } from '../server/document-generation.js'
import { INITIAL_POWER_OF_ATTORNEY_CODE, INITIAL_POWER_OF_ATTORNEY_CONTENT, INITIAL_POWER_OF_ATTORNEY_NAME } from '../server/power-of-attorney-template.js'

const outputDir = path.resolve('docs/exemplos/procuracoes')
const examples = [
  ['cadastro-motor', 'ENGINE_REGISTRATION', 'Cadastro de motor'],
  ['regularizacao-suspensao', 'LOWERED_SUSPENSION', 'Regularização de suspensão'],
  ['outras-modificacoes', 'OTHER_MODIFICATIONS', 'Outras modificações veiculares'],
]

const template = (serviceName) => ({
  code: `EXEMPLO_PROC_${serviceName.toUpperCase().replace(/[^A-Z]+/g, '_')}`,
  documentType: 'POWER_OF_ATTORNEY',
  contentText: `EXEMPLO SEM VALIDADE JURÍDICA\n\nPROCURAÇÃO PARA REGULARIZAÇÃO VEICULAR\n\nOUTORGANTE\nNome: {{requerente.nome}}\nRG e órgão expedidor: {{requerente.rg}}\nCPF: {{requerente.cpf}}\nEndereço: {{endereco.completo}}\n\nOUTORGADO\nNome: {{procurador.nome}}\nNacionalidade: {{procurador.nacionalidade}}\nEstado civil: {{procurador.estado_civil}}\nProfissão: {{procurador.profissao}}\nRG e órgão expedidor: {{procurador.rg}}\nCPF: {{procurador.cpf}}\nEndereço: {{procurador.endereco}}\n\nIDENTIFICAÇÃO DO VEÍCULO\nMarca/modelo: {{veiculo.marca_modelo}}\nPlaca: {{veiculo.placa}}\nRENAVAM: {{veiculo.renavam}}\nChassi: {{veiculo.chassi}}\nAno fabricação/modelo: {{veiculo.ano_fabricacao}} / {{veiculo.ano_modelo}}\nNúmero do motor: {{motor.numero_instalado}}\n\nSERVIÇO\n{{processo.servico}}\n\nPODERES\nPoderes específicos conforme o procedimento e o modelo documental aprovado no Doc Motor. Este exemplo não define poderes jurídicos e não pode ser utilizado para representação.\n\nENCERRAMENTO\nMunicípio e data de emissão: {{processo.cidade}}, {{processo.data}}\n\n\n____________________________________________\nAssinatura do outorgante\n\nDocumento de exemplo sem validade jurídica. Não contém e-mail ou telefone.`
})

const valuesFor = (serviceCode, serviceName) => buildDocumentValues({
  order: { service_code: serviceCode, service_name: serviceName, vehicle_plate: 'ABC1D23' },
  operationalData: {
    partes: { nome: 'Maria Exemplo', cpf: '529.982.247-25', rg: '12.345.678-9' },
    endereco: { logradouro: 'Rua dos Exemplos', numero: '100', bairro: 'Centro', municipio: 'São Paulo', uf: 'SP', cep: '01000-000' },
    veiculo: { marca: 'Marca Exemplo', modelo: 'Modelo Demonstrativo', placa: 'ABC1D23', renavam: '12345678901', chassi: '9BWZZZ377VT004251', ano_fabricacao: '2020', ano_modelo: '2021' },
    motor: { numero_instalado: 'MOTOR-EXEMPLO-001' },
  },
  representative: { full_name: 'Representante Exemplo', nationality: 'Brasileiro', marital_status: 'Casado', profession: 'Despachante', cpf: '111.444.777-35', rg: '98.765.432-1', address: 'Avenida Institucional, 200, São Paulo/SP' },
  process: { poderes: 'Conforme modelo documental aprovado' },
})

await fs.mkdir(outputDir, { recursive: true })
for (const [fileName, serviceCode, serviceName] of examples) {
  const bytes = await generateDocumentPdf({ template: template(serviceName), values: valuesFor(serviceCode, serviceName) })
  await fs.writeFile(path.join(outputDir, `${fileName}.pdf`), bytes)
}
const initialTemplate = {
  code: INITIAL_POWER_OF_ATTORNEY_CODE,
  name: INITIAL_POWER_OF_ATTORNEY_NAME,
  documentType: 'POWER_OF_ATTORNEY',
  contentText: `EXEMPLO — SEM VALIDADE JURÍDICA\n\n${INITIAL_POWER_OF_ATTORNEY_CONTENT}`
}
const initialBytes = await generateDocumentPdf({ template: initialTemplate, values: valuesFor('ENGINE_REGISTRATION', 'Cadastro de motor') })
await fs.writeFile(path.join(outputDir, 'procuracao-regularizacao-veicular.pdf'), initialBytes)
console.log(`Generated ${examples.length + 1} power-of-attorney examples in ${outputDir}`)
