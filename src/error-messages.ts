const messages: Record<string, string> = {
  FINANCIAL_PERIOD_INVALID: 'Confira o período informado. A data inicial deve ser anterior ou igual à data final.',
  PARTNER_COMPANY_REQUIRED: 'Seu acesso financeiro exige vínculo com uma empresa parceira ativa.',
  WITHDRAWAL_PIX_KEY_INVALID: 'Confira o tipo e o formato da chave Pix informados.',
  ORDER_PAYMENT_NOT_CONFIRMED: 'Confirme o pagamento antes de concluir.',
  ORDER_COMPLETION_CONFIRMATION_REQUIRED: 'Confirme expressamente a conclusão do pedido para continuar.',
  ORDER_TRANSITION_INVALID: 'O andamento mudou ou essa transição não é permitida. Atualize o pedido.',
  ORDER_DOCUMENTS_NOT_APPROVED: 'Confira os documentos obrigatórios ou registre o recebimento externo antes de concluir.',
  ORDER_TASKS_PENDING: 'Conclua as tarefas operacionais pendentes primeiro.',
  ORDER_NOT_FOUND: 'Pedido não encontrado.',
  EXTERNAL_RECEIPT_OBSERVATION_REQUIRED: 'Informe uma observação para registrar o recebimento externo.',
  EXTERNAL_SIGNATURE_CONFIRMATION_REQUIRED: 'Confirme o recebimento da versão assinada deste documento.',
  EXTERNAL_RECEIPT_REQUIRED: 'Registre primeiro o recebimento externo do documento.',
  DOCUMENT_ALREADY_APPROVED: 'Este documento já está aprovado.',
  OPERATIONAL_DATA_CONFLICT: 'A ficha foi alterada por outra pessoa. Atualize os dados antes de salvar novamente.',
  DOCUMENT_TYPE_MISMATCH: 'O documento informado não corresponde ao tipo de pessoa selecionado.',
  INVALID_DOCUMENT: 'Informe um CPF ou CNPJ válido.',
  INVALID_CPF: 'O CPF informado é inválido. Confira os números digitados.',
  INVALID_CNPJ: 'O CNPJ informado é inválido. Confira os dados digitados.',
  REGISTRATION_CONFLICT: 'Já existe uma conta ou documento cadastrado. Tente entrar ou confira os dados.',
  GOOGLE_INVALID: 'O Google não confirmou sua identidade. Use uma conta com e-mail verificado e tente novamente.',
  GOOGLE_EXPIRED: 'A confirmação do Google expirou. Selecione sua conta novamente.',
  GOOGLE_CONFIRM_OWNERSHIP: 'Para confirmar a titularidade, entre com sua senha e vincule o Google em Minha conta → Segurança. Se precisar, use Esqueci minha senha.',
  GOOGLE_LINK_CONFLICT: 'Esta conta já tem outro vínculo Google. Entre com a conta vinculada ou use sua senha.',
  GOOGLE_NAME_REQUIRED: 'Não recebemos seu nome completo do Google. Crie sua conta com e-mail e senha.',
  GOOGLE_EMAIL_UNAVAILABLE: 'Não conseguimos enviar o código de confirmação. Tente mais tarde ou use o cadastro por e-mail.',
  GOOGLE_CODE_INVALID: 'Código inválido ou expirado. Selecione sua conta Google novamente.',
  GOOGLE_EMAIL_MISMATCH: 'Selecione o mesmo e-mail da sua conta na plataforma.',
  GOOGLE_DISABLED: 'O acesso pelo Google está indisponível. Continue por e-mail.',
  GOOGLE_CLIENT_INVALID: 'Use o Client ID do aplicativo da Web fornecido pelo Google.',
  GOOGLE_LAST_METHOD: 'Defina uma senha antes de desvincular o Google.',
  PROFILE_CPF_LOCKED: 'Para corrigir o CPF já cadastrado, entre em contato com o atendimento.',
  ACCOUNT_SERVICE_UNAVAILABLE: 'Não foi possível consultar sua conta. Tente novamente em instantes.',
  REPRESENTATIVE_ALREADY_EXISTS: 'Este CPF/CNPJ ou e-mail já possui cadastro na plataforma.',
  REPRESENTATIVE_DATA_INVALID: 'Confira nome, CPF/CNPJ, e-mail, WhatsApp, UF, senha e comissão.',
  REPRESENTATIVE_LIST_UNAVAILABLE: 'Não foi possível carregar os representantes. Tente novamente.',
  INVALID_CREDENTIALS: 'E-mail ou senha incorretos.',
  AUTHENTICATION_REQUIRED: 'Entre na sua conta para continuar.',
  SESSION_EXPIRED: 'Sua sessão expirou. Entre novamente para continuar com segurança.',
  CSRF_INVALID: 'A proteção da sessão expirou. Atualize a página e tente novamente.',
  ORIGIN_NOT_ALLOWED: 'Esta origem não está autorizada para realizar a operação.',
  FORBIDDEN: 'Você não possui permissão para realizar esta operação.',
  ACCOUNT_NOT_ACTIVE: 'Seu cadastro ainda não está ativo para acessar esta função.',
  PASSWORD_RECOVERY_NOT_CONFIGURED: 'A recuperação de senha está temporariamente indisponível. Entre em contato com nossa equipe.',
  PASSWORD_RECOVERY_UNAVAILABLE: 'A recuperação de senha está temporariamente indisponível. Tente novamente em instantes.',
  CURRENT_PASSWORD_INVALID: 'A senha atual informada está incorreta.',
  RESET_TOKEN_INVALID: 'O link de redefinição é inválido ou expirou.',
  TOO_MANY_REQUESTS: 'Você realizou muitas tentativas. Aguarde alguns instantes e tente novamente.',
  RATE_LIMIT_EXCEEDED: 'Você realizou muitas tentativas. Aguarde alguns instantes e tente novamente.',
  DATABASE_NOT_CONFIGURED: 'Não foi possível conectar ao serviço. Tente novamente em instantes.',
  DATABASE_NOT_READY: 'Não foi possível concluir a operação. Tente novamente em instantes.',
  INTERNAL_ERROR: 'Não foi possível concluir a operação. Tente novamente em instantes.',
  INVALID_SMTP_CONFIGURATION: 'Confira o servidor, a porta, o remetente e o modo de segurança do SMTP.',
  SMTP_CONFIGURATION_INCOMPLETE: 'A configuração SMTP está incompleta. Preencha os dados obrigatórios.',
  SMTP_CREDENTIAL_INVALID: 'A credencial SMTP armazenada não pôde ser descriptografada.',
  SMTP_AUTH_FAILED: 'O servidor SMTP recusou o usuário ou a senha.',
  SMTP_DNS_FAILED: 'Não foi possível localizar o servidor SMTP.',
  SMTP_CONNECTION_FAILED: 'Não foi possível conectar ao servidor SMTP.',
  SMTP_TIMEOUT: 'A conexão com o servidor SMTP excedeu o tempo limite.',
  SMTP_TLS_FAILED: 'Não foi possível estabelecer uma conexão TLS segura.',
  SMTP_SENDER_REJECTED: 'O remetente foi recusado pelo servidor SMTP.',
  SMTP_RECIPIENT_REJECTED: 'O destinatário foi recusado pelo servidor SMTP.',
  NETWORK_ERROR: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
  PARTNER_COMPANY_NOT_FOUND: 'Não encontramos uma empresa vinculada a esta conta.',
  PARTNER_NOT_FOUND: 'O cadastro do parceiro não foi encontrado.',
  INVALID_STATUS: 'A alteração de status solicitada não é válida.',
  COLLABORATOR_MANAGEMENT_FORBIDDEN: 'Somente o responsável da empresa pode gerenciar colaboradores.',
  INVALID_SIMULATION_INPUT: 'Confira as placas, combustíveis e cilindradas informados.',
  INVALID_PLATE: 'Informe uma placa válida no padrão antigo ou Mercosul.',
  INVALID_FUEL: 'Selecione um combustível válido.',
  INVALID_CYLINDER: 'Informe uma cilindrada positiva em litros ou cm³.',
  SIMPLES_API_DISABLED: 'A consulta automática está desabilitada. Você pode informar os dados manualmente.',
  VEHICLE_LOOKUP_MIGRATION_REQUIRED: 'A consulta automática ainda precisa ser preparada pelo administrador.',
  VEHICLE_LOOKUP_IN_PROGRESS: 'Esta placa já está sendo consultada. Aguarde alguns instantes e tente novamente.',
  VEHICLE_NOT_FOUND: 'Não encontramos dados para esta placa. Confira a informação ou continue o preenchimento manual.',
  VEHICLE_LOOKUP_LIMIT_REACHED: 'Você atingiu seu limite diário de consultas. Continue preenchendo os dados manualmente.',
  VEHICLE_LOOKUP_UNAVAILABLE: 'Não foi possível consultar os dados do veículo. Por favor, preencha as informações manualmente.',
  VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED: 'A consulta por placa está disponível apenas para automóveis, caminhões e ônibus. Preencha os dados manualmente para esta categoria.',
  PUBLIC_VEHICLE_LOOKUP_DISABLED: 'A consulta automática não está disponível neste momento. Você pode informar os dados do veículo manualmente.',
  SIMPLES_API_PLATE_MISMATCH: 'A resposta recebida não corresponde à placa informada. Os dados não foram preenchidos automaticamente.',
  INVALID_API_KEY: 'A credencial da integração foi recusada pelo provedor. O administrador deve conferir a configuração; sua sessão continua ativa.',
  INSUFFICIENT_BALANCE: 'A consulta automática está temporariamente indisponível. O preenchimento manual continua disponível.',
  PLAN_QUOTA_EXCEEDED: 'A franquia do plano da integração foi atingida. O preenchimento manual continua disponível.',
  PLAN_PAYMENT_FAILED: 'O pagamento do plano da integração não foi confirmado. O preenchimento manual continua disponível.',
  BONUS_NETWORK_IN_USE: 'O bônus inicial da integração não está disponível para esta conta. O preenchimento manual continua disponível.',
  TERMS_NOT_ACCEPTED: 'Os termos da integração ainda não foram aceitos pelo administrador.',
  EMAIL_NOT_VERIFIED: 'O e-mail da conta da integração ainda não foi verificado pelo administrador.',
  VALIDATION_ERROR: 'A placa informada não foi aceita pelo provedor. Confira os dados e continue manualmente.',
  VEHICLE_API_UNAVAILABLE: 'A consulta automática está indisponível. O preenchimento manual continua disponível.',
  SIMPLES_API_INSUFFICIENT_BALANCE: 'A consulta automática está temporariamente indisponível. O preenchimento manual continua disponível.',
  SIMPLES_API_RATE_LIMITED: 'A consulta automática atingiu o limite do provedor. Aguarde e tente novamente mais tarde.',
}

