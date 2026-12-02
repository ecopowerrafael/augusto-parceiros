# Homologação — Outras Modificações (0.10.10)

Este documento registra a preparação da homologação do serviço `OTHER_MODIFICATIONS`. O catálogo persistido em `vehicle_modifications` é a fonte de verdade; esta etapa não altera o status jurídico dos itens, não cria aprovação legal e não executa SQL remoto.

## Fluxo implementado

- O orçamento público de `OTHER_MODIFICATIONS` usa `evaluateModifications`, o mesmo avaliador híbrido do fluxo autenticado, em vez do simulador genérico.
- A validação considera catálogo, categoria, UF, descrições, duplicidades, itens proibidos, conformidade e cobranças persistidas no backend.
- Resultado comercial disponível gera orçamento persistente; resultado indefinido ou pendente permanece `ANALYSIS_REQUIRED` e oferece `Solicitar análise` pelo WhatsApp configurado.
- O catálogo administrativo continua acessível em `/admin/catalogo-modificacoes`; a configuração comercial continua em `/admin/servicos-e-precos`.
- Não foram alterados preços, comissões, regras técnicas, migrations ou dados persistidos.

## Matriz dos 27 itens persistidos

| Código | Tema | Campos/requisitos principais | Resultado padrão desta etapa |
|---|---|---|---|
| `SUSPENSION_LOWERING` | Rebaixamento | altura, contato, instalação, rodas/pneus | análise conforme catálogo; não confundir com suspensão contratada |
| `SUSPENSION_LIFT` | Elevação / kit lift | tipo, altura, contato, PBT | `A_CONFIRMAR` / análise manual |
| `SUSPENSION_OTHER` | Outra suspensão | descrição obrigatória | `A_CONFIRMAR` / análise manual |
| `WHEELS_TIRES` | Rodas e pneus | medidas, contato, limites, diâmetro | pode ser solicitado sem suspensão; incompatibilidade vai para análise |
| `GNV_INSTALLATION` | Instalação de GNV | notas, empresa registrada, componentes | análise conforme documentos e catálogo |
| `GNV_REMOVAL` | Retirada de GNV | retirada e vistoria | análise conforme documentos e catálogo |
| `FUEL_CHANGE` | Alteração de combustível | combustível original/novo, motor e notas | análise manual quando não confirmada |
| `SECURITY_ARMOR_INSTALLATION` | Instalação de blindagem | notas, nível e alteração estrutural | análise manual quando não confirmada |
| `SECURITY_ARMOR_REMOVAL` | Retirada de blindagem | retirada, notas e estrutura | análise conforme catálogo |
| `POWER_CHANGE` | Alteração de potência | valores original/pretendido, motor e notas | limites técnicos não presumem aprovação |
| `CYLINDER_CHANGE` | Alteração de cilindrada | valores original/pretendido, motor e notas | limites técnicos não presumem aprovação |
| `BODY_CHANGE` | Alteração de carroceria | carroceria, equipamento, homologação | processo separado/análise manual |
| `MOTORHOME_CONVERSION` | Conversão para motorcasa | empresa, CAT, equipamentos | processo separado/análise manual |
| `CHASSIS_LENGTHENING` | Alongamento de chassi | construção, medidas e materiais | análise manual |
| `CHASSIS_SHORTENING` | Encurtamento de chassi | construção, medidas e materiais | análise manual |
| `AXLE_ADDITION` | Inclusão de eixo | quantidade, tipo, condição e medidas | análise manual |
| `PCD_ADAPTATION` | Adaptação PCD | equipamento, instalação e compatibilidade | análise manual |
| `DRIVING_SCHOOL_CONTROLS_INSTALLATION` | Comandos de autoescola | equipamento, finalidade e notas | análise manual |
| `DRIVING_SCHOOL_CONTROLS_REMOVAL` | Retirada de comandos | situação anterior e retirada | análise manual |
| `PASSENGER_CAPACITY_CHANGE` | Alteração de lotação | capacidade, assentos e segurança | análise manual |
| `COLOR_CHANGE` | Mudança de cor | tipo, nova cor, abrangência e realização | triagem declarativa; não é garantia legal |
| `WRAPPING` | Envelopamento | material, cor, área e comprovação | triagem declarativa; não é garantia legal |
| `LOAD_DEVICE_CHANGE` | Dispositivo de carga | tipo, capacidade e finalidade | análise manual |
| `SPECIES_COLLECTION` | Veículo de coleção | ano, originalidade, CVCOL e documentos | análise manual |
| `SPECIES_COMPETITION` | Veículo de competição | modalidade, alterações e uso | sempre especializado/manual |
| `SPECIES_OTHER` | Outra espécie | espécie atual/pretendida e descrição | análise manual |
| `OTHER_MODIFICATION` | Outra modificação | descrição distinta e documentos aplicáveis | sempre análise manual |

Os códigos acima são os 27 itens associados pelo SQL canônico da Migration 010. O status efetivo, escopo por categoria/UF, documentos e referências devem ser conferidos pelo proprietário no painel antes de qualquer publicação comercial. Itens `A_CONFIRMAR`, respostas negativas ou desconhecidas e combinações sem compatibilidade confirmada não devem gerar promessa de aprovação.

### Como ler a matriz

- **Previsto no catálogo inicial:** os 27 códigos acima são os itens previstos pelo SQL canônico e pela configuração histórica do projeto.
- **Efetivamente confirmado no banco:** não foi consultado o banco remoto nesta missão; portanto nenhum item é declarado como confirmado no banco por este documento.
- **`legal_status = CONFIRMED`:** somente o valor persistido no catálogo pode demonstrar essa condição. O código não altera esse campo e a homologação deve conferir cada registro no painel.
- **Análise manual:** itens `A_CONFIRMAR`, `requires_manual_review = 1`, respostas negativas/desconhecidas, outros estados ou combinações sem compatibilidade confirmada permanecem `ANALYSIS_REQUIRED`.
- **Revisão normativa:** referências legais e enquadramentos sujeitos a atualização continuam pendentes de revisão administrativa especializada.

Nenhum dos 27 itens deve ser apresentado como homologado juridicamente apenas por estar listado nesta matriz.

## Roteiro de homologação

1. Em `/admin/catalogo-modificacoes`, revisar cada item, status, categoria, UF, exigência de descrição, documentos, CSV/ECV e referência oficial.
2. Em `/admin/servicos-e-precos`, verificar o serviço, cobranças, versão publicada e disponibilidade para cliente/parceiro.
3. Testar orçamento público, cliente autenticado e parceiro com uma modificação, múltiplas modificações, rodas/pneus, GNV, combustível, blindagem, potência, cilindrada e cor.
4. Repetir com São Paulo e outro estado, placa antiga e Mercosul, respostas favoráveis, negativas e desconhecidas.
5. Confirmar que pendências mostram análise manual, que o WhatsApp usa apenas dados permitidos e que nenhum contrato/pagamento é criado quando o resultado é indefinido.
6. Recuperar o orçamento, conferir PDF e validar que valores, documentos e mensagens permanecem no snapshot.

## Limitações reais

- Não houve execução de SQL remoto nem consulta ao banco da Hostinger nesta implementação.
- A validade legal, disponibilidade operacional do suporte e homologação visual autenticada ainda dependem do proprietário.
- A suíte automatizada cobre o avaliador e o endpoint público com mocks controlados; isso não substitui a homologação online.
- A versão permanece em `staging`, com indexação desabilitada e Mercado Pago em `TEST`.
