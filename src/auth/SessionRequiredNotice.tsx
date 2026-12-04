import { friendlyApiMessage } from '../error-messages'

export function safeReturnPath(path = `${window.location.pathname}${window.location.search}`) {
  return /^\/(?!\/)[A-Za-z0-9_/?=&%.-]*$/.test(path) ? path : '/cliente'
}

export function isSessionRequired(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code || '') : ''
  return code === 'AUTHENTICATION_REQUIRED' || code === 'SESSION_EXPIRED' || code === 'CSRF_INVALID'
}

export function sessionMessage(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code || '') : ''
  return friendlyApiMessage(code || 'AUTHENTICATION_REQUIRED')
}

export function SessionRequiredNotice({ returnPath = safeReturnPath() }: { returnPath?: string }) {
  const next = encodeURIComponent(safeReturnPath(returnPath))
  return <section className="session-required-notice" role="alert"><h2>Entre novamente para continuar</h2><p>Sua sessão expirou ou não está mais ativa. O pedido e o contexto serão preservados.</p><div className="session-required-actions"><a className="auth-button" href={`/login?next=${next}`}>Entrar na minha conta</a><a className="auth-button auth-secondary auth-button-link" href={`/cadastro-cliente?next=${next}`}>Criar minha conta</a><a className="text-link" href={`/recuperar-senha?next=${next}`}>Recuperar senha</a></div></section>
}
