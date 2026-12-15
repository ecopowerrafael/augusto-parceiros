const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;')

const safeText = (value, fallback = '') => String(value ?? fallback).replace(/[\r\n\t]+/g, ' ').trim()
const brandName = (brand) => safeText(brand?.siteName, 'Doc Motor')

export function notificationEmail({ name, brand, publicBaseUrl, title, message, service, status, destination, cta = 'Acessar plataforma', note = '', preferences }) {
  const firstName = safeText(name).split(/\s+/)[0] || 'cliente'
  const base = publicBaseUrl.replace(/\/$/, '')
  const logo = brand?.logoPrimary?.startsWith('/') && !brand.logoPrimary.startsWith('//') ? brand.logoPrimary : ''
  const color = /^#[0-9a-f]{6}$/i.test(brand?.colors?.primary || '') ? brand.colors.primary : '#1942E8'
  const details = [service ? `Serviço: ${service}` : '', status ? `Situação: ${status}` : ''].filter(Boolean)
  const text = [`Olá, ${firstName}!`, title, message, ...details, destination, note, `Equipe ${brandName(brand)} · ${base}`, preferences && `Preferências: ${preferences}`].filter(Boolean).join('\n\n')
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br>')
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head><body style="margin:0;background:#f2f4f7;font-family:Arial,Helvetica,sans-serif;color:#111e39"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background:#fff;width:100%;max-width:600px;border-top:5px solid ${color}"><tr><td style="padding:24px"><img width="148" style="display:block;max-width:100%;height:auto" src="${escapeHtml(base + logo)}" alt="${escapeHtml(brandName(brand))}"></td></tr><tr><td style="padding:0 24px 24px"><h1 style="font-size:24px;line-height:1.25">${escapeHtml(title)}</h1><p>Olá, ${escapeHtml(firstName)}!</p><p style="line-height:1.6">${safeMessage}</p>${details.map((item) => `<p style="font-size:14px">${escapeHtml(item)}</p>`).join('')}<table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="border:2px solid ${color};border-radius:7px"><a href="${escapeHtml(destination)}" style="display:inline-block;padding:12px 18px;color:#111e39;text-decoration:none;font-weight:bold">${escapeHtml(cta)}</a></td></tr></table>${note ? `<p style="font-size:14px;line-height:1.6">${escapeHtml(note)}</p>` : ''}</td></tr><tr><td style="padding:15px 24px;background:#f8fafc;font-size:13px;line-height:1.6">Equipe ${escapeHtml(brandName(brand))}<br><a href="${escapeHtml(base)}">${escapeHtml(base)}</a>${preferences ? ` · <a href="${escapeHtml(preferences)}">Preferências e descadastro</a>` : ''}</td></tr></table></td></tr></table></body></html>`
  return { html: logo ? html : html.replace(/<img width="148"[^>]*>/, `<strong>${escapeHtml(brandName(brand))}</strong>`), text }
}

