# Decisões técnicas

## 2026-12-02 — SMTP e armazenamento privado da 0.10.11

O SMTP mantém uma única configuração efetiva para recuperação de senha e notificações: credenciais persistidas criptografadas têm prioridade, com fallback para variáveis de ambiente somente quando não existe registro. A porta 465 usa SSL/TLS e a 587 exige STARTTLS; `transporter.verify()` é executado antes do envio de teste e falhas são classificadas sem registrar segredos.

Documentos privados usam `PRIVATE_DOCUMENTS_DIR`, fora de `dist` e de diretórios públicos. A aplicação cria o diretório com permissões restritas, valida a chave relativa e oferece diagnóstico administrativo controlado. Não existe fallback silencioso para `public_html`, `hbuilds` ou diretórios temporários.

## 2026-11-30 — comunicação comercial da versão 0.9.0

A experiência pública passa a tratar o Doc Motor como plataforma de contratação de serviços de regularização, e não como simulador técnico. Os textos comerciais ficam centralizados em `src/commercial/commercial-copy.ts`; resultados usam linguagem de contratação, distinguem taxas, despesas externas e honorários e mantêm o CTA após o valor total. A camada técnica continua disponível apenas no simulador interno. A consulta pública de placas reutiliza cache, limites por IP/aplicação, auditoria e credencial privada; a flag administrativa continua sendo a chave de habilitação e, quando desligada, o cliente recebe orientação curta para preenchimento manual.

## 2026-11-30 — manutenção comercial automática controlada

Correções de dados legados inequivocamente criados pelo próprio desenvolvimento não devem exigir confirmação técnica repetitiva do administrador. A aplicação executará, durante a inicialização, apenas rotinas conhecidas e versionadas, com lock de concorrência, transação, auditoria e idempotência. A rotina não reativa registros arquivados/inativos, não altera preços ou comissões e não funciona como executor genérico de migrations.

A preparação inicial de `OTHER_MODIFICATIONS` somente ocorre quando o serviço está ausente ou sem versão, as cobranças próprias já estão publicadas/fixas com valor efetivo e não existe configuração administrativa personalizada a preservar. A publicação automática limita-se à configuração recém-criada e validada; rascunhos existentes e serviços desativados permanecem intocados.

A manutenção 0.8.4 mantém `GET_LOCK` e `RELEASE_LOCK` na mesma conexão obtida por `getConnection()`, executa preparação/publicação inicial em transação única e reconhece apenas versões 1 DRAFT com resumos iniciais aprovados para os três serviços híbridos.

## 2026-11-25 — um deploy Node.js

Escolhido React/TypeScript/Vite servido por Express no mesmo domínio. Reduz complexidade e encaixa no recurso Web Apps Node.js da Hostinger, com MySQL futuro.

## 2026-11-25 — sem backend de negócio na Fase 1

Não simular armazenamento, autenticação ou integração externa. O formulário abre WhatsApp com dados digitados, tornando explícito o limite real do produto.

## 2026-11-25 — logo oficial preservada

A logo existente foi usada sem redesenho. A interface usa vermelho como cor comercial de ação e mantém o azul da marca como assinatura da logo.
# Fase 2 — decisões adicionais

- `mysql2` foi adotado no lugar do Prisma para a primeira migration: a hospedagem compartilhada não exige geração de client/binários e o schema SQL versionado mantém o deploy simples. A camada `server/database.js` centraliza pool e transações.
- Sessões opacas persistidas foram escolhidas em vez de JWT para permitir revogação, expiração e controle operacional imediato.
- SMTP é opcional na inicialização, mas obrigatório para envio real de recuperação de senha; sem configuração a solicitação não expõe token e permanece documentada como indisponível.
- O painel administrativo usa consultas reais do MySQL e ações transacionais de aprovação/suspensão. Nenhum indicador é preenchido com valores fictícios.
- A primeira instalação do banco será manual pelo phpMyAdmin, após diagnóstico real confirmar `127.0.0.1`, para não depender de SSH/terminal da Hostinger. `schema_migrations` é registrado pelo SQL somente depois que as oito tabelas da Fase 2 existem.

