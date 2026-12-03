# Regras de negócio

## Contratação para regularização

O Doc Motor oferece serviços de orientação e regularização de veículos, inclusive para veículos cuja modificação já foi realizada. A contratação do serviço não equivale à conclusão do procedimento perante o Detran nem garante sua aprovação.

Autorização prévia, CSV, ECV e documentos que possam ser obtidos durante o atendimento são etapas operacionais ou documentais, não bloqueios comerciais automáticos por si só. Quando forem necessários, devem aparecer como requisitos, ações ou pendências do fluxo existente. Bloqueios permanecem reservados a incompatibilidades técnicas, ausência de configuração comercial, serviço indisponível ou exigências efetivamente impeditivas identificadas pelo avaliador.

Respostas desconhecidas, incompatibilidades técnicas e modalidades sem confirmação normativa devem seguir para análise individual, sem transformar a análise manual em aprovação oficial.

As regras abaixo são política operacional inicial e precisam de validação antes de uso comercial definitivo.

- Recuperação de senha depende de SMTP completo e autenticado; falhas de configuração ou conexão não podem expor se uma conta existe.
- Documentos pessoais e de pedidos são privados, persistidos fora do diretório público e acessíveis apenas ao cliente, parceiro autorizado ou administrador conforme o vínculo do pedido.

- Motocicletas: mesma cilindrada = cadastro comum; diferente = bloquear orçamento automático; insuficiente = análise manual.
- Automóveis: mesma potência e cilindrada = cadastro comum; potência inferior ou superior até 10%, inclusive = modificação + inspeção ITL/CSV; superior a 10% = bloquear automático; mesma potência com cilindrada diferente e alteração de combustível = análise manual.
- Caminhões: diferença de potência não bloqueia automaticamente; alterações técnicas vão para análise administrativa; necessidade de ITL/CSV pendente.
- Categorias desconhecidas ficam em análise manual.
- Resultado de viabilidade nunca é garantia de aprovação pelo Detran.
- Dados técnicos ausentes ou inválidos não devem ser inventados.
- Serviços, formulários, cobranças, exigências e regras devem ser configuráveis por versão, sem lógica exclusiva de um serviço no React ou Express.
- Regras `DRAFT` só podem ser testadas no simulador administrativo; não liberam orçamento comercial.
- Cobranças condicionais são avaliadas no backend, deduplicadas por código e nunca somam item sem valor definido.