export function friendlyApiMessage(code: unknown, status?: number) {
  const normalized = String(code || '')
  if (messages[normalized]) return messages[normalized]
  if (status === 429) return messages.TOO_MANY_REQUESTS
  if (status === 401) return messages.AUTHENTICATION_REQUIRED
  if (status === 403) return messages.FORBIDDEN
  if ((status || 0) >= 500) return messages.INTERNAL_ERROR
  return 'Não foi possível concluir a operação. Confira os dados e tente novamente.'
}

export function friendlyValidationMessages(fields: unknown) {
  if (!Array.isArray(fields)) return ''
  return fields.map((field) => typeof field === 'object' && field !== null && 'message' in field ? String(field.message) : '').filter(Boolean).join(' ')
}

const simulationFieldLabels: Record<string, string> = {
  'vehicle_target.fuel': 'Combustível original',
  'vehicle_donor.fuel': 'Combustível do motor',
  'vehicle_target.plate': 'Placa de destino',
  'vehicle_donor.plate': 'Placa de origem',
  'vehicle_target.engine_cc': 'Cilindrada original',
  'vehicle_donor.engine_cc': 'Cilindrada do motor',
  'wheels.include': 'Regularização de rodas e pneus',
  'modifications.additional': 'Modificações adicionais',
}

export function friendlyApiDetails(code: unknown, details: unknown) {
  if (!Array.isArray(details) || details.length === 0) return ''
  if (String(code) === 'INVALID_SERVICE_CONFIGURATION') return `Configuração inválida: ${details.filter((detail) => typeof detail === 'string').join(' ')}`
  if (String(code) === 'INVALID_SIMULATION_INPUT') {
    const messages = details.map((detail) => {
      if (!detail || typeof detail !== 'object') return ''
      const field = 'field' in detail ? String(detail.field) : ''
      const message = 'message' in detail ? String(detail.message) : ''
      return message ? `${simulationFieldLabels[field] || 'Campo informado'}: ${message}` : ''
    }).filter(Boolean)
    return messages.length ? 'Confira os campos destacados para continuar com sua solicitação.' : ''
  }
  return ''
}
