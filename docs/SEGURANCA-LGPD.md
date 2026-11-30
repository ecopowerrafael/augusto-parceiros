# Segurança e LGPD

## Fase 4.1 — consultas veiculares

A chave da Simples API permanece somente em `SIMPLES_API_KEY` no backend; não aparece em logs, respostas, documentação ou frontend. A consulta exige sessão, perfil permitido, conta ativa, CSRF e limites persistidos. O endpoint não é público e não aceita URL de provedor ou `fixtureContext` controlados pelo cliente.

O cache armazena placa normalizada, status, dados técnicos selecionados, procedência, validade e identificador de requisição; não armazena CPF, nome, telefone, endereço, FIPE, bateria ou resposta bruta. O uso compartilhado do cache em produção depende de confirmar autorização contratual e finalidade compatível com LGPD. Correções manuais em atendimentos não alteram o cache global automaticamente.

Na Fase 5.1, as simulações públicas não exigem autenticação, mas ficam limitadas a serviços ativos, disponíveis ao cliente e publicados. Os fluxos públicos não expõem comissões, credenciais ou dados de outros usuários, rejeitam contexto de fixture enviado pelo navegador, usam limites persistidos por IP/aplicação e não persistem orçamento. Consultas veiculares públicas permanecem desabilitadas; o formulário manual continua disponível.

Na Fase 2, dados cadastrais de usuários e parceiros são persistidos no MySQL com consentimento de termos/privacidade, controle por perfil e auditoria. Senhas usam bcrypt; sessões usam tokens aleatórios armazenados somente como hash; cookies são HttpOnly e Secure em produção; mutações autenticadas exigem CSRF.

O reset usa token de uso único com expiração e SMTP configurável. Sem SMTP, a API mantém resposta neutra e não simula envio; o usuário pode recorrer ao WhatsApp de suporte configurado. Com SMTP, a resposta continua genérica para não revelar se uma conta existe. Credenciais de integrações ficam criptografadas no backend ou nas variáveis privadas da Hostinger.

Na homologação, `ALLOW_INDEXING=false` produz `X-Robots-Tag: noindex, nofollow`, meta robots equivalente e `robots.txt` com `Disallow: /`. Isso reduz indexação, mas não é controle de acesso; proteção adicional deverá ser configurada na Hostinger se o ambiente precisar ser privado. `APP_DEBUG=false` impede que a aplicação use modo de diagnóstico detalhado.

Fases futuras devem definir retenção, validação de arquivos, tokens de upload com expiração/revogação e armazenamento privado fora de diretórios públicos.