export function passwordRecoveryEmail({ name, resetUrl, publicBaseUrl, brand }) {
  const firstName = safeText(name).split(/\s+/)[0] || 'cliente'
  const safeName = escapeHtml(firstName)
  const safeUrl = escapeHtml(resetUrl)
  const baseUrl = String(publicBaseUrl || 'https://docmotor.online').replace(/\/$/, '')
  const logoPath = String(brand?.logoPrimary || '')
  const logoUrl = logoPath ? escapeHtml(/^https?:\/\//i.test(logoPath) ? logoPath : `${baseUrl}${logoPath.startsWith('/') ? logoPath : `/${logoPath}`}`) : ''
  const text = `Olá, ${firstName}!\n\nRecebemos uma solicitação para redefinir a senha da sua conta Doc Motor. Clique no link abaixo para criar uma nova senha:\n\n${resetUrl}\n\nEste link é válido por 30 minutos e pode ser usado uma única vez. Se você não solicitou essa alteração, ignore esta mensagem.\n\nAtenciosamente,\nEquipe Doc Motor\n\nDoc Motor — Seu veículo regularizado. Tudo começa online.\nhttps://docmotor.online\nEsta é uma mensagem automática. Não responda a este e-mail.`
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Redefinição de senha — Doc Motor</title></head><body style="margin:0;background:#f2f4f7;color:#111E39;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f2f4f7;padding:32px 12px"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden"><tr><td style="background:#ffffff;padding:24px 32px"><img src="${logoUrl}" width="170" alt="Doc Motor" style="display:block;width:170px;max-width:100%;height:auto"></td></tr><tr><td style="padding:36px 32px 32px"><h1 style="margin:0 0 20px;color:#111E39;font-size:28px;line-height:1.2">Redefinição de senha</h1><p style="margin:0 0 16px;color:#334155;font-size:16px;line-height:1.6">Olá, ${safeName}!</p><p style="margin:0 0 20px;color:#334155;font-size:16px;line-height:1.6">Recebemos uma solicitação para redefinir a senha da sua conta Doc Motor. Clique no botão abaixo para criar uma nova senha:</p><table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px"><tr><td style="border-radius:10px;background:#1942E8"><a href="${safeUrl}" style="display:inline-block;padding:14px 22px;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px">Redefinir minha senha</a></td></tr></table><p style="margin:0 0 12px;color:#334155;font-size:14px;line-height:1.6"><strong>Este link é válido por 30 minutos.</strong></p><p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6">Por segurança, o link pode ser usado uma única vez. Se você não solicitou essa alteração, ignore esta mensagem.</p><p style="margin:0;color:#334155;font-size:14px;line-height:1.6">Atenciosamente,<br><strong>Equipe Doc Motor</strong></p></td></tr><tr><td style="padding:20px 32px;background:#f8fafc;color:#64748b;font-size:12px;line-height:1.6">Doc Motor — Seu veículo regularizado. Tudo começa online.<br><a href="https://docmotor.online" style="color:#1942E8">docmotor.online</a><br>Esta é uma mensagem automática. Não responda a este e-mail.</td></tr></table></td></tr></table></body></html>`
  const renderedHtml = logoUrl ? html : html.replace(/<img src=""[^>]*>/, `<strong>${escapeHtml(brandName(brand))}</strong>`)
  return { html: renderedHtml.replaceAll('Doc Motor', brandName(brand)).replaceAll('https://docmotor.online', baseUrl), text: text.replaceAll('Doc Motor', brandName(brand)).replaceAll('https://docmotor.online', baseUrl) }
}

export function operationalDocumentRequestEmail({ name, orderNumber, documentName, description, orderUrl, brand }) {
  const safeName = String(name || 'cliente').replace(/[\r\n\t]+/g, ' ').trim().split(/\s+/)[0] || 'cliente'
  const safeDocument = String(documentName || 'documento').replace(/[\r\n\t]+/g, ' ').trim()
  const safeDescription = String(description || 'Acesse o pedido para conferir as orientações.').replace(/[\r\n\t]+/g, ' ').trim()
  const escapeHtml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
  const text = `Olá, ${safeName}!\n\nA equipe Doc Motor solicitou o documento ${safeDocument} para o pedido ${orderNumber}.\n\n${safeDescription}\n\nAcesse: ${orderUrl}\n\nAtenciosamente,\nEquipe Doc Motor`
  const html = `<!doctype html><html lang="pt-BR"><body><p>Olá, ${escapeHtml(safeName)}!</p><p>A equipe Doc Motor solicitou o documento <strong>${escapeHtml(safeDocument)}</strong> para o pedido <strong>${escapeHtml(orderNumber)}</strong>.</p><p>${escapeHtml(safeDescription)}</p><p><a href="${escapeHtml(orderUrl)}">Acessar pedido</a></p><p>Atenciosamente,<br>Equipe Doc Motor</p></body></html>`
  return { text: text.replaceAll('Doc Motor', brandName(brand)), html: html.replaceAll('Doc Motor', brandName(brand)) }
}
