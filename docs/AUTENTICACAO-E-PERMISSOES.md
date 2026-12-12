# Autenticação e permissões

## 0.18.4 — Google Identity Services

O servidor valida o ID token com `google-auth-library`, verifica o e-mail confirmado e consome um desafio de dez minutos em uma única operação. O hash associa cookie HttpOnly, origem da instalação, finalidade, sessão quando houver e nonce. Tokens de identidade permanecem apenas em memória no navegador até a submissão. A autenticação continua usando sessões locais.

| Operação | Autorização |
|---|---|
| Login Google | Identidade pelo sub, conta ativa ou perfil comercial pendente limitado ao fluxo de aprovação |
| Cadastro | Perfil fixado pela rota. Cliente ativo, parceiro e representante pendentes. Aceites explícitos |
| Vincular | Conta ativa, CSRF, senha atual, identidade Google validada com mesmo e-mail. Nunca vincular pelo e-mail isoladamente |
| Desvincular | Conta ativa, CSRF e senha atual. Para uma conta sem senha, usar primeiro a recuperação por e-mail |
| Configurar Client ID | Administrador ativo, CSRF e auditoria |
| Completar dados | Própria conta ativa e CSRF. Cliente pode preencher CPF ausente. CPF preenchido fica protegido contra alteração pelo painel |

O endereço continua vinculado ao pedido. Os dados de perfil não substituem a identificação documental. Consultar o [roteiro local](0.18.4-google-auth.md).

## 0.17.0 — notificações

/api/notifications exige sessão e restringe operações ao usuário autenticado. Escopo documental/comercial é revalidado antes de projetar e entregar. Subscriptions vinculam-se à sessão atual. Payload Push contém somente IDs aleatórios e exige autorização atual para exibição.

/api/admin/notifications exige administrador ativo. Mutações usam CSRF. Campanhas exigem rate limit, confirmação e idempotência. Descadastro usa token HMAC da instalação/categoria, GET de confirmação e POST One-Click. Publicidade depende de opt-in por canal. Ver 0.17.0-notifications.md.

## 0.14.13 — demonstrativo financeiro do parceiro

O relatório `/api/wallet/report` exige sessão, perfil PARTNER e conta ativa. Preserva a política atual da carteira: membros OWNER e COLLABORATOR de empresa ACTIVE possuem acesso financeiro à própria empresa. Não existe uma permissão financeira granular persistida na estrutura atual; esta versão não cria concessões nem amplia o acesso a empresas de terceiros. A empresa e o ambiente são resolvidos no backend e não podem ser escolhidos por parâmetros. A interface traduz os vínculos e conserva gerenciamento de equipe somente para o responsável. Saques TEST continuam bloqueados pelo endpoint existente.

## 0.14.12 — saltos administrativos e confirmação de conclusão

Administradores ativos podem escolher diretamente as etapas operacionais de pedidos pagos e não encerrados. Essa autorização é explícita na política de transições e não é usada pelos avanços automáticos. A ação não permite editar o financeiro nem reabrir estados terminais.

Concluir exige sessão administrativa, CSRF e `confirmCompletion=true`, além da conferência transacional de pagamento, documentos/assinaturas (inclusive recebimento externo aprovado) e tarefas. A mesma política fornece os requisitos à interface e bloqueia chamadas diretas inconsistentes. A recuperação do estado operacional atrasado é condicional e auditada; não cria crédito nem conclui pedidos.

## 0.14.11 — administração operacional do pedido

- As rotas administrativas de pedidos exigem administrador ativo, sessão e CSRF nas mutações. CLIENT, PARTNER e REPRESENTATIVE não podem concluir pedidos nem atestar recebimento externo.
- O registro externo exige observação administrativa e confirmação explícita da assinatura quando aplicável. Observações ficam na auditoria; o evento compartilhado contém somente referências documentais e origem externa.
- Observações internas da ficha em `processo.observacoes_internas` são removidas da projeção compartilhada com cliente/parceiro. Snapshots e extrato administrativo não são adicionados a respostas públicas.


## 0.13.4 — documentos operacionais de parceiros

Em pedidos com `PARTNER_NET_PAYMENT` ou `PARTNER_CUSTOMER_PAYMENT_LINK`, o membro ativo e autorizado da empresa parceira responsável pode consultar e operar as solicitações documentais sem `recipient_user_id` explícito. O vínculo é confirmado no backend por `company_members`, usuário ativo e empresa parceira ativa; o frontend não concede esse acesso.

Linhas com destinatário explícito continuam privadas ao usuário indicado. Pedidos `CLIENT_CHECKOUT` continuam limitados ao cliente titular ou ao destinatário explícito. A mesma política é aplicada à listagem, upload, download, OCR, geração/envio da procuração e solicitação de ajuda, sem compartilhar documentos entre empresas.

## 0.12.0 — representante comercial

O cadastro `/cadastro-representante` cria usuário `REPRESENTATIVE` em `PENDING`; somente administrador pode aprovar, suspender ou rejeitar. O painel `/representante` e seus dados de carteira exigem sessão ativa, papel `REPRESENTATIVE` e status `ACTIVE`. A administração de representantes exige papel `ADMINISTRATOR` e CSRF nas mutações.

O vínculo por referência é aceito apenas durante o cadastro de parceiro, validando código de representante ativo. O vínculo administrativo usa transação, bloqueio da empresa e encerra o vínculo ativo anterior antes de criar o novo. A empresa e o representante são sempre resolvidos no backend; o frontend não concede acesso nem autoridade financeira.