## 2026-11-25 — configuração no-code por versão

Serviços são separados de `service_versions`, e formulários, cobranças, regras, documentos e mensagens apontam para a versão. Isso permite editar um rascunho sem mutar a configuração publicada e prepara snapshots futuros de orçamento.

O avaliador usa uma DSL declarativa limitada, validada no backend. Operadores, ações e tipos de campo são listas fechadas; `eval`, SQL, scripts e URLs arbitrárias são proibidos. O frontend apenas edita configurações e exibe o simulador; não é autoridade para totais, permissões ou viabilidade.

## SQL portável e importação manual

As migrations canônicas não fixam o schema MySQL. Para a Hostinger, `scripts/generate-hostinger-sql.mjs` gera arquivos específicos com `USE`, `SELECT DATABASE()`, referências qualificadas e filtros explícitos de `information_schema`. Essa separação evita que o nome do banco vaze para o pool ou para o código da aplicação e evita correções textuais manuais que possam corromper JSON ou literais SQL.
# ADR — aprovação e comissionamento da Fase 3.5

- Manter a aprovação no backend e em transação única; o frontend não decide permissões nem status de usuários.
- Usar request IDs e códigos MySQL em logs estruturados, sem registrar payload sensível.
- Preparar comissões por modelo semântico e centavos, com `NONE` como padrão até homologação e sem dependência de nomes de serviços.
- Bloquear a integração em `main` até a importação manual e verificação da migration 004.

## 2026-11-26 — aplicabilidade declarativa da identificação do motor

A obrigatoriedade de `engine.identification_mode` deve ser controlada por `visibility_condition` e `required_condition` persistidas, aplicáveis somente a automóveis, caminhões e ônibus. Motocicletas seguem o fluxo de declaração de compatibilidade e não recebem campos técnicos do motor de origem. A correção foi preparada na Migration 008 porque o defeito estava no estado persistido do construtor, não em uma regra comercial fixa do código.

## 2026-11-26 — logo incorporado ao bundle do PDF

O logo oficial é lido pelo Vite durante o build e incorporado ao bundle como bytes base64; o gerador `pdf-lib` embute esses bytes no documento antes de finalizar o PDF. Assim, a geração não depende de URL, cache ou disponibilidade de rede no momento do download.

## 2026-11-26 — catálogo de modificações e quantidade declarativa

Modificações adicionais são entidades persistidas em catálogo próprio, com status, exigências, referências e cobrança vinculada. O serviço de suspensão apenas seleciona essas entidades por campo repetível no-code; não reproduz a lista nem valores no React. A cobrança por quantidade usa `quantity_expression` e o operador fechado `COUNT_FILLED`, calculado no backend.

## 2026-11-27 — páginas operacionais reutilizam o motor declarativo

A operação não terá um formulário fixo por serviço. `DeclarativeSimulationPage` recebe o código persistido do serviço e reaproveita o renderer, avaliador, resultado e PDF já existentes. Isso evita divergência entre simulador administrativo e páginas futuras. Não foi criada Migration 013 porque a Fase 3.15 não comprovou alteração necessária no schema.

## 2026-11-28 — catálogo compartilhado e fluxo independente de modificações

O catálogo de modificações continua persistido e é filtrado somente quando categoria/UF foram informadas; campos vazios não devem eliminar opções antes da seleção. `ModificationList` concentra a interação visual compartilhada entre suspensão e `MODIFICATIONS_V1`. O novo fluxo não exige serviço ou migration adicional para carregar o catálogo; cobranças só aparecem quando houver configuração persistida, e itens sem confirmação jurídica seguem para análise manual.
# Decisão — snapshots e links opacos de orçamento

Na versão 0.8.5, valores, documentos, regras e resultado são congelados no momento da geração. O histórico não depende da configuração comercial atual. O acesso público usa tokens aleatórios armazenados somente como hashes na tabela `budget_public_tokens`; compartilhar novamente acrescenta um token novo e preserva links anteriores até expiração ou revogação explícita. Esta decisão evita enumeração por número comercial e impede exposição de comissão no PDF/recuperação pública.