## 0.11.6 — procuração e pedido administrativo

O endpoint de geração de procuração aceita o cliente titular ou o membro ativo autorizado da empresa responsável por pedido de parceiro, sempre com sessão ativa, CSRF e pedido pago em andamento. Dados do procurador, poderes e modelo são resolvidos exclusivamente no backend. A rota administrativa `/admin/servicos-solicitados/:orderId` exige o shell e as permissões administrativas existentes; parceiros e clientes continuam isolados por vínculo e titularidade. Documentos permanecem em armazenamento privado e sem exposição de credenciais ou dados internos.

## Sessão

O login cria um token aleatório opaco, grava somente seu SHA-256 na tabela `sessions` e envia o valor em cookie `HttpOnly`. Em produção o cookie usa `Secure`, `SameSite=Lax`, `Path=/` e expiração de oito horas. Logout e alteração de senha revogam sessões conforme a operação.

O token CSRF é separado do cookie de sessão. Ele é entregue apenas após autenticação/cadastro e deve ser enviado no header `X-CSRF-Token` em mutações autenticadas. A origem também é conferida.

## Integrações e documentos privados

Somente administradores ativos acessam a configuração SMTP e o diagnóstico de armazenamento. Senhas e demais credenciais são armazenadas criptografadas com AES-256-GCM ou resolvidas de variáveis de ambiente, nunca retornadas em claro. Documentos de pedidos são gravados fora do diretório público e somente podem ser consultados por endpoints que validam sessão, papel e vínculo com o pedido.

Dados administrativos do procurador ficam em `/admin/dados-procurador`, sob `requireAuth`, `requireRole('ADMINISTRATOR')`, conta ativa e CSRF nas alterações. O endpoint não é público nem acessível a clientes, parceiros ou colaboradores.

## Matriz inicial

| Área | Administrador | Parceiro | Cliente |
|---|---:|---:|---:|
| Site público e autenticação | Sim | Sim | Sim |
| Indicadores administrativos | Sim | Não | Não |
| Aprovar/suspender parceiros | Sim | Não | Não |
| Listar usuários/parceiros | Sim | Apenas membros da própria empresa | Não |
| Dados da própria empresa | Não aplicável | Sim | Não |
| Dados da própria conta | Sim | Sim | Sim |
| Veículos, orçamentos, documentos e financeiro | Futuro | Futuro | Futuro |

As rotas privadas usam `requireAuth`, `requireRole` e, para parceiros, consultas vinculadas a `company_members`. A interface não é considerada mecanismo de segurança.

## Status

Parceiros são criados como `PENDING`, com empresa, responsável e vínculo `OWNER` persistidos em uma transação. O próprio parceiro pendente pode consultar somente o status da sua empresa em `/api/partner/status`; não acessa rotas operacionais. A aprovação administrativa altera a empresa e os usuários vinculados para `ACTIVE`; suspensão altera o acesso para `SUSPENDED`; recusa desabilita o usuário e preserva a justificativa. A mudança é transacional e registrada em `audit_logs`.

Os links comerciais `/cadastro-parceiro` e `/area-do-parceiro` usam o cadastro e a sessão existentes. A área encaminha usuários não autenticados ao login, parceiros pendentes ao acompanhamento e parceiros ativos ao painel. A autoridade dessas decisões permanece no backend.

O cadastro de parceiro usa um único documento; o tipo PF/PJ é inferido pelo backend a partir do CPF/CNPJ normalizado. A máscara do frontend é apenas apresentação e não substitui a validação dos dígitos verificadores.

## Recuperação

O reset depende de SMTP configurado para envio efetivo. O token é aleatório, armazenado como hash, expira em 30 minutos e é marcado como usado na mesma transação da troca de senha. A solicitação aceita e-mail ou CPF/CNPJ, mantém resposta neutra para evitar enumeração de contas e oferece suporte pelo WhatsApp configurado quando o usuário não possui acesso ao e-mail.

## Homologação

Os testes que dependem de MySQL, SMTP e contas reais de homologação devem ser executados na Hostinger após configurar as variáveis descritas em `docs/DEPLOY-HOSTINGER.md`. Não usar dados reais de clientes.
# Recuperação de senha 0.10.14

`/api/auth/forgot-password` aceita o campo `identifier` com e-mail, CPF ou CNPJ, preservando temporariamente os campos legados `email` e `document`. A resposta é uniforme para identificadores inexistentes, contas desabilitadas, suspensas ou ambiguidades.

Documentos pessoais usam `users.cpf`. Para documentos empresariais (`partner_companies.cpf_cnpj`), a busca exige vínculo `OWNER` por `company_members` e empresa que não esteja `REJECTED` ou `SUSPENDED`; estados `ACTIVE` e `PENDING` são preservados sem alteração. Colaboradores não são escolhidos arbitrariamente pelo documento empresarial. O backend envia o link apenas ao e-mail da conta encontrada.

Falhas de rate limit, consulta ou emissão do token retornam indisponibilidade genérica ao cliente e registram somente request ID, etapa e classificação técnica. Tokens são hashes SHA-256, têm validade de 30 minutos, uso único e são consumidos sob bloqueio transacional; a redefinição revoga as sessões existentes.

O endereço do link é derivado de `PUBLIC_APP_URL` ou `APP_URL` configurado no ambiente. Não usar `Host` recebido na requisição como origem confiável.
