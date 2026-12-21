# Changelog

## 0.20.13 — Nome público do site

- Separado o nome público do site da marca comercial no branding persistido.
- No preset Despachante.Autos, o nome público efetivo passa a ser `Despachante de Veículos`, enquanto `Despachante.Autos`, o domínio, o logotipo e o nome curto do PWA permanecem preservados.
- Atualizados `og:site_name` e `WebSite.name`/`alternateName` no HTML inicial e JSON-LD, com suporte a override administrativo persistido.
- Nenhum banco, pagamento, migration ou deploy Hostinger foi executado.

## 0.20.12 — Posicionamento da home para despachante

- Atualizados o título SEO e a meta description da home do preset Despachante.Autos para a intenção comercial de despachante online e documentação veicular em São Paulo.
- A home passa a usar, somente quando ainda contém os defaults legados, o H1 e subtítulo comerciais de despachante; personalizações administrativas permanecem prioritárias.
- A descrição institucional foi incluída no JSON-LD Organization, preservando canonical, Open Graph, sitemap, identidade visual e demais rotas.
- Nenhum banco, regra comercial, pagamento ou conteúdo editorial existente foi alterado.

## 0.20.11 — Jornada da procuração de transferência

- A aba de procuração digital agora exibe carregamento, erro, configuração pendente e a configuração administrativa publicada, incluindo procurador, link oficial, poderes, validade e tutorial ilustrado.
- A confirmação do cliente cria a pendência operacional existente de forma idempotente e os estados de procuração são apresentados sem aprovar automaticamente a documentação.
- O status do pedido de transferência passou a refletir a procuração e os dados do comprador, sem exibir a pendência documental genérica quando ela não existe.
- Preservados pagamentos, pedidos, snapshots, configurações administrativas e demais fluxos; não houve SQL remoto ou migration.

## 0.20.10 — Fluxo de transferência veicular

- Separado o pós-pagamento de `VEHICLE_TRANSFER` do fluxo documental genérico, direcionando o cliente à procuração digital e aos dados do comprador.
- Removidas as exigências genéricas de CRLV, identificação, ATPV-e, procuração física e endereço para transferência, preservando solicitações administrativas excepcionais.
- Adicionado formulário protegido de dados do comprador, persistido na estrutura operacional existente, com revisão administrativa antes da emissão da ATPV-e.
- Preservados pedidos, pagamentos, snapshots, demais serviços e o isolamento entre cliente, parceiro e administrador; nenhuma migration ou SQL remoto foi executado.

## 0.20.9 — SEO Authority 2.0 e central de ferramentas

- Criada a rota pública `/ferramentas`, com seis experiências orientativas que reutilizam o catálogo, os simuladores e as comissões específicas já publicados.
- Custos são derivados do editor público do serviço; quando não há valor determinável, a interface orienta a consulta sem inventar taxa ou comissão.
- Incluídos metadados, canonical, sitemap e conteúdo explicativo no HTML inicial da central, preservando noindex das áreas privadas.
- Mantidos os 150 artigos, FAQs, personalizações, regras comerciais e financeiro; nenhuma migration, SQL remoto ou pagamento foi executado.

## 0.20.8 — Refatoração qualitativa da central editorial

- Reestruturados os 20 artigos comerciais existentes de Negócios e oportunidades automotivas, sem criar novos artigos, com formatos, seções, tabelas, CTAs e simuladores contextuais.
- Separados simuladores de parceiros e representantes; projeções continuam condicionais e usam as configurações vigentes da plataforma.
- Removida a identificação de revisão técnica oficial desses conteúdos, usando autoria institucional e revisão editorial interna.
- Preservados os 150 artigos, 767 FAQs, URLs, canonical, sitemap, `lastmod` e personalizações; nenhum SQL, migration ou alteração financeira foi realizado.

## 0.20.7 — Expansão SEO comercial e oportunidades automotivas

- Criadas as landings públicas `/franquia-de-despachante` e `/representantes-comerciais`, exclusivas do preset Despachante.Autos e sem alterar `/seja-representante`.
- Aprimorado o direcionamento comercial de `/parceiros`, reutilizando o simulador de parceiros e mantendo o calculador específico de representantes separado.
- Publicados diretamente 20 novos artigos e 100 perguntas/respostas na categoria Negócios e oportunidades automotivas; o acervo passa a 150 artigos e 767 FAQs totais.
- Mantidos canonical, breadcrumbs, HTML inicial, sitemap, `lastmod`, identidade multimarca e ausência de promessa de renda ou disponibilidade fora de São Paulo.
- Nenhuma migration, alteração financeira, operação remota ou disparo foi criado ou executado.

## 0.20.6 — Quinto e último lote: despachante, vistorias e documentação especial

- Publicados diretamente 20 novos artigos e 100 perguntas/respostas sobre serviços de despachante, vistorias e situações documentais especiais.
- O acervo consolidado passa a 130 artigos e pelo menos 650 perguntas/respostas, com auditoria de slugs, SEO, referências oficiais, links internos e CTAs existentes.
- O conteúdo diferencia orientação informativa de contratação, não inventa valores, prazos ou credenciais e preserva a home como página comercial principal.
- Sitemap, canonical, HTML indexável, metadados e `lastmod` continuam derivados exclusivamente do acervo publicado e indexável.
- Nenhuma migration ou SQL remoto foi criado ou executado.

## 0.20.5 — Quarto lote: licenciamento e restrições

- Publicados diretamente 20 novos artigos e 100 perguntas/respostas sobre licenciamento, débitos, bloqueios, sinistros, pátio e gravames.
- O conteúdo diferencia responsabilidades de Detran, Fazenda/PGE, órgão autuador, instituição financeira e Judiciário, sem prometer baixa ou liberação automática.
- Consultas manuais continuam sendo apresentadas como orientação operacional quando aplicável; nenhuma API de débitos foi anunciada ou criada.
- Sitemap, canonical, HTML indexável, metadados e `lastmod` continuam derivados do acervo publicado.
- Nenhuma migration ou SQL remoto foi criado ou executado.

## 0.20.4 — Terceiro lote: suspensão e modificações

- Publicados diretamente 20 novos artigos e 100 perguntas/respostas sobre suspensão, modificações, personalização e documentação veicular.
- Conteúdo diferencia autorização prévia, inspeção, CSV, CAT, notas fiscais e atualização do CRLV-e, sem fixar limites ou custos não confirmados.
- CTAs e links internos apontam apenas para rotas comerciais e de suporte existentes; modalidades fora do catálogo não são anunciadas como disponíveis.
- Nenhuma migration ou SQL remoto foi criado ou executado.

## 0.20.3 — Segundo lote: transferência, compra e venda

- Publicados diretamente 20 novos artigos e 100 perguntas/respostas sobre comunicação de venda, ATPV-e, transferência e situações posteriores à compra e venda.
- Conteúdo limitado ao escopo comercial configurado para São Paulo, distinguindo comunicação de venda de transferência completa e separando taxas, débitos e vistorias.
- Adicionados links contextuais para o serviço de transferência, orçamento e guia relacionado, preservando indicação, canonical, `lastmod` e sitemap dinâmico.
- Nenhuma migration ou SQL remoto foi criado ou executado.

## 0.20.2 — Primeiro lote de conteúdo técnico de motor

- Publicados diretamente 20 novos artigos técnicos sobre cadastro e regularização de motores, com 100 perguntas e respostas contextualizadas.
- Metadados SEO ausentes continuam recebendo sugestões automáticas sem sobrescrever títulos, descrições ou canonicals personalizados.
- Conteúdos usam referências oficiais, escopo nacional ou de São Paulo, links relacionados e CTA para o serviço existente.
- Nenhuma migration, SQL remoto ou alteração financeira foi criada.

## 0.20.1 — Publicação direta do acervo editorial

- Os 30 artigos e 150 perguntas/respostas do acervo inicial passam a ser publicados diretamente, sem etapa editorial intermediária.
- Títulos SEO e meta descriptions continuam sendo preenchidos automaticamente apenas quando ausentes, preservando personalizações.
- O sitemap passa a ser recalculado sem cache persistente e inclui `lastmod` somente quando existe data real no registro publicado.
- Nenhuma migration foi criada ou executada.

## 0.20.0 — SEO estratégico e autoridade editorial

- Adicionado mapa editorial por intenção de pesquisa, com página principal definida para despachante, documentação e regularização veicular, evitando concorrência entre URLs existentes.
- A central `Conteúdo e SEO` passou a exibir oportunidades reais do acervo: metadados ausentes ou duplicados, artigos sem referências, links relacionados quebrados e status da futura integração com Search Console sem métricas inventadas.
- Reforçada a trilha server-side de SEO com metadados estratégicos da home e breadcrumbs corretos para a central `/guia-veicular`.
- Preservados slugs públicos, conteúdo comercial da home, noindex de áreas privadas, sitemap condicionado a `ALLOW_INDEXING` e identidade multimarca.

## 0.19.4 — Elegibilidade do recibo de transferência

- Homologadas localmente a primeira importação e a reimportação idempotente da Migration 045 em MariaDB portátil 12.3.4, preservando preços, pedidos, procuradores e tutoriais.
- Validada a contratação de recibo digital e o bloqueio de recibo verde/estado desconhecido nos fluxos cliente e parceiro, em desktop e mobile.
- Corrigida a quebra de texto do checkbox de consulta de débitos em telas estreitas.

## 0.19.3 — Central de gestão de serviços

- Catálogo com honorários fixos publicados, canais, UFs e ações por serviço. Navegação por área e histórico no editor.
- Rotas privadas de usuários e configurações de transferência reconhecidas no acesso direto.
- Configuração da consulta manual, prévia da procuração e edição conjunta de título, descrição e ordem dos prints.
- Rascunhos com origem copiam e validam os componentes na mesma transação.

## 0.19.2 — Transferência condicional e procuração eletrônica

- Corrigida a exigência de `SALE_DOCUMENT`: ATPV-e/recibo só é solicitado quando o cliente informa que já possui o documento; quando a emissão é necessária, uma tarefa operacional idempotente é criada para a equipe.
- Adicionada a configuração administrativa da procuração eletrônica da transferência, com link oficial HTTPS, dados do procurador e tutorial privado ilustrado.
- Após pagamento confirmado, o cliente pode consultar as instruções e registrar a realização da procuração; a confirmação gera pendência de verificação administrativa sem aprovar automaticamente.
- A Migration 044 foi preparada com precheck, atualização e verify para as duas instalações; nenhum SQL remoto foi executado.
- A central de Conteúdo e SEO passou a sugerir metadados ausentes sem sobrescrever edições editoriais, com contadores e prévia de pesquisa.

## 0.19.1 — Transferência de veículo e comunicação de venda

- Adicionado o serviço declarativo `VEHICLE_TRANSFER`, inicialmente disponível para veículos registrados em São Paulo, com honorário configurável de referência de R$ 70,00 para comunicação de venda.
- Incluídos formulário compartilhado, elegibilidade Gov.br prata/ouro, dados mínimos do veículo, opção de consulta manual de débitos e fluxo operacional sem cobrança automática de etapas complementares.
- Preparada a Migration 043 com precheck, atualização e verify por instalação; a importação é manual e nenhum SQL remoto foi executado.
- Integrados catálogo, menus, landing comercial, procuração pós-pagamento, documentos e artigos editoriais em rascunho com fontes oficiais. Regras financeiras, snapshots e serviços anteriores foram preservados.

## 0.19.0 — Central de conhecimento veicular

- Criada a central pública `/guia-veicular`, categorias, artigos, busca e `/perguntas-frequentes`, com breadcrumbs, conteúdos relacionados, CTAs para serviços publicados e HTML editorial entregue pelo servidor.
- Incluídos 30 artigos prioritários completos em rascunho editorial, 150 perguntas e respostas e 160 pautas planejadas; conteúdos sem revisão permanecem fora da publicação indexável.
- Adicionado o submenu administrativo `Conteúdo e SEO`, com revisão, publicação, prévia desktop/mobile, histórico, referências oficiais e métricas de visualização/clique.
- Preparada a Migration 042 (`knowledge_versions`) com precheck, atualização e verify por instalação; nenhum SQL remoto foi executado.
- Preservados branding, regras comerciais, indicações, financeiro, áreas privadas, noindex quando configurado e a proteção de indexação do Doc Motor.

## 0.18.12 — Comissão correta no simulador de representantes

- `/seja-representante#simulador` agora usa exclusivamente `/api/public/representative-program` e a comissão vigente de representantes.
- O simulador removeu modalidade e serviço, mantendo projeções acumuladas, crescimento opcional de serviços diretos, gráfico, tabela e meta de 22 parceiros por mês.
- A calculadora de parceiros não foi alterada; não houve mudança em banco, regras financeiras ou assets legados.

## 0.18.11 — Simulador acumulado na landing de representantes

- A rota `/seja-representante#simulador` agora reutiliza o calculador acumulado de ganhos já homologado em `/parceiros`, com comissão dinâmica, projeções de 3, 6 e 12 meses, gráfico, tabela e hipótese de crescimento dos serviços diretos.
- O CTA de um novo parceiro por dia útil e os valores padrão de 10 parceiros, 5 serviços por parceiro e 10 serviços diretos permanecem disponíveis na rota correta.
- Preservadas a landing existente, as exclusões de assets institucionais da 0.18.10, regras comerciais, banco e financeiro.

## 0.18.10 — Limpeza de assets institucionais

- As imagens legadas de `public/assets/brand` e `public/icons` foram removidas do release; a identidade visual agora depende exclusivamente da configuração publicada por instalação em `/media/brand/`.
- Defaults, manifestos, favicon, PDF local e templates não dependem mais desses arquivos estáticos; a ausência de logo usa fallback textual seguro.
- O simulador acumulado de ganhos da 0.18.9 foi preservado. Nenhuma regra comercial, banco ou funcionalidade financeira foi alterada.

## 0.18.9 — Central CRM de orçamentos

- A rota `/parceiro/orcamentos` recebeu a composição CRM baseada na referência fornecida, com indicadores, filtros, paginação, tabela desktop, cards mobile e painel lateral de detalhes.
- Dados, snapshots e ações continuam vindo das APIs existentes; o filtro financeiro do endpoint de carteira agora é aplicado para parceiros e clientes dentro do escopo autorizado.
- Preservados compartilhamento, visualização, pedido, retomada/contratação, catálogo dos três serviços, menu do parceiro e correção do sitemap. Capturas locais em `docs/homologacao/0.18.9-partner-budgets/`.

## 0.18.9 — Menu de serviços do parceiro

- Cadastro de motor, Regularizar suspensão e Outras modificações passaram imediatamente abaixo de Início no menu do parceiro.
- A mesma ordem é reutilizada pelo menu lateral desktop e pelo drawer mobile/PWA; rotas, ícones, permissões e os demais itens foram preservados.
- Nenhuma funcionalidade de cliente, representante ou administrador, banco de dados, migration ou deploy foi alterada.
- Corrigido o fallback de indexação do sitemap: páginas públicas sem override recebem entrada quando `ALLOW_INDEXING=true`, enquanto `indexable:false`, áreas privadas e o bloqueio global continuam prevalecendo.
- O simulador de ganhos em `/parceiros` agora projeta o crescimento acumulado da rede em 3, 6 e 12 meses usando a comissão vigente da API, com gráfico, tabela mensal, hipótese de serviços diretos e meta de 22 novos parceiros mensais.

## 0.18.8 — Redesign profissional de representantes

- Reproduzida a referência visual fornecida exclusivamente em `/seja-representante` e `/seja-representante/cadastro`, com composição premium responsiva e CSS isolado.
- O cadastro reutiliza autenticação Google, CSRF, termos, validações e aprovação administrativa existentes; não usa handlers demonstrativos nem cria contas fora do fluxo oficial.
- O simulador consulta a comissão pública vigente no backend, sem expor dados privados ou fixar valor comercial no frontend.
- Preservados `noindex,nofollow`, ausência nos menus/sitemap e o restante da aplicação. Não houve migration, operação financeira, merge ou deploy.
- Capturas reais em Chromium, 1440×900 e 390×844, com verificação de overflow e checkboxes de 17px em `docs/homologacao/0.18.8-representative-design/`.

## 0.18.7 — Cadastro exclusivo de representantes e central administrativa

- Criada a landing page direta `/seja-representante`, com noindex/nofollow, identidade dinâmica e cadastro REPRESENTATIVE pendente sem autoaprovação.
- CPF/CNPJ permanece opcional no cadastro inicial e é validado quando informado; Google reutiliza o fluxo oficial existente.
- Restaurado o cadastro administrativo contextual para usuários, clientes, parceiros e representantes, com modal compacto, status inicial, empresa parceira e comissão configurável.
- Preservadas conversões de função, vínculos, carteiras, indicações, login Google e auditoria da 0.18.6; nenhuma migration ou operação remota foi executada.
- Homologação visual local em Chromium nas rotas administrativas e na landing, em 1440×900 e 390×844, sem overflow; capturas em `docs/homologacao/0.18.7-representative-registration/`.

## 0.18.6 — Gestão de usuários e CRM comercial

- Central administrativa compartilhada em `/admin/usuarios`, mantendo `/admin/clientes`, `/admin/parceiros` e `/admin/representantes` como listagens filtradas.
- Busca por dados cadastrais e vínculos, filtros de status/período, ordenação, paginação, ficha detalhada, edição, recuperação de acesso e ações administrativas com auditoria.
- Conversões CLIENT/PARTNER/REPRESENTATIVE preservam o mesmo `user_id`, perfis históricos, carteiras, ledger, saques, indicações e snapshots. Conversões sensíveis exigem motivo, confirmação e decisão explícita sobre vínculos ativos.
- Não foi criada Migration 042: as estruturas existentes são suficientes. A validação MariaDB descartável permanece pendente quando o binário local não estiver disponível; nenhum SQL remoto foi executado.
- Typecheck, lint, build, branding guard, diff-check, capturas locais e teste direcionado aprovados. A suíte completa registrou 929 testes aprovados em 130 arquivos, sem testes ignorados, com hook de 30 s.
- Auditoria final: empresas não ficam sem responsável, vínculos de representantes podem ser transferidos preservando histórico, comissão personalizada usa configuração/validação existentes e conversões concorrentes são rejeitadas quando a função esperada mudou. Integração real executada em MySQL 8.0.46 descartável; MariaDB 12.3.4 permanece pendente por indisponibilidade local.

## 0.18.5 — Entrada e cadastro com Google

- O mesmo botão em Login e Cadastro de cliente abre o painel correto ou retoma o orçamento. Só novos clientes precisam confirmar os termos e a ciência da política de privacidade.
- Uma conta Google já vinculada continua identificada pelo `sub`. A primeira associação automática exige e-mail confirmado do Gmail ou do Google Workspace, perfil não administrativo elegível e ausência de conflito.
- Administradores e titulares de contas existentes com e-mail externo confirmam a vinculação em Minha conta. Novos cadastros Google com e-mail externo confirmam um código de uso único pelo SMTP institucional.
- Cadastro, vínculo, perfil, auditoria e atribuição inicial são transacionais. As aprovações comerciais continuam obrigatórias. Nenhuma alteração de schema.

## 0.18.4 — Acesso pelo Google e cadastro simplificado

- Login e cadastro com o botão oficial do Google. O administrador configura o Client ID por instalação em Chaves API. Minha conta permite vincular ou desvincular com confirmação de senha.
- CPF e telefone podem ser preenchidos depois da criação da conta de cliente, antes de uma nova contratação. O endereço continua na etapa documental. Cadastros comerciais continuam sujeitos a análise.
- Os cadastros de parceiro aceitam os dois formatos de indicação do representante. A autenticação preserva a atribuição já vinculada à conta.
- [Configuração, Migration 041 e validação local](docs/0.18.4-google-auth.md).

## 0.18.3 — BI no MariaDB

- Corrigido o erro de sintaxe dos rankings de parceiros e representantes no MariaDB 12.3.4. As quatro ordenações continuam disponíveis.
- O painel sinaliza consultas indisponíveis e mantém os demais resultados. Os logs identificam o grupo, a requisição e o erro SQL sem incluir o texto da consulta ou dados pessoais.

## 0.18.2 — Visão executiva

- Painel desktop de finanças, conversão e operação em `/admin`, com oito períodos, filtros de negócio, rankings e detalhes paginados. O resumo mobile permanece independente.
- Leitura administrativa agregada por ambiente, com separação entre entradas, retenções externas, créditos, reservas e saques. [Metodologia e validação local](docs/0.18.2-admin-bi.md).

## 0.18.1 — Layout da central de notificações

- Validação em Chrome local corrigiu a distribuição das ações, a largura dos botões de configuração e o alinhamento dos seletores. As prévias exibem os canais selecionados.
- Editor de nova comunicação isolado em diálogo compacto, com canais horizontais, controles proporcionais e ações alinhadas.
- Responsividade mobile, foco visual e bloqueio do scroll do fundo preservados sem alterar o backend ou a fila.

## 0.18.0 — Comunicação premium, identidade e lançamento público

- Central administrativa de notificações com editor dedicado e indicadores operacionais.
- Campanhas persistidas continuam assíncronas; o worker existente é despertado após a gravação.
- Auditoria de branding preserva defaults/fallbacks técnicos e não remove assets sem prova de uso seguro.

## 0.17.9 — Central de comunicação premium

- Painel administrativo com indicadores, envio imediato assíncrono e prévia contextual por canal.
- Worker existente pode ser despertado após persistência da campanha, preservando fila, leases e idempotência.
- Nenhuma operação financeira, migration, disparo real ou deploy foi executado.

## 0.17.8 — Ativação Push e preferências de notificações

- Ativação Push contextual após login, com adiamento persistido e recuperação segura de subscriptions já autorizadas.
- Preferências de notificações preservadas por canal e categoria, sem alterar consentimento promocional ou o fluxo financeiro.
- Refinamento visual da central de notificações para desktop e mobile.

## 0.17.7 — Simplificação operacional

- A vitrine compartilhada de mídias respeita o destino específico de parceiro e representante, com contador, miniaturas e CTA de altura normal.
- O recebimento externo pode ser confirmado e aprovado em uma única operação transacional, mantendo idempotência, auditoria e validações de assinatura.
- Nenhum pagamento, saque, disparo, SQL, migration, merge ou deploy foi executado.

## 0.17.6 — Integração de mídias e publicação comercial

- Integra a prévia de mídias publicadas, com QR personalizado, à divulgação de parceiros e ao painel do representante.
- Corrige a validação da clonagem comercial para ignorar somente cobranças inativas/arquivadas já excluídas pela clonagem, sem desativar a verificação dos demais componentes.
- Fecha a confirmação de publicação em falhas, preservando os valores digitados e evitando confirmações concorrentes.
- Nenhum SQL, pagamento, saque, disparo, merge ou deploy foi executado.

## 0.17.5 — Central de marketing premium e saldos históricos

- Refatora a central administrativa de mídias com catálogo filtrável, indicadores, editor modal em três etapas e ações de publicação/duplicação/desativação.
- Centraliza a composição do QR personalizado também nas miniaturas, mantendo isolamento por usuário e resolução original no download.
- Adiciona diagnóstico somente-leitura e procedimento auditável para saldos históricos; nenhuma conversão financeira automática ou SQL remoto foi executada.

## 0.17.4 — Correção da central de mídias

- O painel administrativo recebe URLs autenticadas para originais e miniaturas, inclusive rascunhos, e o editor exibe a arte original com coordenadas na resolução real.
- A composição de QR aceita registros legados em string ou objeto, valida limites antes de publicar e retorna PNG com MIME e nome de arquivo coerentes.
- Download e compartilhamento validam a resposta HTTP e o `Content-Type`, impedindo que JSON de erro seja baixado como imagem.
- O catálogo usa composição responsiva compacta, com duas colunas no mobile e ações de tamanho estável.
- Nenhuma migration, operação financeira, deploy ou alteração de credenciais foi executada.

## 0.17.3 — Correções de rotas e auditoria financeira

- Registra no roteador SPA as áreas protegidas de mídias, divulgação e notificações, preservando autenticação, autorização e noindex.
- Remove a identidade fixa do `StatusPage`, usando a marca publicada da instalação.
- Adiciona diagnóstico somente-leitura do parceiro José, separado por ambiente financeiro, ledger, honorários externos, pagamentos, snapshots e saques.
- Migrations 038–040 não foram executadas nem modificadas; nenhuma operação financeira ou deploy foi realizado.
- Registra a causa provável da ocultação de saldos históricos por segregação `TEST`/`PRODUCTION` e o procedimento administrativo sem conversão automática ou duplicidade.

## 0.17.2 — Central de mídias e divulgação

- Complementa o editor de QR com prévia real, arraste por mouse/toque, redimensionamento quadrado, coordenadas em pixels da arte original e JSON copiável/importável.
- Fortalece o verify da Migration 040 para exigir estrutura, índice, FKs, InnoDB/collation e registro único.
- Completa os verifies 039/040 com comparação de colunas, defaults, nulabilidade, índices compostos e regras de FKs; valida leitura independente do QR composto.
- Adiciona catálogo administrativo de artes privadas, publicação por público e desativação auditável.
- Valida PNG/JPEG/WebP, dimensões e limites de pixels; mantém originais e miniaturas em `PRIVATE_DOCUMENTS_DIR/marketing-media`.
- Gera QR Codes server-side usando o vínculo do usuário autenticado, sem aceitar URL ou código arbitrário.
- Prepara a Migration 040, precheck, verify e geração portátil para as duas instalações; nenhum SQL remoto ou deploy foi executado.
- Estabiliza a suíte completa em 894/894 testes: mocks de atribuição direta, contrato de escolha de `/repNNNN` e proteção do instalador foram ajustados sem enfraquecer assertions.

## 0.17.1 — Indicação direta de clientes por representantes

- Adiciona atribuição direta persistida e protegida contra apropriação de clientes já atribuídos.
- Mantém os vínculos representante–parceiro existentes e reaproveita o snapshot financeiro/configuração de comissão.
- Expõe escolha de indicação em `/repNNNN`, com rotas específicas para cliente e parceiro, além de métricas mínimas no painel do representante.
- Integra a indicação direta ao projetor de notificações sem replay retroativo.
- Migration 039 e SQLs portáveis foram preparados para importação manual; nenhum SQL remoto, pagamento ou disparo real foi executado.

## 0.17.0 — Central de notificações

- Central interna, preferências por categoria e dispositivos Web Push nos painéis compartilhados.
- Fila MySQL, campanhas segmentadas, templates HTML com identidade publicada e processamento assíncrono com leases, deduplicação e tentativas.
- Migration 038 manual e instalador consolidado com transporte simulado por padrão.
- VAPID e segredo de descadastro podem ser gerados automaticamente, criptografados no cofre de credenciais existente e diagnosticados no painel; inclui teste controlado apenas para a própria conta do administrador.

## 0.16.16 — Manifesto multimarca

- Os dois endereços do manifesto usam a marca publicada no Node.js. O build deixa de incluir a cópia estática legada que a hospedagem podia servir no lugar da rota dinâmica.
- Mantém a identidade das PWAs existentes na raiz do domínio e declara as dimensões e o formato dos ícones personalizados.
- O Open Graph informa o tipo e as dimensões do arquivo disponível, com fallback para imagens válidas. O robots.txt permite prévias sociais nas páginas públicas e mantém o bloqueio geral quando a indexação está desativada.
- A página de parceiros e suas quatro variantes ganham layout compacto, FAQ ampliada e estimativa de ganhos por modalidade com regras e valores do catálogo publicado.

## 0.16.15 — Open Graph multimarca

- Restaura a apresentação comercial da 0.16.14. A home usa exclusivamente a personalização comercial, e o SEO da página inicial gerencia somente metadados, compartilhamento e indexação.
- Concentra o conteúdo orgânico do Despachante.Autos em `/despachante-online`, `/despachante-perto-de-mim`, `/despachante-sp` e na central `/guias`, acessível por um único link no rodapé.

- A personalização administrativa agora permite configurar título, descrição e imagem de compartilhamento (PNG/JPEG, recomendação 1200 × 630 px) no JSON de branding existente.
- O HTML inicial das páginas públicas entrega metatags Open Graph e Twitter completas, com URLs HTTPS absolutas baseadas em `config.publicBaseUrl`, imagem pública e fallback seguro por instalação.
- Links de serviços, parceiros, representantes e cadastro público preservam a identidade publicada e os parâmetros de indicação sem expor dados privados.
- SEO por página no painel de personalização, com título, descrição, H1, texto, FAQ, preferência de indexação e prévia de busca. O Despachante.Autos recebe editorial próprio para São Paulo, páginas de regularização ligadas ao catálogo e guias de documentação.
- Canonical, sitemap e dados estruturados usam o domínio da instalação. Páginas privadas e respostas 404 ficam fora do índice. Os links legados de cadastro de parceiros preservam a indicação até o formulário.

## 0.16.14 — identificação do veículo na contratação

- A identificação veicular reutiliza categoria, marca/modelo e placa já persistidos no orçamento, com nomes amigáveis em português e fallback para “Não informado” somente quando não houver dados.
- A informação é exposta de forma segura nos detalhes de orçamento/pedido, acompanhamento, documentos, pagamento público e listagens autenticadas, sem alterar snapshots, regras comerciais ou o motor financeiro.
- Links de indicação e convites de representantes agora são gerados pelo backend com `config.publicBaseUrl`, preservando o código `ref`, o vínculo por instalação e as ações de copiar, compartilhar, WhatsApp e QR Code.
- A Migration 037 prepara identificadores curtos persistentes (`/rep1001`) com sequência própria, mantendo os links legados e sem alterar comissões ou vínculos.
- O precheck 037 não acessa a coluna antes de sua criação; o verify exige tipo, índice único, sequência consistente, ausência de duplicidades e registro único. A aplicação 0.16.13 permanece compatível durante a importação pelo fallback ao link longo.

## 0.16.13 — homologação final de produção

- A contratação de serviços aptos exibe orientação de viabilidade e início do processo após a confirmação do pagamento; serviços sujeitos a análise adicional preservam suas orientações específicas.
- Shells móveis de orçamento, resultado, contratação e checkout passaram a renderizar somente em viewport móvel, evitando cabeçalhos móveis sem formatação no desktop.
- A apresentação do Mercado Pago diferencia TEST e PRODUCTION, incluindo o CTA `Gerar Pix` e mensagens comerciais sem aviso de teste em produção; a seleção efetiva continua sob autoridade do backend.
- Corrigida a consulta final da Migration 036 para usar `schema_migrations.applied_at`, sem criar nova migration ou executar SQL remoto.


## 0.16.12 — simplificação do gerenciamento de serviços e preços

- A cobrança `MERCOSUR_PLATE_AUTHORIZATION` deixou de fazer parte da configuração comercial ativa e não entra em novos orçamentos; históricos e versões publicadas permanecem preservados.
- Preparada a Migration 036 com precheck, atualização e verify para desativação idempotente do item e remoção apenas de referências em rascunhos.
- O editor de serviços passou a unificar valores e vínculos de cobranças; alterações estruturais em versões publicadas criam rascunho automaticamente.
- O instalador portátil e o gerador de SQL passam a contemplar a Migration 036; nenhum SQL remoto foi executado.

## 0.16.11 — branding na divulgação de parceiros

- Links de indicação, QR Codes, WhatsApp, compartilhamento nativo e textos prontos usam a URL pública confiável da instalação e a identidade publicada.
- A rota de referência continua preservando atribuição, códigos e regras comerciais; nenhum dado financeiro foi alterado.
- Não foram executados SQLs, migrations, pagamentos ou alterações de credenciais.

## 0.16.10 — motivos reais de recusa e ajuste da Hero desktop

- Respostas da Orders API agora preservam status, status_detail, IDs e request-id sanitizados, distinguindo recusa confirmada de falha inconclusiva.
- FUND, CALL, SECU e OTHE recebem mensagens específicas; timeouts e erros 5xx permanecem pendentes para reconciliação.
- A Hero desktop passou a usar altura baseada no conteúdo e proporções naturais, sem alterar o layout mobile.
- Não foram executados pagamentos, SQLs, migrations ou alterações de credenciais.

## 0.16.9 — modal para falhas técnicas de pagamento

- Falhas técnicas ou de comunicação no pagamento agora abrem um diálogo centralizado, responsivo e acessível, sem substituir o checkout nem iniciar nova cobrança.
- O botão `Tentar novamente` apenas fecha o diálogo; recusas reais do cartão permanecem no fluxo específico de recusa.
- Não foram executados pagamentos, SQLs, migrations ou alterações de credenciais.

## 0.16.8 — homologação financeira multimarcas

- A URL exibida no painel de integrações Mercado Pago passa a ser calculada pelo `PUBLIC_APP_URL` validado no servidor, preservando o isolamento entre instalações.
- A validação de origem usa a configuração pública da instalação, sem aceitar domínio fixo de outra marca.
- Recusas do Orders API, incluindo o cenário de teste OTHE, são persistidas como `REJECTED` com detalhe normalizado e orientação para tentar outro cartão, parcelas ou Pix; respostas inconclusivas continuam `PENDING` para reconciliação.
- O Card Payment Brick apresenta erro específico sem expor dados do SDK e permite recarregar o formulário; cada nova tentativa continua usando sua própria chave de idempotência.
- Não foram executados pagamentos, SQLs, migrations ou alterações de credenciais; a causa de uma ocorrência online específica deve ser confirmada com o diagnóstico sanitizado do provedor.

## 0.16.7 — refinamento visual da personalização multimarcas

- Adicionado `home.highlightText` opcional, com compatibilidade para configurações anteriores, edição administrativa e renderização independente do título da home.
- Corrigido o Hero para preservar a proporção integral dos banners, quebrar títulos longos com segurança e impedir sobreposição entre texto e imagem.
- Padronizados os cards de assets institucionais com prévias delimitadas, `object-fit: contain`, limites responsivos e suporte consistente a logos, banners, ícones PWA e imagem SEO.
- Tokens de cor publicados passam a alimentar também os aliases administrativos legados, sem alterar cores semânticas.
- `/manifest.json` e `/manifest.webmanifest` compartilham uma fonte dinâmica de identidade e versão, com cache desabilitado para evitar divergências com o runtime.


## 0.16.6 — otimização mobile da página de serviços

- Compactada a composição mobile de `/servicos`, com título, subtítulo e espaçamento adequados para telas estreitas.
- Mantida a grade de duas colunas com imagens 16:9, cards de altura uniforme e áreas de toque de pelo menos 44px.
- Atualizado o CTA dos serviços de orçamento para `Consultar valores` e removida a referência fixa `SERVIÇOS DOC MOTOR`.
- Metadados da página passam a usar o nome institucional publicado, preservando a identidade multimarcas.
- A página `/parceiros`, páginas comerciais e autenticação pública passam a renderizar logos, títulos e mensagens novas a partir do `BrandProvider`; e-mails operacionais e metadados server-side também usam a identidade publicada.
- O branding guard agora percorre `src`, `server` e `public`, com allowlist explícita para defaults, manifest, fixture histórica e fallback de e-mail; referências visuais fixas fora dessas exceções falham a verificação.
- Homologação local com Chrome headless em 390px e 1440px para Doc Motor e Despachante.Autos: imagens com `naturalWidth > 0`, visíveis e sem overflow horizontal. Evidências em `docs/homologacao/0.16.6-branding-audit/`.
- Nenhuma alteração foi feita no armazenamento/entrega de mídia, catálogo, regras comerciais, banco ou pagamentos.

## 0.16.5 — mídia institucional pública

- Adicionada a rota pública `/media/brand/:filename` para GET/HEAD, servindo exclusivamente o diretório institucional persistente com validação de caminho e symlink já existente.
- Uploads passam a retornar a nova URL; configurações publicadas com `/api/brand-assets/` são normalizadas sem migration, mantendo a rota legada compatível.
- Upload administrativo, documentos privados, CSRF, autorização e isolamento por instalação permanecem protegidos.
- O teste HTTP sem cookies cobre a rota nova, compatibilidade legada, GET/HEAD, 404, traversal, upload anônimo e documento privado.
- O armazenamento canônico agora é `PRIVATE_DOCUMENTS_DIR/brand-assets`, criado na inicialização; `BRAND_ASSETS_DIR` é somente fallback temporário de leitura até a cópia opt-in.
- O procedimento `npm run migrate:brand-assets` faz auditoria/dry-run e copia sem excluir nem sobrescrever conflitos, preservando os nomes e as URLs dos assets.

## 0.16.4 — responsividade da identidade mobile

- Corrigida a composição mobile do Hero para preservar a proporção integral dos banners, impedir overflow horizontal e permitir quebra segura de títulos, nomes de marca e CTAs em larguras estreitas.
- Diferenciados os CTAs do Hero (`Conheça nossos serviços` e `Ver todos os serviços`), mantendo a ação principal e removendo duplicidade textual.
- O acesso HTTP aos assets institucionais permanece dependente da correção do deploy Hostinger: não foi adicionado fallback silencioso para Doc Motor.

## 0.16.3 — integração da identidade multimarcas no runtime

- Corrigida a renderização responsiva dos logos: o cabeçalho mobile usa `logoDark` e os logos institucionais não recebem mais inversão ou mistura de cores por filtro CSS.
- Homologação visual local com Chrome headless e fixtures das marcas Doc Motor e Despachante.Autos em 360, 390, 768, 1440 e 1920 px; imagens carregadas após cold load/reload e sem overflow horizontal. Evidências em `docs/homologacao/0.16.3-mobile-brand/`.
- A home real passou a consumir textos, CTA, serviços em destaque e seções visíveis da configuração publicada.
- Heroes desktop/mobile e banner de rodapé usam os assets publicados, com fallback seguro e proporção preservada.
- Logos de rodapé mantêm as cores originais; copyright, metadados e shells autenticados usam o nome institucional publicado.
- O painel separa prévias de banners dos cards de logos e não oferece reutilização de logo em banners.
- O runtime-config usa `no-store` para evitar identidade publicada desatualizada após publicação.

## 0.16.2 — correção do upload de assets institucionais

- Corrigida a validação de PNG completo no upload: a assinatura é comparada nos oito bytes oficiais, mantendo as validações de conteúdo, tipo e tamanho.
- Mantidos JPEG e WebP, isolamento do diretório institucional, CSRF, autorização, auditoria e histórico de assets.
- O painel de personalização utiliza melhor a largura desktop e apresenta prévias horizontais proporcionais, sem perder a responsividade.

## 0.16.1 — gerenciamento seguro de assets institucionais

- O painel `/admin/personalizacao` passou a gerenciar individualmente logos, banners, favicon, ícones PWA e imagem de compartilhamento, com prévia, substituição, remoção do rascunho, restauração do padrão e reutilização do logo principal.
- Assets novos usam o diretório institucional isolado por instalação, com precedência `BRAND_ASSETS_DIR` → `PRIVATE_DOCUMENTS_DIR/brand-assets` → fallback local de desenvolvimento; documentos privados não são publicados.
- Uploads novos aceitam apenas PNG, JPEG e WebP validados por assinatura, com CSRF, autorização administrativa e auditoria preservados. Arquivos históricos não são apagados ao remover uma associação do rascunho.
- O manifest dinâmico reconhece o ícone PWA adaptável sem alterar regras comerciais, financeiras, OCR, migrations ou credenciais.

## 0.16.0 — plataforma multimarcas

- Adicionada configuração de identidade visual versionada por instalação, com fallback seguro para Doc Motor e tokens CSS compartilhados.
- Corrigida a validação da Migration 035 para a representação real de defaults no MariaDB 12.3.4, incluindo `CURRENT_TIMESTAMP()`, `NULL` opcional, chave primária e `ON UPDATE`.
- Criado painel administrativo `/admin/personalizacao` com rascunho, prévia e publicação auditada; logos e caminhos públicos são validados pelo backend.
- O runtime-config e o manifest web passam a refletir a marca publicada sem expor segredos ou misturar documentos privados.
- Mantidos login, aceite explícito dos termos, vínculo auditável de orçamento, fluxos CLIENT/PARTNER, documentos, financeiro e staging.

## 0.15.5 — simplificação do orçamento de suspensão

- A pergunta sobre autorização prévia do Detran não é mais exibida; o payload mantém a premissa canônica `suspension.prior_authorization=NO` para compatibilidade com a definição publicada.
- A pergunta sobre a modificação já realizada permanece disponível.
- A numeração das seções do formulário agora acompanha a exibição do checklist condicional.

## 0.15.4 — correções dos formulários de serviços

- Removido o shell de orçamento mobile do caminho desktop, evitando que cabeçalho e seta móveis apareçam fora do container em motor, suspensão e demais modificações.
- Restaurados na definição autoritativa da suspensão os campos obrigatórios sobre modificação já realizada e autorização prévia do Detran, com opções e validações preservadas.
- Mantida a composição mobile compartilhada, agora com categoria/UF e tipo de alteração/tipo de suspensão organizados em grade responsiva.

## 0.15.3 — correção do cabeçalho desktop

- Removido o wrapper de cabeçalho mobile do caminho desktop de acompanhamento; a composição mobile continua exclusiva do viewport móvel, inclusive para parceiros.
- Mantidos abas, cards, upload e toda a jornada documental sem alteração de regras ou APIs.

## 0.15.2 — experiência mobile nativa por jornada

- Reestruturadas as três superfícies piloto com componentes próprios em `src/mobile`: orçamento, resultado e acompanhamento documental; não há DOM desktop ativo no viewport mobile.
- A jornada documental mobile usa cards de pendência/recebimento, resumo de endereço, tabs de andamento e bottom sheet acessível para câmera, galeria e arquivos, mantendo upload, CSRF, autorização e endpoint existentes.
- Reestruturadas as superfícies reais de orçamento, resultado, contratação, checkout e acompanhamento com composições mobile compartilhadas, mantendo estado, APIs, validações e regras de negócio existentes.
- A jornada documental usa cards compactos e o mesmo painel para CLIENT, PARTNER e colaboradores autorizados; o upload continua local e protegido, sem novo sistema de armazenamento.
- Corrigida a duplicidade visual de “Verificar pagamento” quando já existe uma tentativa Pix ativa. OCR/OpenCV, pagamentos, documentos, perfis e desktop permanecem sem alteração funcional.
- Auditoria estrutural: o mobile documental passou a consumir exclusivamente `OperationalDocumentsClientPanel`, `DocumentCapture` e o cliente HTTP/CSRF canônicos; foram removidos upload Base64 e interpretação paralela de pendências/status.
- O seletor de upload separa câmera, galeria e arquivos com ícones SVG e acessibilidade preservada; formulários e resultados alternam por React, sem `:has()`, e o resultado mobile ganhou status único, detalhes recolhidos e ações secundárias com ícones.
- Integrada a referência visual em `docs/design/mobile-reference/` às composições reais de orçamento e documentos: o formulário de motor usa os campos/handlers existentes, o acompanhamento documental ganhou hero/progresso/abas e o bottom sheet mantém câmera, galeria e arquivos separados.
- Refinada a expansão da jornada: orçamento sem banner introdutório, resultado com valor diretamente no card azul e CTA prioritário, títulos documentais legíveis, checkout e pagamento confirmado em composições próprias e acompanhamento com resumo, documentos, andamento e opções.
- Capturas finais em `docs/homologacao/0.15.2-final-compare/` cobrem nove rotas reais com fixtures, viewport `390x844` e largura sem overflow; não substituem homologação com autenticação, MariaDB ou Hostinger.
- Refinamento final: resultado mantém valor e CTA em hierarquia de destaque, checkout Pix usa composição mobile compacta, pagamento confirmado prioriza o envio documental e as abas do acompanhamento exibem painéis independentes. A evidência atualizada está em `docs/homologacao/0.15.2-final-compare-v2/`.


## 0.15.1 — experiência mobile de serviços

- Criada uma camada compartilhada de composição mobile para catálogo, cards de pedidos, resumo de preços, status de pagamento, timeline documental e bottom sheets, sem duplicar estado, APIs, validações ou regras de negócio.
- Aplicada aos cards do catálogo público, orçamento público, listagem de regularizações, acompanhamento de pedidos e resumo do checkout, preservando CLIENT, PARTNER, colaboradores autorizados e links públicos.
- Mantidos OpenCV, captura, OCR, perfis documentais, procurações, declarações, Mercado Pago TEST, carteira, saques, comissões e histórico. A limitação de reconhecimento da CNH em imagem continua documentada como pendência futura.

## 0.15.0 — captura documental inteligente local

- Correção adaptativa: a imagem original é reconhecida primeiro; OpenCV/Canvas só é carregado para campos ausentes, inválidos ou sem leitura suficiente. Resultados originais válidos são preservados e divergências alternativas ficam marcadas para conferência.
- Corrigida a regressão do CRLV que promovia `9BWZZZ2377VT00425` em vez do chassi original válido; o benchmark corrigido recuperou 3/3 campos do CRLV PNG. O parser do laudo também separa o resíduo `DO` do rótulo “número do motor” sem remover prefixos legítimos.
- Benchmark real em Chrome headless: 29/30 campos exatos nos 12 cenários sintéticos, sem incorretos ou falsos positivos; o único ausente continua sendo RG na CNH genérica, comportamento também observado na main e encaminhado para conferência/perfil calibrado.
- Complementada com `@techstark/opencv-js` `5.0.0-release.1` (Apache-2.0), carregado sob demanda a partir do bundle local para imagens raster, sem CDN ou API externa.
- O pipeline OpenCV tenta contornos/quadrilátero, correção de perspectiva, CLAHE, abertura morfológica, Laplaciano e escolhe Otsu ou binarização adaptativa conforme a leitura da imagem; toda matriz é liberada ao final e Canvas continua como fallback.
- Adicionada captura compartilhada por arquivo/galeria e câmera traseira sem áudio para os fluxos documentais, com fallback manual, limpeza dos tracks e sem persistência local de documentos.
- Imagens raster agora passam por preparação local conservadora antes do Tesseract: orientação decodificada pelo navegador, redimensionamento limitado e contraste suave somente quando necessário; o arquivo original continua sendo a evidência recebida.
- O diagnóstico administrativo e a conferência de extração reutilizam o mesmo extrator, perfis, validações e OCR local já publicados. Não foram alterados PDF, regras financeiras, banco ou credenciais.

## 0.14.19 — conclusão direta de saques

- O administrador conclui novas solicitações em uma única ação (`REQUESTED → PAID`) e pode concluir solicitações legadas em `APPROVED`, sem transferência automática.
- A baixa da reserva, lançamento `WITHDRAWAL_PAID`, data, responsável e auditoria continuam atômicos, idempotentes e segregados por ambiente.
- O painel usa as abas Pendentes, Concluídos, Recusados, Cancelados e Todos; parceiro e representante visualizam Solicitação → Concluído, com legado aprovado identificado como em processamento.

## 0.14.18 — acompanhamento de saques

- Parceiros e representantes acompanham solicitações pela mesma projeção paginada de `withdrawal_requests`, com status, etapas, chave Pix mascarada, datas e motivos de recusa/cancelamento.
- Acompanhamento leve atualiza saques em andamento sem WebSocket; o ledger continua sendo apenas a fonte das movimentações contábeis.
- A central administrativa sincroniza a aba, indicadores e mensagem após aprovação, pagamento, recusa ou cancelamento, sem alterar a máquina financeira.

## 0.14.16 — sistema definitivo de saques manuais

- TEST e PRODUCTION usam o mesmo fluxo manual de solicitação, reserva, aprovação, confirmação, recusa e cancelamento, preservando a origem financeira apenas para segregação e auditoria.
- Parceiros e representantes solicitam saques pelo mesmo modal compartilhado; o administrador processa o Pix externamente e registra a confirmação no painel `/admin/saques`, sem transferência automática.
- Removida a linguagem de saque simulado, sem alterar locks, transações, idempotência, ledger, comissão, honorários externos ou isolamento TEST/PRODUCTION.

## 0.14.15 — homologação do ciclo de saques

- Saques TEST agora percorrem o ciclo completo de solicitação, reserva, aprovação, confirmação simulada, rejeição ou cancelamento; nenhuma transferência bancária ou API de pagamento é executada.
- O ambiente financeiro continua sendo definido exclusivamente pelo backend, com isolamento TEST/PRODUCTION, locks, transições idempotentes, ledger de pagamento e auditoria transacional.
- Parceiro, representante e administração exibem o ambiente e a ação correspondente; o painel administrativo ganhou filtros e indicadores de saques.
- O Verify da reconciliação 0.14.14 foi tornado independente e somente leitura, sem tabela temporária ou dependência de sessão. O recovery não foi reexecutado e nenhum SQL remoto foi executado.

## 0.14.14 — reconciliação histórica de honorários externos

- A recuperação histórica reutiliza `settlePartnerExternalHonoraria`, exige pedido `PARTNER_NET_PAYMENT` pago, empresa vinculada, pagamento BRL compatível com o snapshot, ambiente consistente e honorária retida positiva.
- A data efetiva da liquidação usa a confirmação persistida do pagamento; `created_at`, eventos e auditoria preservam o momento da recuperação manual. Unicidade por pedido/idempotência e lock transacional impedem duplicidade.
- Créditos de plataforma existentes passam a sincronizar `PLATFORM_PAID` sem alterar ledger ou saldo. Honorários externos continuam fora da carteira e comissões de representantes permanecem independentes.
- Precheck, recovery e verify manuais estão em `database/updates/0.14.14_external_settlement_reconciliation_*.sql`. Nenhum SQL foi executado remotamente.

## 0.14.13 — dashboard financeiro do parceiro

- Dashboard e carteira compartilham indicadores de ganhos, recebimentos externos, saldo atual, reservas, saques, serviços e honorários previstos; filtros em America/Sao_Paulo, gráficos locais e histórico paginado.
- A projeção de leitura soma os honorários externos confirmados aos créditos líquidos de estornos, sem criar lançamentos nem aumentar o saldo sacável. R$ 160 em carteira + R$ 160 externos representam R$ 320 em ganhos e R$ 160 disponíveis antes de reservas.
- Atalhos operacionais preservados, detalhes cadastrais/equipe em seção secundária e códigos de vínculo traduzidos. Mantidas permissões existentes por empresa e segregação TEST/PRODUCTION.
- O proprietário confirmou a homologação financeira TEST dos dois modos de recebimento e da comissão do representante na conclusão; esta entrega altera somente relatórios e interface. Sem migration, merge, deploy ou operação financeira remota.

## 0.14.10

- O ciclo de calibração PDF agora persiste baseline explícito, sistema de coordenadas, geometria e transformações sem conversão Y adicional; versões legadas sem baseline continuam no caminho de compatibilidade.
- A prévia administrativa pode renderizar a configuração atual do editor antes do salvamento, e a geração expõe diagnóstico técnico sem dados pessoais: modelo, versão, hashes, sistema e coordenadas efetivas.
- A tela administrativa separa configurações gerais, ações e calibrador, com layout responsivo; a validação de round-trip verifica a posição do texto no PDF real, incluindo o ano em dois dígitos.
- Não houve migration, SQL remoto, alteração de OCR, pagamentos, credenciais ou documentos assinados. A homologação visual autenticada e a execução com MariaDB real permanecem pendentes.

## 0.14.9

- O calibrador PDF passa a declarar e reutilizar o sistema `NORMALIZED_TOP_LEFT`, usando a dimensão real da matriz na prévia e na geração. O zoom agora amplia o canvas dentro de uma superfície rolável, e a amostra respeita o baseline persistido.
- O editor administrativo ganhou toolbar compacta, etiquetas discretas por padrão e ação para criar nova versão DRAFT com a calibração oficial corrigida, preservando versões publicadas e documentos históricos.
- A calibração oficial reposiciona CEP e chassi após os rótulos impressos, com larguras ajustadas para os formatos completos sem sobreposição.
- Não houve alteração de OCR, regras financeiras, pagamentos, migrations, credenciais ou SQL remoto. A validação visual online permanece pendente.

## 0.14.8

- Refinamento visual dos cards documentais: o CTA Gov.br ganhou destaque principal e escala proporcional, enquanto visualizar, baixar, editar e enviar assinatura ficaram em hierarquia secundária responsiva.
- O overlay do calibrador PDF ficou mais fino e discreto sem alterar coordenadas persistidas, modelos publicados, histórico ou compatibilidade legada.
- Não houve alteração de regras documentais/financeiras, OCR, migrations, SQL remoto, credenciais ou pagamentos.

## 0.14.7

- O editor de formulários `PDF_FORM` agora usa baseline explícito, métricas reais da fonte, ajuste de ano para dois dígitos, controles de zoom/alinhamento/fonte e resize com coordenadas normalizadas. Modelos legados continuam usando o caminho de compatibilidade e modelos publicados não são alterados automaticamente.
- A configuração inicial da declaração oficial Detran-SP foi recalibrada com caixas proporcionais, demonstração fictícia e prévia gerada pelo mesmo motor do documento final. O asset de assinatura Gov.br foi incorporado aos cards compartilhados de procuração e declaração, preservando o redirecionamento existente.
- O CTA Gov.br recebeu destaque principal e escala proporcional no desktop/mobile; visualizar, baixar, editar e enviar assinatura ficaram como ações secundárias com espaçamento e hierarquia mais leves. O overlay do calibrador ficou visualmente mais fino sem alterar coordenadas persistidas ou o caminho legado.
- A validação visual final do PDF no ambiente online permanece pendente; não houve migration, SQL remoto, pagamento real ou alteração financeira.

## 0.14.6

- A jornada documental mantém CLIENT, PARTNER e colaboradores autorizados no mesmo painel e na mesma política de dependências. O endereço agora começa somente pelo CEP, permite consulta explícita, fallback manual e confirmação única com número ou `S/N`.
- Dados confirmados na conferência documental são persistidos na ficha operacional canônica com origem e auditoria, reaproveitados entre procuração e declaração e protegidos contra substituição por valores vazios ou divergentes.
- Procuração e declaração podem ser editadas antes do envio assinado, gerando nova versão sem apagar histórico nem duplicar a solicitação de assinatura; após envio assinado, a alteração fica bloqueada.
- A geração documental passou a rejeitar divergências materiais de identificação, veículo e motor nos dois fluxos. Não houve migration, SQL remoto, pagamento real ou alteração de regras financeiras.

## 0.14.5

- A jornada documental progressiva agora usa uma política única no backend para cliente, parceiro e colaboradores autorizados nos modos `CLIENT_CHECKOUT`, `PARTNER_CUSTOMER_PAYMENT_LINK` e `PARTNER_NET_PAYMENT`.
- CRLV e identificação ficam disponíveis primeiro; a procuração só aparece após ambos serem recebidos, e a declaração só aparece após CRLV, identificação e ECV quando aplicável. A nota fiscal continua imediata quando prevista no orçamento.
- O checklist preserva exigências futuras, enquanto contadores e próxima ação mostram apenas pendências executáveis. Uploads atualizam a jornada sem recarregar o documento da página.
- Não houve migration, SQL remoto, alteração financeira, pagamento real ou mudança nos motores OCR/documentais homologados.

## 0.14.4

- O calibrador documental agora mantém cada página renderizada como superfície independente, inicia na página 1 e oferece navegação Anterior/Próxima, indicador Página X de Y e seleção direta.
- Regiões de página persistem `page` junto das coordenadas normalizadas; regiões antigas sem esse campo continuam compatíveis e são aplicadas como antes. A extração e o diagnóstico exibem a página de origem e não aplicam uma região calibrada a outra página.
- A implementação permanece somente na branch dedicada, sem migration, SQL remoto, pagamento real ou deploy nesta etapa.

## 0.14.3

- Perfis documentais agora devolvem respostas HTTP específicas e mensagens em português para falhas de validação, publicação, rascunho e versão, sem transformar erros de domínio em `INTERNAL_ERROR`.
- O painel de perfis permite revisar critérios de compatibilidade identificados na amostra, preserva a confirmação manual e interrompe a publicação se os critérios não forem persistidos.
- A leitura do número do motor valida contexto e rejeita observações, rótulos, divergências e texto institucional; o backend também bloqueia geração documental com valor inválido.
- Não houve migration, SQL remoto, pagamento real ou deploy nesta branch; a homologação do ECV e do pedido `OS-2026-000030` permanece pendente.

## 0.14.2

- Adicionado suporte ao perfil de reconhecimento `ECV_REPORT` no calibrador e no diagnóstico, reutilizando PDF.js/Tesseract locais para extrair o número do motor do laudo de vistoria.
- A declaração de procedência lícita só é liberada após um ECV recebido/aprovado; o número do motor do CRLV não é usado automaticamente e a substituição do laudo exige nova conferência.
- O formulário da declaração foi simplificado com identificação condicional de pessoa jurídica, nome social opcional, resumos de endereço/veículo e validação equivalente no backend. Campos empresariais ocultos não entram no PDF oficial.
- A suíte local foi validada em 101 arquivos/650 testes, com um worker e sem paralelismo entre arquivos; lint, typecheck, build, sintaxe Node.js e `git diff --check` também passaram.
- Mantidos o PDF oficial Detran-SP, modelos publicados, documentos históricos, regras financeiras e ambiente de teste. Não houve migration, SQL remoto, pedido real ou pagamento real.

## 0.14.1

- Adicionado suporte a modelos documentais oficiais em PDF, preservando a matriz original e aplicando somente uma camada de preenchimento.
- O painel `/admin/modelos-documentos` pode carregar a Declaração de Procedência Lícita do Motor — Anexo III — Detran-SP como rascunho, anexar/substituir o PDF privado, calibrar campos visualmente, gerar prévia e publicar mediante confirmação administrativa.
- A declaração usa `LEGAL_DECLARATION`, UF `SP` e os serviços `ENGINE_REGISTRATION`/`ENGINE_NO_INVOICE`; não exige RENAVAM nem cria conteúdo jurídico novo. Não houve migration, SQL remoto ou pagamento real.
- A geração confere placa, identificação do proprietário, tipo de veículo e número do motor quando houver dados autoritativos; divergências materiais permanecem para revisão humana.

## 0.14.0

- O checklist documental do motor agora deriva a exigência condicional da resposta persistida no orçamento: `ENGINE_INVOICE` para motor com nota fiscal e `ENGINE_ORIGIN_DECLARATION` para motor sem nota fiscal, sem duplicar perguntas no envio.
- Adicionada geração idempotente da declaração de procedência lícita a partir de modelo `LEGAL_DECLARATION` publicado e compatível. Sem modelo aprovado, o sistema informa a dependência administrativa e não inventa conteúdo jurídico.
- Uploads, geração, assinatura e solicitações de ajuda atualizam a jornada pelo estado persistido; a próxima ação deixa de depender de estado visual antigo. A recuperação de pedidos antigos cria somente solicitações ausentes, preservando arquivos, valores, pagamentos, comissões e históricos.
- Mantidos Mercado Pago TEST, regras financeiras, OCR local, modelos documentais, armazenamento privado e migrations existentes. Não houve migration nova, SQL remoto ou pagamento real nesta branch.

## 0.13.4

- Corrigido o acesso operacional de parceiros a pedidos contratados por `PARTNER_NET_PAYMENT` e `PARTNER_CUSTOMER_PAYMENT_LINK`: solicitações sem destinatário explícito são tratadas como escopo da empresa parceira já autorizada, sem expor pedidos de outras empresas ou destinatários privados.
- Upload, download, OCR, procuração e solicitação de ajuda reutilizam a mesma política de autorização; o checklist documental deixou de considerar endereço salvo ou lista invisível como conclusão.
- A jornada `/parceiro/servico/:id` agora usa o contexto “Meus serviços”, preserva a autorização por empresa e mantém CLIENT_CHECKOUT, snapshots, finanças, migrations 033/034 e armazenamento privado inalterados. Sem SQL remoto, migrations novas ou pagamentos reais nesta branch.

## 0.13.3

- Honorários de `PARTNER_NET_PAYMENT` agora são contabilizados automaticamente após confirmação autoritativa do pagamento, usando a honorária do snapshot financeiro persistido e uma chave idempotente por pedido.
- A contabilização é reutilizada na reconciliação, webhook e recuperação administrativa de pedidos já pagos; pagamentos pendentes, recusados, cancelados, estornados ou contestados não geram liquidação automática.
- Removida a confirmação manual no checkout. O parceiro vê o status esperado, aguardando ou contabilizado, sem crédito na carteira/ledger e sem duplicidade no fluxo de `COMPLETED`.
- Mantidos Mercado Pago TEST, Migration 034, separação TEST/PRODUCTION, regras de comissão, dados históricos e esta versão somente na branch dedicada. Não houve SQL remoto, migration nova ou pagamento real.

## 0.13.2

- Corrigida a contratação do parceiro para remover campos opcionais vazios do payload e normalizar espaços no backend, mantendo validação estrita dos valores preenchidos e mensagens por campo em português.
- A contratação agora abre em modal/painel responsivo com uma ação principal, cards de modalidade, resumo financeiro persistido e dados complementares opcionais recolhidos.
- Pagamento líquido encaminha diretamente ao checkout do parceiro; links para pagamento do cliente permanecem com ações de abrir, copiar e compartilhar.
- Mantidos Mercado Pago TEST, Checkout Transparente, idempotência, Migration 034, regras financeiras e arquivos locais protegidos. Esta versão permanece somente na branch dedicada.

## 0.13.1

- Corrigido o roteamento da contratação iniciada pelo parceiro: o resultado do orçamento agora oferece imediatamente pagamento pelo cliente ou pagamento líquido pelo parceiro, sem encaminhar para o login de cliente.
- Unificado o checkout autenticado e público nos componentes de Pix, cartão, QR Code, conciliação, tentativas e mensagens financeiras existentes, preservando TEST, idempotência e bloqueios de produção.
- Permitida a retomada segura de pedidos pendentes pelo parceiro, com nova emissão de link autorizada ou retorno ao checkout líquido, sem criar pedidos duplicados.
- Exibidos snapshots financeiros do parceiro e declaração manual de honorários externos sem crédito automático na carteira.
- Nenhuma migration, pagamento real ou integração paga foi executada; a validação online e a homologação funcional permanecem pendentes nesta branch.

## 0.13.0

- Preparada a contratação pelo parceiro a partir de orçamentos próprios, com modo de pagamento por link seguro ou pagamento líquido pelo parceiro.
- Adicionados snapshots financeiros separados para valor bruto, honorária externa, valor devido à plataforma e comissão do representante, preservando a liberação de comissões somente após `COMPLETED`.
- Incluídos controles idempotentes para links de pagamento e registros de honorárias externas; a Migration 034 foi importada manualmente e homologada pelo proprietário na Hostinger (MariaDB 12.3.4).
- Mantidos Mercado Pago TEST, staging, noindex e a homologação financeira real pendente.
- Revisados os scripts da Migration 034: Verify agora usa `key_column_usage`/regras referenciais, o precheck informa compatibilidade e contagens históricas, e o registro da migration exige as cinco FKs e três índices únicos efetivos.
- Honorárias de `PARTNER_NET_PAYMENT` aparecem como contabilização comercial fora da carteira; fechamento, cancelamento, estorno e chargeback não geram crédito duplicado do parceiro, preservando a comissão do representante conforme seu snapshot e conclusão operacional.
- O vínculo de pedido foi protegido com `ON DELETE RESTRICT`; a homologação estrutural real foi confirmada, enquanto a validação financeira TEST permanece pendente.
- A `main` foi publicada no commit `45562c6ecba9942f7255687602042da592087ad8`, com documentação final no commit `86c369b2bdee2a5cd01b5158f64049e7635d3574`; `rollback-before-0.13.0` aponta para `bef129bb5867b444e22642fba5f16add4f282c71`. Os três endpoints online responderam HTTP 200 e confirmaram a versão `0.13.0` em staging.

## 0.12.5

- Refinada a composição das jornadas do representante com um único cabeçalho semântico por página.
- Compactados indicadores, ações rápidas, filtros e cartões para mobile e desktop sem alterar dados ou regras financeiras.
- O formulário de saque passou a abrir somente após ação explícita, preservando bloqueios do ambiente TEST e validações do backend.

## 0.12.4

- Consolidada a camada visual compartilhada para cabeçalhos, métricas, cartões, estados, ações e status em português.
- Reestruturadas as jornadas do representante com composição premium responsiva para visão geral, parceiros, carteira e conta.
- Adicionados período real nas métricas, histórico de saques do próprio representante e ações comerciais de indicação, sem alterar regras financeiras.
- Mantidos staging, Mercado Pago TEST, OCR, documentos, modelos jurídicos e dados históricos.

## 0.12.3

- Padronizado o contrato visual dos botões autenticados, estados de foco e ícones nos painéis.
- Separadas as jornadas do representante para início, parceiros, carteira e conta, reutilizando os endpoints existentes.
- Incluídos link absoluto de indicação, compartilhamento, pesquisa de parceiros e estado de carteira sem saldo fictício.
- O painel administrativo passou a exigir salvamento explícito da comissão individual.

## 0.12.2

- Corrigida a listagem administrativa de representantes com filtros parametrizados e diagnóstico sanitizado de falhas SQL.
- Corrigidos estados de carregamento/erro, mensagens do modal, contraste dos botões e posição do fechamento.

## 0.12.1

- Painel administrativo de representantes com cadastro direto, indicadores, pesquisa, filtros, estado vazio, detalhes, vínculos, desempenho, carteira e extrato.
- Compartilhamento do cadastro por link absoluto e WhatsApp, preservando a aprovação, auditoria e regras financeiras existentes.

## 0.12.0

- Preparada a rede de representantes comerciais com cadastro pendente, aprovação administrativa, referências, vínculos por empresa e comissão configurável.
- Publicada na `main` após homologação estrutural manual da Migration 033 na Hostinger (MariaDB 12.3.4); não reexecutar a migration.
- Integrado o representante às carteiras, ledger e saques existentes, com snapshot contratual, crédito somente em `COMPLETED`, idempotência e reversão sem saldo negativo.
- Migration 033 preparada para importação manual; não executada remotamente.
- Revisada a integridade da Migration 033: carteiras de representantes sem empresa, chaves de beneficiário/ambiente, exclusividade de vínculo ativo, precheck/verify ampliados e comissão padrão configurável.
- Adicionada verificação antecipada de CPF/CNPJ no painel do representante, sem expor dados de cadastros existentes e preservando a validação transacional do cadastro público.

## 0.11.38

- Refinada a jornada compacta do cliente: abas isoladas, menu Mais por opção, pendências documentais coerentes e ações de procuração reorganizadas.

## 0.11.35

- Corrigido o erro de geração de procuração do cliente: documentos gerados agora registram corretamente o usuário responsável no campo `uploaded_by`, conforme o contrato da Migration 028.
- Adicionado diagnóstico interno sanitizado por etapa, request ID, código MariaDB e SQLSTATE, sem parâmetros, PII ou segredos na resposta ao cliente.
- CPF aceita entrada com ou sem pontuação, preserva zeros à esquerda e é formatado antes da validação e geração do PDF; a geração concorrente reaproveita o registro idempotente existente.
- A interface exibe erro amigável para falha de banco, preserva os campos preenchidos e mantém as ações de nova tentativa e ajuda.

## 0.11.34

- O reconhecimento padrão da CNH Digital passou a concentrar-se em nome completo e CPF; MRZ, RG, órgão emissor e UF não são mais processados nesse fluxo.
- A consolidação preserva candidatos válidos do OCR frontal quando uma leitura regional falha e combina nome e CPF independentemente, marcando divergências para conferência.
- O modelo inicial de procuração foi simplificado para nome, CPF, endereço, identificação veicular essencial e dados completos do procurador; CRLV e modelos específicos permanecem preservados.

## 0.11.33

- Sanitização de bordas residuais no nome, validação semântica independente de RG, órgão emissor e UF, e tentativas CPF com PSM 7/13.
- O diagnóstico mantém texto bruto e resultado interpretado, registra a estratégia e as dimensões reais das tentativas; coordenadas, calibrador e CRLV permanecem inalterados.

## 0.11.32

- Regiões pequenas da CNH Digital passam por pré-processamento local adaptativo com ampliação 3×, escala de cinza e contraste, usando o mesmo extrator da jornada.
- O Tesseract recebe PSM e whitelist por campo, com restauração dos parâmetros entre CPF, nome, identidade composta e MRZ.
- O diagnóstico exibe tentativas individualmente, dimensões, estratégia, PSM, confiança, texto bruto e validação; o CRLV permanece no caminho anterior.

## 0.11.31

- O calibrador e o gerenciador de perfis recebem as superfícies documentais incorporadas, com seleção de página, frente, verso e MRZ sem reescrever regiões existentes.
- Regiões preservam `scope` e `surfaceId`; testes regionais exibem recortes efetivamente enviados ao Tesseract e reportam superfícies não resolvidas sem sucesso falso.
- A identidade semântica das imagens incorporadas permite reutilizar perfis em documentos compatíveis; o fluxo CRLV e perfis legados de página permanecem preservados.

## 0.11.30

- Adicionada seleção administrativa de superfícies documentais para imagens incorporadas da CNH Digital.
- Regiões criadas sobre imagens originais preservam `surfaceId` e são recortadas diretamente do Blob recuperado pelo PDF.js antes do Tesseract.
- O diagnóstico exibe a imagem efetivamente enviada ao OCR e mantém QR Code e elementos institucionais fora das superfícies pessoais.
- A homologação de OCR real em CNH continua pendente; o fluxo CRLV permanece preservado.

## 0.11.29

- Adicionada inspeção local de imagens incorporadas em PDFs de CNH Digital via `getOperatorList` e `page.objs` do PDF.js.
- Imagens incorporadas são classificadas estruturalmente, com QR Code e elementos institucionais excluídos do OCR pessoal; a renderização convencional permanece como fallback.
- O diagnóstico administrativo exibe dimensões, proporção, classificação e incerteza das imagens encontradas.
- O fluxo compartilhado do cliente pode reutilizar candidatos de imagem original para OCR da CNH, sem alterar o caminho homologado do CRLV.

## 0.11.28

- Perfis sem critérios ou regiões não podem mais ser publicados como aptos ao reconhecimento automático.
- Adicionado perfil padrão por tipo documental, com seleção segura e fallback explícito entre perfis compatíveis.
- O diagnóstico administrativo informa perfis avaliados, padrão, critérios e motivo do fallback.
- Perfis existentes podem receber critérios derivados dos campos já calibrados, sem redesenhar regiões.

## 0.11.27

- Unificado o estado de regiões e critérios de compatibilidade entre o gerenciador de perfis e o calibrador controlado.
- O salvamento valida o payload retornado pelo backend e interrompe a publicação quando critérios enviados não são preservados.
- Perfis existentes podem ser complementados e publicados sem recalibrar regiões; a jornada mantém o fallback quando não há critérios compatíveis.

## 0.11.26

- Integrada a compatibilidade de perfis documentais publicados ao gerenciador e à jornada de leitura.
- Adicionadas detecção e teste assistidos de layout, sem persistir dados pessoais nos critérios.
- Adicionada região composta da CNH para RG, órgão emissor e UF.

## 0.11.25

- Corrigido o ciclo de vida das URLs temporárias da pré-visualização do calibrador documental.
- A imagem só habilita a calibração após carregamento bem-sucedido; falhas exibem orientação amigável.
- Operações assíncronas antigas não substituem a pré-visualização do arquivo atual.

## 0.11.19

- Regiões calibradas agora interpretam diretamente o campo selecionado, sem exigir rótulos dentro do recorte.
- O diagnóstico acumula o resultado de múltiplas regiões em uma tabela com textos PDF.js/OCR, origem, confiança e validação.
- Valores divergentes entre fontes permanecem sem seleção automática; validadores existentes continuam determinando os campos aproveitados.

## 0.11.18

- Corrigida a seleção de regiões sobre a imagem do documento no calibrador, com coordenadas relativas a uma superfície única e suporte a mouse/toque, zoom e cancelamento de ponteiro.
- O calibrador agora mantém múltiplas regiões independentes, permite testar uma ou todas, e exporta/importa o perfil completo sem dados documentais.
- Adicionadas mensagens explícitas para falhas de importação e estados de campos configurados ou pendentes.

## 0.11.17

- Adicionado modo de calibração visual no diagnóstico documental, com seleção por mouse/toque, movimento, redimensionamento e exclusão de regiões normalizadas.
- Cada região pode ser testada pelo mesmo extrator local, exibindo recorte, texto PDF.js, OCR, confiança e campos interpretados.
- Perfis locais podem ser exportados/importados em JSON contendo somente geometria, campos, estratégia e versão; não são persistidos no banco nem aplicados automaticamente a documentos incompatíveis.
- O diagnóstico distingue páginas reais de recortes e mantém o processamento local.
- Testes direcionados: 18 aprovados. A calibração com documentos reais permanece pendente de homologação visual.

## 0.11.16

- Impedidos falsos positivos de nome numérico, identificadores e textos institucionais em campos de proprietário e marca/modelo.
- A MRZ da CNH é interpretada como bloco TD1 de três linhas; somente a terceira linha pode fornecer o nome, com origem registrada como MRZ.
- O parser preserva candidatos PDF.js válidos, incluindo ano-modelo e chassi, quando OCR complementar diverge ou não fornece valor válido.
- Os recortes da CNH foram separados em regiões de nome, CPF, RG e MRZ sobre os limites detectados da imagem, mantendo o QR Code fora da leitura.
- O diagnóstico diferencia páginas reais de recortes e permite copiar um relatório técnico anonimizado, sem texto documental ou valores pessoais.
- Testes direcionados: 17 aprovados. A validação em navegador e com documentos reais continua pendente.

## 0.11.15

- Corrigida a associação espacial do CRLV: rótulos e valores são relacionados pela posição, ordem, distância e coluna, sem misturar colunas vizinhas.
- Rejeitados resíduos de rótulos e textos institucionais, incluindo `MARCA / MODELO / VERSÃO`, preservando a distância real dos candidatos.
- Ajustado o plano de leitura da CNH Digital para trabalhar sobre os limites detectados da imagem principal, excluindo QR Code e área branca; a MRZ preserva quebras de linha e não fabrica CPF ou RG.
- O diagnóstico administrativo continua exibindo recortes, coordenadas, candidatos e motivos de rejeição usando o extrator local compartilhado.
- Testes direcionados cobrem CRLV em múltiplas colunas, rótulo composto, texto institucional, MRZ e preservação de campos manuais. A validação em navegador e com documentos reais permanece pendente.

## 0.11.14

- A interpretação documental passou a preservar a estrutura espacial do PDF.js e os blocos/palavras do Tesseract, combinando candidatos por proximidade, região, formato e origem sem substituir silenciosamente valores de menor qualidade.
- Para CNH Digital, foram definidos recortes normalizados da frente de identificação e da MRZ; o QR Code é explicitamente excluído da interpretação automática e permanece apenas como região informativa.
- O mesmo worker Tesseract local pode processar a página e os recortes, reportando separadamente imagem, confiança, tempo, origem e região no diagnóstico administrativo.
- O diagnóstico administrativo agora exibe coordenadas, candidatos válidos/rejeitados, distância do rótulo, origem, confiança, campos ausentes e motivos de descarte, reutilizando o mesmo extrator local da jornada do cliente.
- Adicionadas fixtures PDF fictícias reais para CRLV em múltiplas colunas e identificação com rótulos compostos; nenhum documento real, texto bruto ou chamada externa foi usado.
- A validação real de OCR em navegador, documentos do proprietário e homologação visual permanecem pendentes.

## 0.11.13

- Publicado o diagnóstico administrativo `Diagnóstico de leitura documental`, com seleção de documentos já anexados ao pedido e separação local das evidências de PDF.js, Tesseract, imagem renderizada, confiança, tempo, campos aproveitados, descartes e erros.
- Corrigidos os botões da seção de geração documental para manter texto branco legível, além do alinhamento dos campos administrativos.
- A versão 0.11.12 permanece registrada abaixo como a base do hotfix; nenhum algoritmo novo de reconhecimento foi introduzido.

## 0.11.12

- Corrigida a mensagem da conferência documental para distinguir dados novos extraídos de valores já recuperados do pedido, evitando declarar sucesso quando somente a placa preexistente foi reaproveitada.
- Adicionado diagnóstico local restrito ao painel administrativo, reutilizando o mesmo extrator da jornada para separar PDF.js, Tesseract, interpretação, validações, campos ausentes e imagem processada, sem upload ou persistência dos documentos.
- Corrigida a inicialização do Tesseract.js 7 para usar URLs absolutas locais, `workerBlobURL: false` e variantes SIMD/LSTM compatíveis com a versão instalada.
- Adicionados limites de inicialização, página e processamento total, encerramento seguro do worker e tratamento de falhas/cancelamento sem promises indefinidas.
- A jornada permite cancelar a leitura ou continuar manualmente, preservando resultados parciais e oferecendo nova tentativa.
- A validação real em navegador/Hostinger continua pendente quando o ambiente não disponibiliza Chromium ou DNS funcional.

## 0.11.11

- O formulário de procuração agora permanece disponível para preenchimento manual mesmo quando PDF.js, OCR ou a leitura do segundo documento falham; dados parciais já obtidos são preservados.
- Adicionada a ação funcional `Solicitar ajuda da equipe`, reutilizando a tarefa operacional idempotente existente do pedido.
- Dados já confirmados na ficha e placa do pedido são reaproveitados, com validação de CPF, placa, RENAVAM, chassi, nome, RG e anos no cliente e no backend.
- Corrigida a extração local de CRLV/CNH para reconhecer marca/modelo, anos de fabricação/modelo, órgão emissor e UF, acionando OCR quando o texto digital não contém campos esperados.
- A conferência da procuração agora sempre apresenta os campos necessários, permite preenchimento manual e só habilita a geração quando todos os dados obrigatórios estão completos; erros de campos ausentes são destacados em português.
- O contrato backend/frontend foi ampliado para persistir os campos documentais novos sem remover a validação de titularidade, revisão humana, modelo publicado e completude.
- Validação online, OCR real em documentos do proprietário e homologação visual autenticada permanecem pendentes; nenhum documento real, SQL remoto ou chamada externa foi utilizado.

## 0.11.10

- Corrigida a regressão do gerenciador de serviços: a edição exclusiva agora apresenta guias de Identificação, Preços, Formulário, Documentos, Regras e Avançado, sem renderizar o construtor legado inteiro ou um formulário de criação duplicado.
- A guia Preços reutiliza prévia e publicação comercial transacionais, permitindo editar múltiplas cobranças localmente e confirmar uma única publicação, preservando rascunhos, versões e auditoria.
- O fluxo comercial passou a aceitar serviços persistidos além dos três códigos híbridos fixos, mantendo a validação do serviço e dos vínculos no backend. Nenhuma migration ou SQL remoto foi executado.

## 0.11.8

- Corrigida a publicação de preços quando existe rascunho vazio ou incompleto: rascunhos administrativos são preservados e uma nova versão comercial é clonada da versão publicada, com validação de seções, campos, opções, cobranças, consultas, regras, documentos e mensagens.
- Prévia e publicação agora verificam vínculos de cobrança e detectam revisão obsoleta; falhas específicas não são reduzidas a `VALIDATION_ERROR`.
- Ajustado o modal comercial para dimensões responsivas, confirmação legível, controles alinhados e prévia sem persistência. Nenhuma migration, SQL remoto ou alteração de preço real foi executada.

## 0.11.7

- Reorganiza a navegação administrativa por grupos sem remover rotas existentes.
- Permite editar e publicar múltiplos valores comerciais em uma operação transacional, preservando versões e snapshots históricos.
- A revisão final adiciona prévia sem persistência com cálculo real de comissão, identificação de serviços afetados e histórico auditável das publicações. A validação contra MariaDB e a homologação online permanecem pendentes nesta sessão.

## 0.11.6

- Adicionado ao painel `/admin/modelos-documentos` o carregamento idempotente do modelo inicial `PROCURACAO_REGULARIZACAO_VEICULAR` como DRAFT, com confirmação administrativa, auditoria, seleção real de serviços/UF, editor de variáveis e prévia PDF preenchida pelo gerador oficial. A publicação continua explícita e manual.
- Preparada na branch `feature/0-11-6-power-of-attorney-workflow` a reconciliação idempotente da procuração obrigatória para pedidos pagos de motor, suspensão e outras modificações, sem alterar snapshots contratuais ou reabrir pedidos encerrados.
- Integrada a jornada do cliente com pré-requisitos de CRLV, identificação e endereço, extração local para conferência, geração privada idempotente e assinatura/devolução pelo fluxo documental existente.
- Adicionada solicitação operacional real de ajuda para falhas de OCR/configuração e detalhe administrativo dedicado em `/admin/servicos-solicitados/:orderId`, com guias reutilizando os painéis existentes.
- A projeção administrativa de solicitações ECV passa a usar a mesma equivalência canônica do cliente, preservando os registros históricos para auditoria.
- Nenhuma migration ou SQL remoto foi executado nesta etapa; homologação autenticada, geração real e validação HTTP da Hostinger permanecem pendentes.
- Revisados os modelos simplificados: complemento, e-mail e telefone são opcionais; profissão, nacionalidade e estado civil do outorgante não bloqueiam a geração. O gerador não inclui contato na procuração e exemplos fictícios foram produzidos pelo gerador oficial em `docs/exemplos/procuracoes/`.

## 0.11.5

- Publicação integrada na `main` pelo commit `bbcfe697c22b3d9d0153687fd965d0d9903ae7bb`; rollback `rollback-before-0.11.5` aponta para `3d600602d94b344909c9befe38691cf2ac4228fe`. O push remoto foi confirmado. A verificação HTTP permanece pendente porque o DNS local não resolve `docmotor.online`.
- Preparação da identidade visual premium com tokens semânticos e guard automatizado de branding.
- Configuração administrativa protegida de dados do procurador e variáveis documentais adicionais.
- Migration 031 importada manualmente e validada pelo proprietário na Hostinger: 12/12 colunas presentes e registro único em `schema_migrations`; não reexecutar.
- Laudo de vistoria do Cadastro de Motor normalizado para `ECV_REPORT`, com compatibilidade para pedidos legados que usam `INSPECTION_REPORT`, sem apagar arquivos ou histórico.
- Área documental do cliente reorganizada em cartões responsivos, com orientação configurável, estados legíveis e envio específico de “Enviar laudo de vistoria”.

## 0.11.4

- Publicação integrada na `main` pelo commit `320f6b04615e8102c0f1e66adcb0ad8dccf826f3`, com rollback `rollback-before-0.11.4` apontando para a main anterior. O push remoto foi confirmado; a verificação HTTP da Hostinger permanece pendente porque `docmotor.online` não foi resolvido no ambiente local.
- Corrigida a compatibilidade documental de `ENGINE_NO_INVOICE`: declarações de procedência agora reconhecem `ENGINE_REGISTRATION`, `ENGINE_NO_INVOICE` e `MOTOR_V1` com confirmação autoritativa de ausência de nota fiscal, bloqueando respostas conflitantes. CRLV e CNH continuam obrigatórios mesmo em snapshots legados opcionais.
- A Migration 030 foi alinhada para incluir as duas etapas iniciais de `ENGINE_NO_INVOICE`; instalações novas e a importação manual passam a esperar 12 etapas operacionais sem alterar migrations anteriores.
- Corrigida a inicialização documental de pedidos pagos: requisitos do snapshot são materializados de forma idempotente, `ENGINE_NO_INVOICE` passa a receber CRLV/CNH e o laudo ECV é solicitado quando aplicável, sem duplicar solicitações ou reabrir pedidos encerrados.
- Acompanhamento, documentos e endereço passaram a compartilhar um container responsivo; a sessão expirada oferece entrada, cadastro e recuperação com retorno interno seguro.
- O estado de pagamento em processamento ganhou apresentação própria com valor, meio, orientação e verificação, e a confirmação destaca a próxima etapa documental sem repetir o resumo financeiro.
- Padronizada a apresentação dos resultados de pagamento com mensagens acessíveis em português para aprovação, recusa, pendência, falha técnica, cancelamento, estorno e contestação, sem expor códigos técnicos ao cliente.
- Corrigido o CTA de prosseguimento dos resultados comerciais para o azul institucional e adicionada celebração de sucesso sob demanda, com deduplicação por orçamento/pagamento e respeito a `prefers-reduced-motion`.
- Adicionados testes parametrizados para os oito cenários de cartões de teste do Mercado Pago; nenhum pagamento real ou SQL remoto foi realizado. A Migration 030 foi importada manualmente e validada pelo proprietário na Hostinger.
- Criada a central operacional com tarefas derivadas de documentos pendentes, pagamentos confirmados e pedidos em andamento, com filtros, prioridades e atualização administrativa.
- Adicionadas notificações internas idempotentes a partir dos eventos existentes, com leitura por usuário e isolamento por perfil.
- Incluídas tarefas derivadas para assinaturas, vistorias, autorizações/CSV, revisão técnica e conclusão, além de métricas de documentos, processos parados, tempo médio e gargalos.
- A sincronização passou a usar condições e documentos exigidos persistidos no workflow, encerrar automaticamente tarefas obsoletas e reabrir somente tarefas anteriormente resolvidas pela automação quando a pendência retornar.
- A central administrativa passou a paginar pedidos pagos, separar pagamentos aguardando atendimento, processos em andamento, pedidos aguardando o cliente e concluídos; notificações reutilizam destinatários em cache por requisição.
- A Migration 030 foi importada manualmente e validada estruturalmente na Hostinger: três tabelas, 19 colunas, oito índices, cinco FKs, 12 etapas iniciais, 12 pares nominais presentes e zero duplicidades de workflows/tarefas.

## 0.11.3

- Ativadas as áreas do cliente para Minhas regularizações, Pagamentos e Suporte, usando os pedidos e pagamentos já persistidos e respeitando o usuário autenticado.
- Adicionada extração documental local no painel administrativo: PDF.js tenta texto direto antes do Tesseract.js em português, sem envio de documentos a APIs externas.
- Resultados extraídos são registrados apenas como sugestões para conferência humana na ficha operacional; não sobrescrevem dados confirmados nem comprovam autenticidade.
- Downloads antigos passam a identificar o tipo pelos bytes do arquivo quando o MIME persistido estiver incompleto, preservando o conteúdo original.
- OCR documental passou a processar PDFs página a página: texto digital é priorizado e páginas insuficientes podem usar Tesseract.js local em português, inclusive em PDFs mistos, com cancelamento e liberação do worker.
- A conferência humana exibe campos individualmente com página, método e confiança; somente campos confirmados são incorporados à ficha operacional.
- Adicionado o painel administrativo de modelos documentais com variáveis allowlistadas, versionamento, rascunho, publicação, pré-visualização segura e preparação da Migration 029 para importação manual.
- Regularizações e pagamentos do cliente ganharam pesquisa, filtros e paginação real de dez itens, preservando isolamento e bloqueando novas cobranças para estados não reembolsáveis.
- Implementada a geração efetiva de PDFs textuais A4 e o preenchimento seguro de PDFs-base com campos existentes, usando modelos publicados e dados operacionais confirmados.
- Documentos gerados são armazenados privadamente, identificados por SHA-256, versionados pelo modelo, registrados em histórico/auditoria e podem abrir uma solicitação documental para assinatura sem assinatura automática.
- Registrada a homologação manual da Migration 029 na Hostinger: 16/11/10 colunas, 11 índices, seis FKs e nenhuma duplicidade de versões; o verify foi corrigido com aliases qualificados e hashes duplicados tratados como indicador informativo.

## 0.11.2

- Corrigida a experiência operacional com ações de orçamento lado a lado no desktop e responsivas no mobile.
- Padronizado o contraste das ações de pesquisa, documentos e acompanhamento no azul institucional.
- Downloads privados agora preservam o conteúdo original e recebem extensão coerente com PDF, JPEG ou PNG; arquivos suportados também podem ser visualizados em nova aba sob o mesmo controle de acesso.
- Integrada a gestão documental aos detalhes administrativos e restaurado o painel único de endereço e documentos no acompanhamento de cliente/parceiro.

## 0.11.1

- Corrigidos os destinos de pedidos na listagem de orçamentos para cliente, parceiro e administrador, usando o identificador do pedido vinculado.
- Removido o menu de três pontos das ações de orçamentos de cliente e parceiro; as ações principais permanecem visíveis e responsivas.
- Consolidado o acompanhamento do pedido com a área documental, evitando a renderização duplicada do painel operacional.
- Mantidos staging, noindex, Mercado Pago TEST, isolamento de acesso e Migration 028 já instalada.

## 0.11.0

- Preparada a central operacional e documental dos pedidos, reutilizando o armazenamento privado, eventos, autorização e revisão existentes.
- Migration 028 instalada e validada manualmente na Hostinger (MariaDB 11.8.9), com tabelas, colunas, índices e chaves estrangeiras confirmados.
- Corrigidos o número comercial nas notificações administrativas, a autorização de upload por parceiro operacional e a consistência transacional do registro de arquivos, eventos e solicitações.
- Incluídos os documentos básicos CRLV e CNH como exigências operacionais idempotentes em novos processos de regularização, sem alterar o snapshot comercial.
- Preservados staging, noindex, Mercado Pago TEST e os nove arquivos SQL locais não relacionados.

## 0.10.21

- Corrigida a matriz de escopos do catálogo de Outras Modificações por categoria veicular, preservando a autoridade do banco e a filtragem compartilhada entre frontend e backend.
- Preparada a Migration 027 para inserir apenas vínculos ausentes, sem remover desativações ou configurações personalizadas; não foi executada remotamente.
- Mantidas fora do catálogo comercial de Outras Modificações as modalidades de blindagem, potência e cilindrada, além dos fluxos próprios de motor e suspensão.

## 0.10.20

- Centralizado o aviso de que vistorias não estão incluídas nos orçamentos e devem ser contratadas e pagas separadamente quando necessárias, preservando totais e snapshots.
- Ajustados os fluxos estruturados de lotação e dispositivos de carga, com análise manual conservadora para transformações, finalidades especiais e informações incompletas.
- Corrigidas descrições comerciais de dispositivos e preservado o contexto seguro ao encaminhar alteração de combustível para cadastro de motor.
- Homologações online de PCD, GNV e alteração de combustível foram registradas como evidência do proprietário; sem migration, SQL remoto ou alteração financeira.
- Padronizadas as listagens administrativas prioritárias com 10 registros por página, seletor até 100, totais, intervalo e navegação completa; corrigido o feedback/foco de “Ver detalhes” em pedidos.

## 0.10.19

- Corrigida a geração de orçamentos públicos para sessões autenticadas com token CSRF ausente ou expirado, com renovação segura e tentativa única.
- Mensagens de sessão expirada, CSRF inválido, origem não autorizada e operação proibida foram diferenciadas no frontend.
- Criado o componente compartilhado de orientações operacionais para GNV, adaptação PCD, lotação e dispositivo de carga.
- Mantidas as proteções de autorização, rate limit, atribuição de afiliados e isolamento de orçamentos.

## 0.10.18 — simplificação comercial e operacional das modificações

- Removidas do catálogo de novas contratações as modalidades de blindagem, potência e cilindrada, preservando registros históricos e bloqueando chamadas diretas fora do escopo.
- GNV, PCD, lotação, dispositivo de carga e demais formulários deixam de exigir documentos da execução antes da autorização; esses documentos permanecem etapas operacionais.
- Alteração de combustível ganhou verificação condicional do cadastro do motor e encaminhamento explícito ao formulário de motor, sem cobrança adicional no pedido de cadastro.
- Descrições de combustível são apresentadas em português, incluindo “Gasolina para Etanol”. Nenhuma migration ou SQL remoto foi criado/executado.

## 0.10.17 — catálogo completo de modificações

- Removida a ação obrigatória de “Revisar e homologar” do catálogo administrativo; o painel permanece responsável por disponibilidade, preços, documentos, orientações, escopos e requisitos administrativos.
- O motor passa a separar caminhos automáticos fundamentados de modalidades que exigem análise individual, sem bloquear as primeiras por `legal_status` ou `requires_manual_review` legados.
- Nenhuma migration adicional foi necessária: os registros existentes permanecem preservados e a Migration 027 removida não foi recriada nem executada.

## 0.10.16 — Grupo B em preparação

- Branch `feature/0-10-16-gnv-fuel-armor` criada a partir da main `35a93f3`, sem merge nesta etapa.
- Preparadas as cinco modalidades de GNV, alteração de combustível e blindagem com campos estruturados, caminhos preliminares automáticos e análise manual para respostas desconhecidas ou incompatíveis.
- Formulários deixam observações complementares opcionais; retirada de GNV e retirada de blindagem não reutilizam exigências específicas de instalação.
- O catálogo administrativo continua sendo a fonte de ajustes de disponibilidade, escopo, documentos e orientações; não há etapa obrigatória de homologação individual.
- A Migration 027 foi removida por não ter sido aplicada; nenhuma alteração automática de dados, SQL remoto ou preço é executada.

## 0.10.15 — preparação para homologação

- Criada a branch `fix/0-10-15-budget-scroll-email-branding` a partir da main `535aaf2af721b1a49e4ba2460fb530de64ab7bb7`; nenhuma integração na main foi realizada.
- Resultado compartilhado passa a conduzir o usuário ao orçamento com rolagem acessível; formulários evitam submissões duplicadas e apresentam processamento.
- `WHEELS_TIRES` recebe descrição comercial derivada dos dados técnicos, sem exigir descrição manual.
- Recuperação de senha passa a enviar HTML responsivo com alternativa de texto, marca Doc Motor e link seguro; não há token em logs ou resposta.
- Homologações confirmadas pelo proprietário: e-mail real de recuperação; rodas/pneus com conformidade declarada gerando o orçamento `DM-2026-000014` de R$ 975,80; e homologação anterior de mudança de cor. Outros cenários permanecem pendentes.

## 0.10.14 — publicada para homologação

- Integrada em fast-forward na `main` pelo commit `3e36c6a557ab3fda1afa7d1c9a4f1895b58d1c57`. Rollback: `rollback-before-0.10.14`, apontando para `976fc05a05b540ad5a948c7cb29542ca36871ab2`.
- Corrigido o contrato entre conformidade no nível da entrada e em `details`, permitindo `Sim` sem medidas ou descrição e mantendo `Não`/incompatibilidades em análise manual.
- O fluxo de Suspensão agora utiliza os mesmos motivos técnicos específicos do fluxo de Outras Modificações, incluindo diferença de diâmetro, projeção além dos para-lamas e contato com componentes.
- A homologação online da mudança de cor do orçamento `DM-2026-000010` (branco para amarelo, R$ 975,80, orçamento válido) permanece registrada e fora do escopo desta alteração.
- Validação final: 75 arquivos e 474 testes aprovados em worker único, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`. Não houve migration ou SQL remoto.
- Após os ajustes de recuperação de senha: 76 arquivos e 478 testes aprovados; a verificação HTTP da Hostinger falhou por DNS indisponível no ambiente do Codex e permanece pendente de confirmação manual.

## 0.10.13 — simplificação condicional de rodas e pneus

- Implementação integrada em fast-forward na `main` no commit `d251211c4aa37a2cbae3e26a38c4d0f6720e41af`; `rollback-before-0.10.13` aponta para `be49598b6f85b15dfac18ef1266d9e5dacc8a338`. A versão online ainda não foi confirmada.
- `WHEELS_TIRES` usa divulgação progressiva nos fluxos de Suspensão e Outras Modificações: Sim não abre checklist, Não encaminha para análise manual e Não sei solicita somente os dados necessários.
- Medidas aceitam formatos `185/70/14`, `185/70 R14`, `185/70R14` e equivalentes; o backend normaliza e recalcula diâmetro/diferença, preservando campos legados.
- Validação: 75 arquivos e 470 testes aprovados em worker único, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`. Sem migration, SQL remoto ou chamada à Simples API.
- Correção final: `UNKNOWN` com medidas compatíveis, para-lamas dentro dos limites e ausência de contato pode seguir para orçamento; `NO`, dados incompletos e incompatibilidades continuam em análise manual. Validação atualizada: 75 arquivos e 471 testes.

## 0.10.12 — regras operacionais do Grupo A

- Publicação autorizada na `main` pelo commit `d93b4198b4fce27fda408833eac5ef3f7b18378e`; rollback `rollback-before-0.10.12` aponta para `e64d6717b42c8d2f1bbfd5f580d12691dff6116f`. A confirmação HTTP da Hostinger permanece pendente por falha de resolução DNS de `docmotor.online` no ambiente de verificação.
- Corrigida a transição entre pintura (`COLOR_CHANGE`) e envelopamento (`WRAPPING`) no componente compartilhado, preservando descrição, conformidade e detalhes e restringindo as opções ao catálogo ativo compatível com categoria/UF.
- O avaliador agora conserva motivos específicos de análise manual, incluindo a abrangência e as cores da alteração, em vez de depender somente de uma mensagem genérica.
- Validação final: 75 arquivos e 468 testes aprovados em worker único, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Removidas das formas comerciais as perguntas genéricas sobre autorização prévia e sobre a modificação já ter sido realizada; respostas antigas continuam aceitas para recuperação de orçamentos.
- Mudança de cor/envelopamento agora usa uma opção visual unificada, tipo pintura ou envelopamento e cores livres, sem bloquear assistência porque o serviço já foi executado ou porque a autorização ainda será providenciada.
- A regra de cor mantém a exigência técnica de abrangência, cores diferentes e identificação do tipo; desconhecimento e incompatibilidade continuam em análise individual.
- Rodas, documentos, inspeções e aprovação oficial permanecem separados no fluxo operacional, sem nova migration, SQL remoto ou alteração de preços/comissões.

## 0.10.11 — motor de regras, SMTP e armazenamento privado

- Corrigido o fallback efetivo de `SMTP_PASSWORD` da Hostinger: o painel identifica `environment` ou `database`, mascara a senha e preserva a credencial quando o campo fica vazio.
- Adicionados diagnóstico SMTP com `verify()`, timeouts, classificação por comando SMTP e diagnóstico administrativo do armazenamento privado.
- Upload e download de documentos usam o diretório privado persistente, com autorização pelo pedido, isolamento por cliente/empresa, proteção contra traversal/symlink e permissões restritas.
- A Migration 026 foi aplicada e verificada pelo proprietário; não deve ser reexecutada.
- A versão 0.10.11 foi publicada na `main`/Hostinger para homologação; o teste real de SMTP foi aprovado pelo proprietário.
- Validação local desta consolidação: 461 testes anteriores preservados e 19 testes direcionados adicionais aprovados, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`.

## 0.10.11 — motor de regras para Outras Modificações

- Grupo A preparado para homologação normativa e operacional em São Paulo (`COLOR_CHANGE`, `WRAPPING` e `WHEELS_TIRES`), com campos estruturados, cálculo de rodas/pneus e critérios conservadores de análise manual.
- A Migration 026 foi aplicada e validada pelo proprietário no MariaDB da Hostinger; não reexecutar nem executar rollback.
- Criado `docs/HOMOLOGACAO-GRUPO-A-0.10.11.md` com referências oficiais, matriz anterior/proposta e roteiro de validação. A homologação integrada em MariaDB/Hostinger permanece pendente.
- Criado o registro declarativo das 24 modalidades de `OTHER_MODIFICATIONS`, com fontes oficiais, critérios condicionais e encaminhamento conservador para análise manual.
- A avaliação específica cobre documentação, categoria, limites técnicos, respostas desconhecidas e exigências de homologação sem aprovar automaticamente itens ainda não confirmados no catálogo.
- A definição do formulário expõe metadados de regra ao frontend sem hardcode de preços ou catálogo comercial; o painel administrativo passa a receber indicadores e a classificação de cada modalidade.
- Incluída a matriz oficial em `docs/REGRAS-MODIFICACOES-0.10.11.md`. Não houve migration, SQL remoto, alteração de preços/comissões ou chamada à Simples API.
- Carroceria passou a usar seletores estruturados e uma matriz de transições restrita; códigos arbitrários e `OTHER` permanecem em análise manual. O diagnóstico administrativo diferencia regras existentes de modalidades realmente liberadas pela configuração persistida.
- A validação anterior aprovou 454 testes em worker único. A homologação administrativa/visual e a confirmação do estado persistido na Hostinger continuam pendentes.

## 0.10.10 — homologação de Outras Modificações

- Orçamentos públicos de `OTHER_MODIFICATIONS` agora usam o avaliador híbrido persistido, com catálogo, cobranças e análise manual coerentes com os fluxos autenticados.
- Linguagem do formulário ajustada para o consumidor: “Regularize as modificações do seu veículo”, “Solicitar orçamento”, “Solicitar serviço” e “Solicitar análise”.
- Criado `docs/HOMOLOGACAO-OUTRAS-MODIFICACOES.md` com a matriz operacional dos 27 itens e roteiro de homologação.
- Não houve migration, SQL remoto, alteração de preços/comissões ou chamada externa paga. Homologação online ainda pendente.
- Correção final: `OTHER_MODIFICATIONS` carrega todas as cobranças declarativas persistidas (`billing_mode`, condições, quantidades, valores personalizados, natureza e visibilidade), preservando o cálculo completo quando configurado e `ANALYSIS_REQUIRED` com total nulo quando incompleto.
- Ações comerciais do formulário de modificações usam o azul institucional `#1942E8`; vermelho permanece reservado a erro e ações destrutivas. Validação local concluída com 448 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check`.

## 0.10.9 — refinamento da central de consultas

- Ajustes finais: azul institucional `#1942E8` nos controles da central, preço do CRLV atualizado imediatamente por UF (incluindo “Sob consulta”) e fechamento global por Escape.
- Branch dedicada `fix/0-10-9-consultations-branding`: identidade azul nos cards, filtros e modais; preços e ações alinhados; textos comerciais simplificados; WhatsApp sem códigos internos ou solicitações redundantes.
- Modal com preço, fechamento por X/Escape/clique fora e tratamento preservado para dados protegidos. Sem alterações de banco, migrations, preços persistidos ou regras financeiras.
- Homologação visual desktop/mobile ainda pendente.

## 0.10.8 — central pública de consultas e navegação

- Revisão final: endpoint público de CRLV agora usa allowlist explícita e não retorna campos internos mesmo quando acessado com sessão de parceiro.
- Menu lateral do cliente passou a usar a navegação compartilhada do design system; painel administrativo recebeu estilos próprios, edição dinâmica FIXED/QUOTE, confirmação de preço e todos os tipos de entrada suportados.
- Validação final: 71 arquivos e 437 testes aprovados, lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Correção monetária: prévia e salvamento agora compartilham conversão locale-aware, cobrindo valores com vírgula, ponto decimal e separador de milhar; 443 testes aprovados em worker único.
- Branch dedicada `fix/0-10-8-consultations-navigation-ui`, ainda sem merge na `main`.
- Central pública `/consultas` criada com catálogo publicado e atendimento manual; dados de parceiro e custos internos não são expostos.
- Consultas autenticadas permanecem separadas em `/cliente/consultas` e `/parceiro/consultas`; administração em `/admin/consultas` com filtros, abas e edição persistente.
- Privacidade revisada permanece como controle interno independente da disponibilidade manual.
- Migration 025 não foi alterada ou reexecutada; não houve SQL remoto nem chamadas externas.

## 0.10.7 — central de consultas e emissão de CRLV (em desenvolvimento)

- Publicação concluída na `main` em `746ff38ea5497e992ae8445b2d9a001b0a14c3c1`; rollback `rollback-before-0.10.7` aponta para a main anterior `9bff02f13507fbf0c604912fdf02330ffd144c4f`.
- Deploy Hostinger confirmado por HTTP em 02/12/2026: `/api/health`, `/api/runtime-config` e `/manifest.json` retornaram `0.10.7`; ambiente `staging`, indexação desabilitada e headers de segurança presentes. As páginas públicas principais retornaram HTTP 200.

- Adicionado o catálogo v2 versionado com 89 serviços, faixas comerciais e tabela de CRLV por UF.
- Preparados os artefatos da Migration 025 com precheck somente leitura, atualização incremental e verify.
- Criada a base protegida de catálogo para cliente, parceiro e administrador, com edição individual e preservação de preços personalizados.
- Criada a central autenticada de consultas com formulário dinâmico e atendimento manual pelo WhatsApp; dados protegidos não são incluídos na URL.
- Mantidos sem implementação: fornecedores, variantes, fallback automático, API externa, pedidos financeiros, comissões, carteira e pagamentos.
- Migration 025 executada e validada manualmente pelo proprietário no MariaDB 11.8.9 da Hostinger em 02/12/2026: 89 serviços, 89 ativos, 27 UFs de CRLV, 56 protegidos disponíveis para solicitação manual, sem duplicidades e sem movimentação financeira.
- Ajustada a entrada existente `VEICULAR_SIMPLES_INPUT_MOTOR` para Consulta por Motor, com preço de R$ 79,90 e campo MOTOR obrigatório.
- A carga inicial da Migration 025 deixa os 89 serviços ativos (`PUBLISHED`), preservando alterações posteriores do administrador.
- Validação local concluída: 70 arquivos de teste e 433 testes aprovados em worker único (`--maxWorkers=1`), além de lint, typecheck, build, sintaxe Node.js, validação estática da Migration 025 e `git diff --check`.
- A Migration 025 não deve ser reexecutada. A autorização do parceiro usa conta ativa e `partner_companies.status = 'ACTIVE'`; não consulta `company_members.status` nem usa o status inexistente `APPROVED`.
- A administração agora permite editar campos, obrigatoriedade, preço/modo, desconto do parceiro, ordem, destaque, status e preços de CRLV por UF. Alterações comuns em itens publicados não exigem confirmação repetida de preço/privacidade; publicação e alteração efetiva de preço continuam protegidas pelo backend.
- O catálogo público usa placeholders individuais para a consulta do CRLV, mantém as categorias após filtros e apresenta estado vazio separado de falha de carregamento. O parceiro possui um único controle global para revelar valores comerciais, ocultos por padrão e reinicializados ao montar a página.

## 0.10.6 — performance e otimização

- Publicação autorizada na `main` no commit `74270ba5fe61b61975bf400f2a82965069e71107`; rollback `rollback-before-0.10.6` aponta para `32d9273a52a319cf7a96c12aac1ca7b6d4cec16b`.
- Branch criada a partir da `main` em `32d9273a52a319cf7a96c12aac1ca7b6d4cec16b6`; não integrada à `main`.
- Implementada divisão de código por rota com `React.lazy`/`Suspense`, preservando URLs, permissões, APIs e componentes existentes.
- Adicionado boundary único por rota para falhas de chunks, com recuperação manual e sem recarregamento automático ou limpeza de sessão.
- O build de referência tinha aproximadamente 1.453,60 kB de JavaScript e 627,95 kB gzip. O build final com code splitting ficou em 155,52 kB e 49,64 kB gzip; o maior chunk restante é o gerador de PDF, carregado sob demanda.
- Imagens comerciais receberam dimensões explícitas, `decoding="async"` e carregamento prioritário/lazy conforme a posição; arquivos originais foram preservados.
- Bundle grande, leitura real de QR Code, homologação autenticada/online e pendências financeiras da 0.10.4 permanecem documentados.

## 0.10.5 — crescimento comercial e aquisição de parceiros

- Versão sincronizada em `package.json`, `package-lock.json` e manifest PWA.
- Criadas páginas segmentadas de captação em `/parceiros`, `/parceiros/desmanches`, `/parceiros/oficinas`, `/parceiros/comercios` e `/parceiros/empreendedores`.
- Criada a central autenticada `/parceiro/divulgacao`, reutilizando o link persistido do parceiro e gerando QR Code local, textos copiáveis, WhatsApp e compartilhamento nativo.
- Adicionado o atalho `Divulgar` à dashboard e à navegação compartilhada do parceiro.
- Mantida aberta a pendência de homologação financeira/comercial da 0.10.4; não houve alteração de carteira, comissões, pagamentos ou banco.
- Validação local aprovada nesta revisão: 66 arquivos de teste, 404 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Revisão visual local parcial registrada; autenticação real, QR Code decodificado e homologação online permanecem pendentes. Bundle medido em cerca de 1,45 MB (628 kB gzip), sem refatoração estrutural para esta versão.
- Correções finais: texto de desmanches revisado, CTAs de parceiro ativo direcionados ao painel, links de indicação inativos ocultados e falhas de catálogo distinguidas de catálogo sem serviços.
- A central de divulgação agora só confirma cópia quando a API ou o fallback móvel efetivamente conseguem copiar; cancelamentos/falhas do compartilhamento nativo preservam WhatsApp e cópia manual.
- Metadados Open Graph/Twitter e canonical das landing pages são renderizados no fallback HTML do servidor para compartilhadores sem JavaScript. O QR Code tem teste real de geração de matriz e PNG; leitura por câmera e homologação autenticada continuam pendentes.
- A otimização futura do bundle JavaScript permanece registrada como débito técnico; a homologação financeira da 0.10.4 continua pendente no commit `bbdd75b6105f645d9924b22c0bb21fa55c8487b6`.
- Publicação na `main` concluída em `fff641f6c86d92ea22394d2b7f5951b762454998`; a Hostinger ainda respondia `0.10.4` na verificação HTTP, aguardando o deploy automático efetivo.

## 0.10.4 — auditoria de indicações e segregação financeira

- Publicada na `main` no commit `3e1f76fc52fd284dda589f431d9642620987650f`; a confirmação online da Hostinger permanece pendente por limitação de DNS desta sessão.
- Correções finais publicadas na branch dedicada no commit `e721fb1eaabc7558d8007e3667d08ad8ed9acb60`; rollback `rollback-before-0.10.4` preserva a main 0.10.3.
- Registrada a homologação remota da Migration 023 pelo proprietário, sem reimportação.
- Registrada a homologação remota da Migration 024 pelo proprietário: saldos por ambiente presentes, sem duplicidades e sem saldos TEST migrados.
- Corrigidos cookie de visitante de longa duração, reconciliação por conta, proteção transacional e códigos escaláveis de indicação.
- A associação entre visitante e conta agora preserva a atribuição protegida de 15 dias mesmo entre dispositivos; a carteira usa o pagamento aprovado e estornos preservam o ambiente do crédito original.
- Novos links de afiliado usam códigos numéricos curtos e sequenciais, preservando códigos existentes.
- Métricas de vendas diretas e vendas originadas por link passaram a ser separadas.
- Créditos TEST permanecem visíveis para homologação, mas saques TEST são bloqueados.

## 0.10.4 — experiência de parceiros e indicações — branch dedicada

- Implementada a base de serviços contratados do parceiro, com isolamento por empresa, situação financeira/operacional e comissão prevista versus creditada.
- Snapshots de orçamento passam a registrar a comissão calculada em centavos, beneficiário, origem comercial e totais elegíveis, excluindo taxas públicas.
- Adicionada a base declarativa de códigos de indicação, atribuição protegida por 15 dias e associação ao cliente após cadastro/login; a integração ainda aguarda homologação.
- Criados os artefatos manuais da Migration 023 para persistência de indicações. A migration não foi executada remotamente.
- A Migration 023 agora inclui `referral_events`, permitindo contabilizar acessos válidos/retidos e auditar alterações de atribuição sem expor PII; precheck, verify e `database/install.sql` foram regenerados.
- O painel de indicações passou a consultar métricas reais de acessos, atribuições, orçamentos, contratações, pagamentos, conclusões e carteira, com período opcional.
- O gerenciamento de colaboradores foi separado do início do dashboard e recebeu rota própria; a navegação do parceiro agora expõe “Meus serviços” e “Colaboradores” com destinos reais.
- Corrigido o gerador Hostinger para manter nomes simples em `information_schema.table_schema`, evitando qualificadores com crases dentro de strings SQL.
- Branch: `feature/0-10-4-partner-affiliate-experience`. Não houve merge na `main`; homologação visual e execução real em MariaDB permanecem pendentes.

## 0.10.3 — dashboards premium mobile — publicada para homologação

- Criada a fundação compartilhada de experiência mobile para os painéis de cliente, parceiro e administrador: header, drawer acessível, navegação inferior, atalhos, métricas, carteira e estados vazios/erro.
- Dashboards mobile utilizam dados dos endpoints já existentes, sem rotas fictícias, alterações de backend, banco, pagamentos, preços, comissões ou integrações.
- Versão sincronizada no pacote, lockfile e manifest PWA. Não há Service Worker próprio; a atualização dos assets depende dos nomes hash do build.
- Branch `feature/0-10-3-premium-app-dashboards` integrada à `main` no commit `3032e561ea94735c95e39bb24bdcabff0f1ab1c8`; rollback `rollback-before-0.10.3` aponta para `8b60b07b5c5627222059218dba390ba63b575aa2`. A homologação visual nos viewports 320, 360, 390 e 430 permanece pendente de conferência humana.
- Listagens mobile de orçamentos e pedidos agora expõem o botão compartilhado “Filtros”, que abre os critérios existentes sem alterar os parâmetros das APIs; resultados continuam em cards compactos e tabelas desktop permanecem preservadas.
- Auditoria final: menu desktop e drawer mobile passaram a compartilhar a mesma configuração de navegação; atalhos inferiores têm destinos explícitos por perfil; cliente diferencia orçamento não contratado de pedido contratado; saldo do parceiro usa skeleton/indisponibilidade sem zero fictício; filtros usam estado React declarativo com foco inicial e retorno de foco no drawer.
- Foram adicionados testes de destinos reais, itens administrativos preservados e estados dos filtros. Validação local: lint, typecheck, 61 arquivos/386 testes, build, sintaxe Node.js e `git diff --check` aprovados. Homologação visual autenticada nos viewports móveis permanece pendente do proprietário.
- Correção final de CSS: o drawer mobile deixou de ser ocultado por uma regra posterior conflitante; foram removidos seletores duplicados ou sem correspondência nos componentes atuais. O gerenciamento de colaboradores agora possui seção acessível no painel mobile pelo link `#colaboradores`, preservando a permissão do responsável.
- Publicação da `main` registrada no commit `36392c0fff8e4f7a142ebeeba6d3165060ca9f70`. Verificação online real: endpoints respondendo HTTP 200 em staging/noindex, mas ainda com versão 0.10.2; aguardar a atualização automática da Hostinger antes da homologação.

## 0.10.2 — correção mobile da hero e do menu — publicada

- Hero mobile agora ocupa toda a largura da viewport, sem margens laterais, bordas arredondadas, altura fixa, `max-height` ou `aspect-ratio`; a altura segue automaticamente a arte original.
- O botão contextual “Acompanhar pedido” dentro do menu hambúrguer recebeu seletor específico, largura integral, azul em degradê, texto branco, bordas arredondadas, sombra 3D e estado pressionado.
- Versão sincronizada no pacote, lockfile e manifest PWA. Não há Service Worker próprio no projeto; o cache de assets é renovado pelos nomes hash do build.
- Merge publicado na `main` no commit `4ef11574292331ca2833b58d80b634d64d734bd7`; rollback `rollback-before-0.10.2` aponta para `f6f9c32144bd107f93100d8fbe2e16f71ffbf98c`.
- A homologação visual nos viewports 320, 360, 390 e 430 será realizada pelo proprietário no celular. Os endpoints online não puderam ser verificados nesta sessão por falha de resolução DNS.

## 0.10.1-B1 — refinamento final da hero e acompanhamento mobile

- Hero mobile agora usa a imagem em largura total e altura automática, como a faixa do rodapé, sem altura fixa ou recorte por proporção.
- O link contextual “Acompanhar pedido” mantém seu contrato de navegação e recebeu acabamento azul com bordas arredondadas, profundidade e estado pressionado.
- Escopo exclusivamente visual; sem alterações em backend, banco, pagamentos, regras ou integrações.
- Validações: lint, typecheck, 381 testes, build, sintaxe Node.js e `git diff --check` aprovados. Validação visual em viewport mobile real permanece pendente.

## 0.10.1-B1 — ajustes complementares mobile

- Mantida a branch `fix/0-10-1-mobile-app-experience` para os ajustes de homologação da home mobile.
- Hero mobile usa enquadramento integral com `object-fit: contain`, mantendo a leitura comercial da imagem sem corte excessivo.
- Título da hero passou a ter duas linhas responsivas estáveis: `Seu veículo regularizado.` e `Tudo começa online.`.
- Grade mobile passou a exibir quatro cards em duas colunas, incluindo `Consultas` como card visual sem link ou backend.
- Etapas de “Como funciona” mantêm número e ícone na mesma linha; “Acompanhar pedido” recebeu acabamento premium azul sem alterar o contrato de navegação.
- Validações: lint, typecheck, 380 testes, build, sintaxe Node.js e `git diff --check` aprovados. Validação visual em viewport mobile real aguarda navegador/implantação desta branch.

## 0.10.1-B1 — experiência mobile da home

- Branch `fix/0-10-1-mobile-app-experience` criada a partir da `main` em `885798829ac3ad3cad1390569f64946cc8f88b20`.
- Corrigida a especificidade do menu mobile para exibir somente `Iniciar regularização`, `Acompanhar pedidos` e, quando autorizado, a placa e a ação contextual do cliente ativo.
- O contexto privado do menu agora é limpo em sessão inválida, erro de consulta, ausência de orçamento e fechamento do menu.
- Corrigido o vínculo visual das imagens: cadastro de motor usa `service-suspensao.png`, suspensão usa `service-motor.png` e modificações usa `service-modificados.png`.
- Criado layout mobile compacto para hero, serviços em duas colunas, processo 2×2, diferenciais, FAQ, parceiros e rodapé, preservando o layout desktop e `prefers-reduced-motion`.
- Branch integrada à `main` no commit `77a57757cab4224ec72dabeddadd6c19fef36d18`; a homologação visual real permanece pendente.

## 0.10.1-B1 — ajustes da home premium

- Branch dedicada `fix/0-10-1-premium-home-adjustments`, integrada à `main` no commit `6dfe57bd8fa97430e10635e3763a3b3261b262a4` para deploy automático da Hostinger.
- Corrigido o vínculo visual dos cards: motor usa a imagem de motor, suspensão usa a imagem de rodas/suspensão e modificações mantém sua imagem.
- Hero passou a usar `public/assets/hero doc motor.png`; removidos o bloco “Clareza em cada etapa”, a seção “CONFIANÇA E TRANSPARÊNCIA” e os dois diferenciais solicitados.
- FAQ atualizada com o texto aprovado sobre cadastro de motor online.
- Menu mobile ganhou “Acompanhar pedidos” e, para clientes ativos, contexto mínimo da última solicitação: somente placa e ação de continuidade/acompanhamento. O pedido vinculado é retornado pela listagem autorizada existente, sem novo endpoint.
- Validações locais: lint, typecheck, 380 testes em worker único, build, sintaxe Node.js e `git diff --check`.

## 0.10.1-B1 — home institucional Luxury Premium

- Criada a nova home orientada ao proprietário do veículo, com hero, serviços, jornada, diferenciais, FAQ e seção secundária de parceiros.
- Reutilizados componentes e tokens premium existentes, sem alterar formulários, backend, regras, preços, pagamentos, permissões ou banco.
- A disponibilidade dos três serviços continua vindo de `/api/services/catalog`; a modalidade “cadastro de motor sem nota fiscal” não é listada separadamente e sua rota antiga redireciona para `/cadastro-de-motor`.
- Atualizados SEO inicial, canonical para `docmotor.online`, sitemap e inventário de imagens.
- Validações finais: lint, typecheck, 379 testes, build, sintaxe Node.js e `git diff --check` aprovados.
- Branch integrada à `main` no commit `f050e2a`; rollback publicado em `rollback-before-0.10.1-premium-home` apontando para `793e6b5fc6b13c9b958072688ccfb61369c8946e`.
- Deploy e homologação visual permanecem pendentes de verificação na Hostinger.

## Hotfix 0.10.1 — pedidos administrativos premium publicado

- Branch `hotfix/0-10-1-admin-orders` integrada na `main` no commit `285a95d3f8513a76a0309d59a0982371545929b7`.
- Rollback `rollback-before-0.10.1-admin-orders-fix` publicado apontando para `950a7e7cc858126f1c0a8ca3945653628b5e8008`.
- Deploy online não pôde ser confirmado nesta sessão porque `docmotor.online` não resolveu DNS; homologação visual permanece pendente.

## Hotfix 0.10.1 — pedidos administrativos premium

- Corrigida a consulta da página premium de pedidos para usar `/api/orders/admin/list`, contrato existente no backend, evitando que `admin` fosse interpretado como ID.
- Restaurados os filtros de serviço e situação financeira na listagem premium de orçamentos.
- Adicionados estados explícitos de carregamento, sucesso vazio, sucesso com registros e erro com tentativa novamente; falhas não exibem indicadores zerados como se fossem dados válidos.
- Criados testes dos contratos efetivamente utilizados pelas URLs administrativas. Nenhuma migration, SQL remoto, alteração financeira ou chamada à Simples API foi realizada.

## 0.10.1 — fundação premium

- Branch `feature/0-10-1-premium-foundation`: componentes administrativos reutilizáveis, direção visual azul premium e alinhamento dos números comerciais aos orçamentos de origem.
- Criados primitives em `src/components/ui/DesignSystem.tsx` para botões, campos, status, paginação, carregamento, estados vazios, etapas e avisos, sempre com textos em português.
- Validação local: lint, typecheck, 376 testes, build, sintaxe Node.js e `git diff --check` aprovados.
- Branch integrada à `main` no merge `399b5c09c487e42f633ace2a50215fd8e468a523`.
- Rollback publicado: `rollback-before-0.10.1-premium-foundation` → `64c53ff7e166bca97b95a49f9f3f1a5f2b8e0968`.
- Deploy automático não pôde ser confirmado porque `docmotor.online` não resolveu DNS nesta sessão; homologação visual permanece pendente.

## Hotfix 0.10.1 — homologação da jornada

- Branch `fix/0-10-1-homologacao-jornada`, commit `8f263067caee7687b4747d377da7038b60c78b1d`.
- A confirmação de vínculo foi incorporada à confirmação contratual; a rota antiga permanece compatível por redirecionamento.
- A branch foi integrada na `main` no commit `00ea39ded843043a55a057da649410ee8c852f65`; não houve migration, SQL remoto, cobrança real ou consulta real à Simples API.

## 0.10.1 — etapa A publicada para homologação

- Evolução da jornada orçamento → identificação → pagamento → acompanhamento na branch `feature/jornada-comercial`.
- Checkout com métodos habilitados, confirmação pós-pagamento e recuperação idempotente de eventos.
- Modernização incremental das telas administrativas e de acompanhamento, preservando staging, noindex e Mercado Pago em TEST.
- Etapa 0.10.1-A integrada à `main` no commit `5b2253ed5c29e3e25b8498f082df08a1eb0fb532`.
- Rollback publicado em `rollback-before-0.10.1`, apontando para `ad618799bd301737f13fff5c8af132f9ef857cfc`.
- Deploy automático da Hostinger pendente de confirmação por falha de resolução DNS no ambiente do Codex; homologação manual permanece necessária.

## Jornada comercial — branch `feature/jornada-comercial`

- Contratação autenticada passa diretamente da aceitação dos termos para o checkout na mesma jornada, sem página intermediária adicional.
- Checkout apresenta seleção de Pix/cartão, resumo preservado do orçamento, confirmação financeira e próximos passos.
- Status comercial diferencia pagamento confirmado de andamento operacional; eventos `PAYMENT_CONFIRMED` ausentes são recuperados de forma idempotente durante reconciliação autenticada.
- Publicado na `main`, sem alteração de formulários, preços, comissões, documentos ou banco.

## 0.10.0.3 — ajustes finais de pagamentos

- Card Payment Brick alinhado ao contrato oficial com ID textual do container, tratamento visual de erro e desmontagem segura.
- Situação financeira `PAID` foi diferenciada das tentativas de pagamento e traduzida nas telas de pedido, orçamento e acompanhamento.
- A reconciliação aceita `total_paid_amount` e `transactions.payments[].paid_amount` sem aprovar divergências de valor, moeda ou referência.
- Integrado à `main` no commit `2de08f2`; rollback `rollback-before-0.10.0.3` aponta para `aa954c231f8fe370cfaeaf6f6c2fc92da8d2e3f8`.
- Publicação destinada à homologação; não houve migration, SQL remoto, cobrança real ou chamada real à Simples API.

## 0.10.0.3 — reconciliação financeira e checkout de homologação

- Branch dedicada `hotfix/0-10-0-3-finalizacao-pagamentos`; não integrada à `main` nesta etapa.
- Reconciliação autenticada via `GET /v1/orders/{id}` usando a referência persistida, com validação de referência, BRL, valor total/pago e `processed/accredited`.
- Tentativas Pix ativas são reaproveitadas e verificadas antes de permitir nova cobrança; confirmação financeira é transacional e idempotente, sem alterar o status operacional.
- Checkout de cartão substitui o campo manual por Card Payment Brick; somente dados tokenizados necessários são enviados ao backend.
- Tela de acompanhamento usa exclusivamente os documentos solicitados persistidos no pedido.
- Adicionados testes para timestamps HMAC em segundos, payload tokenizado de cartão e regressões de valor pago.
- Nenhuma migration, SQL remoto, cobrança real ou consulta real à Simples API foi executada.

## 0.10.0.2 — correção Pix Orders em branch dedicada

- Integrado à `main` no commit `8eae310a0a6cbd5c1a8cc7fecb06511170d8e985`; rollback `rollback-before-0.10.0.2` aponta para `c20968013c4cc3f273eb752cf2edd6d700bdc2ed`.
- A validação online foi tentada após o push, mas o domínio não resolveu DNS no ambiente do Codex.

- Removido `notification_url` do payload da Orders API; notificações continuam configuradas no painel do Mercado Pago.
- O Pix TEST usa o contrato oficial (`test_payer@example.com`, `APRO`, `pix` e `bank_transfer`) sem enviar dados pessoais desnecessários.
- Erros HTTP 400 agora preservam código, mensagem, propriedade rejeitada, request ID e detalhes sanitizados para diagnóstico administrativo.
- QR Code visual é gerado localmente quando o provedor retorna apenas `qr_code`; nenhum código Pix é inventado.
- Resultados incertos de rede permanecem pendentes para reconciliação, sem criar nova cobrança automaticamente.
- Webhooks registram diagnóstico operacional sanitizado e continuam respondendo 200 para notificações válidas sem pedido local.
- Branch: `hotfix/0-10-0-2-pix-orders`; ainda não integrada à `main`.

## 0.10.0.1 — complemento do hotfix Mercado Pago

- Publicado na `main` no commit `75fcfbd8cde14a0acd94d4ceb0b66b441594bba6`; rollback `rollback-before-0.10.0.1` aponta para `16098d004a9b4526feb2b946aa89c0b7ba1a12f4`.
- A validação online ficou pendente porque `docmotor.online` não resolveu DNS no ambiente do Codex em 30/11/2026.

- Corrigido o payload Pix da Orders API com `payment_method.id=pix`, `type=bank_transfer`, e-mail obrigatório e dado `APRO` somente no teste.
- Persistidos QR Code, Pix copia e cola, URL de instruções, expiração e diagnóstico sanitizado do provedor.
- Permitida nova tentativa idempotente no mesmo pedido após falha anterior.
- Integrações administrativas reorganizadas em abas dentro de um único shell.
- Revisão da contratação e pagamento receberam layout de checkout responsivo; token de cartão permanece restrito à homologação técnica.

## 0.10.0.1 — Hotfix Mercado Pago

- Corrigida a validação HMAC do webhook para timestamps em milissegundos e o parâmetro oficial `data.id`.
- Webhooks válidos agora recebem HTTP 200; notificações sem pedido local não alteram finanças.
- Atualizado o tratamento de estados da API Orders, incluindo `processed` e `accredited`.
- Painel administrativo passou a exibir status e máscaras fixas das credenciais sem retornar segredos completos.

## 0.10.0 — consolidação operacional

- Revisão final da branch: contratação idempotente consulta primeiro o pedido já criado, o aceite usa a versão publicada dos documentos legais e preserva snapshots exatos.
- Padronizado o contrato da carteira para `wallet.available_cents`/`reserved_cents`; pagamentos passaram a rejeitar cobrança duplicada após confirmação, proteger chaves de idempotência entre pedidos e expor QR Pix sem armazenar resposta bruta do provedor.
- Webhooks com evento previamente inserido e ainda pendente podem ser reprocessados; eventos finalizados continuam idempotentes.
- O proprietário confirmou a importação e verificação das Migrations 017, 018, 019 e 020 na Hostinger; não solicitar nova importação.
- A documentação passa a registrar pedidos, documentos privados, lembretes, carteira e saques como estruturas instaladas, sem declarar homologação visual ou persistência online como concluídas.
- Pagamentos de produção ficam bloqueados pelo backend fora de `APP_ENV=production` com aprovação explícita. Pedidos de teste concluídos pelo administrador geram créditos de comissão normalmente para homologação da carteira; isso não representa transferência bancária real.
- Estornos e contestações atualizam o estado financeiro e revertem a comissão de forma idempotente quando há saldo disponível; quando o valor já foi sacado, geram ajuste pendente para análise administrativa.

## 0.10.0 — base de proteção contratual

- Adicionadas as páginas públicas de Termos de Uso e Política de Privacidade, com versão identificada e links no rodapé e na revisão da contratação.
- Preparada a Migration 018 para preservar texto e versão dos documentos legais aceitos em cada pedido.
- O backend usa o mesmo texto canônico para o aceite e não confia em conteúdo enviado pelo frontend.
- Adicionado o painel administrativo de documentos legais, com rascunhos, publicação explícita, arquivamento e auditoria.
- Preparada a Migration 019 para documentos privados, validação binária de PDF/JPG/PNG, revisão administrativa, prazo de 30 dias e transições de estado operacional.
- Preparada a Migration 020 com carteira, ledger imutável/idempotente, reserva de saldo e fluxo de saque manual.
- Migration 018 não foi executada remotamente; gestão de versões pelo painel, documentação operacional e carteira permanecem pendentes.

## 0.9.2 — Fase 7

- Adicionado painel administrativo de SMTP com credencial criptografada, teste de envio autorizado e uso na recuperação de senha.

## [0.9.2] — contratação e pagamentos em preparação

- Adicionada a Migration 017 para pedidos, pagamentos, eventos e configurações Mercado Pago; a importação é manual e ainda não foi executada remotamente.
- Criado fluxo autenticado de revisão e criação idempotente de pedido a partir de orçamento persistido, preservando snapshots, valor e atribuição de parceiro.
- Preparado adaptador de assinatura de webhook e pagamento em ambiente de teste, sem chamadas reais ao Mercado Pago ou à Simples API.
- A continuidade do orçamento após login usa a sessão real e destinos internos protegidos.
- Ficam pendentes a configuração administrativa completa do Mercado Pago, SMTP, homologação visual e qualquer integração na `main`.
- Recuperação de conta aceita e-mail ou CPF/CNPJ com mensagem neutra e suporte pelo WhatsApp configurado.
- Área do cliente recebeu navegação própria, abertura direta de orçamento por ID e revisão autenticada antes da contratação.
- Painel administrativo recebeu configuração de ambiente, métodos e credenciais criptografadas do Mercado Pago.

## [0.9.1] — hotfix da consulta pública de placas

- Corrigido o contrato do limite global para usar `appDailyLimit`, evitando `NaN` na rota pública.
- Consulta pública agora verifica cache antes de consumir cotas e compartilha o bucket global persistido com os fluxos autenticados.
- Limites inválidos são tratados como indisponibilidade, sem chamadas externas.
- Mensagens de limite individual e indisponibilidade global foram diferenciadas em português simples.
- Removido o cabeçalho duplicado dos formulários públicos; os títulos comerciais permanecem no cabeçalho da página.
- Nenhuma migration, SQL remoto ou chamada real à Simples API foi executada.
- Publicada na `main` pelo merge `d8e175f`; rollback `rollback-before-0-9-1` aponta para `7350034`.
- Durante a homologação anterior, a placa `EVL5171` retornou `VEHICLE_LOOKUP_LIMIT_REACHED`; nenhum novo lookup foi executado nesta publicação.
- A validação online pós-deploy ficou pendente por falha de resolução DNS de `docmotor.online` neste ambiente.

## [0.9.0] — experiência comercial e linguagem de contratação

- Publicada na `main` pelo commit `cc3fada`; rollback `rollback-before-0-9-0` aponta para a versão anterior. Deploy Hostinger confirmado por HTTP em staging com noindex e headers de segurança preservados.

- Centralizada a comunicação comercial dos três serviços e do resultado de orçamento.
- Removidos textos técnicos e artificiais da experiência pública, preservando regras, cálculos, segurança e persistência.
- CTA principal reposicionado após o valor total e detalhes técnicos mantidos somente no simulador interno.
- Consulta pública de placa mantém fallback manual contextual enquanto a integração permanecer desabilitada; nenhum crédito da Simples API foi consumido.
- A rota pública de consulta de placa foi preparada com validação de serviço/categoria, reaproveitamento de cache, limite por IP/aplicação e auditoria sem PII; a flag continua desligada por padrão.
- Branch dedicada: `feature/0-9-0-ux-comercial`; homologação visual e publicação na `main` permanecem pendentes.

## [0.8.5] — Fase 6.2 — orçamentos persistentes

- Preparada a persistência de orçamentos públicos, de parceiros e administrativos com snapshots de entrada, análise, preços, documentos e regras.
- Adicionada a Migration 016 com numeração concorrente, token de recuperação armazenado somente como hash e validade configurável em `application_settings`.
- Orçamentos públicos podem ser recuperados por link opaco, compartilhados e vinculados a uma conta de cliente após autenticação, sem criar pedidos ou pagamentos.
- O PDF existente foi reutilizado com número comercial, validade, link e QR Code de recuperação; comissões permanecem fora da visualização pública.
- Migration 016 importada e verificada manualmente pelo proprietário na Hostinger; ajustes finais de autorização, paginação, filtros, recuperação e PDF preparados para publicação.
- A consulta veicular continua restrita ao fluxo de motor, reutilizando cache/limites existentes; testes não fazem chamadas reais à Simples API.
- Corrigida a qualificação duplicada nos SQLs da Migration 016, padronizado o contrato do token no objeto `budget` e adicionada coexistência segura de links por orçamento.
- O claim de orçamento agora exige confirmação explícita, conta ativa, validade e atualização concorrente protegida; listagens autenticadas receberam pesquisa, filtros e paginação.
- Branch dedicada: `feature/0-8-5-orcamentos-persistentes`; integração na `main` aguarda autorização explícita.

## [0.8.4] — Hotfix — publicação comercial compatível com MariaDB

- Corrigida a publicação de versões com SQL explícito por transição, removendo comparações condicionais que provocavam `ER_CANT_AGGREGATE_2COLLATIONS` no MariaDB.
- A publicação agora valida a existência da versão dentro da transação, separa arquivamento, atualização, auditoria e commit, e permanece idempotente em reexecuções.
- Ajustado o contrato do pool `mysql2` para passar `uri` e opções no mesmo objeto, com charset `UTF8MB4_UNICODE_CI` compatível com o schema existente.
- Adicionados manutenção automática, idempotente e protegida por lock apenas para o estado comercial legado conhecido e para a preparação inicial de `OTHER_MODIFICATIONS`; decisões administrativas existentes, preços e vínculos personalizados são preservados.
- Erros SQL são diferenciados de indisponibilidade de conexão e recebem logs estruturados sem credenciais ou PII.
- Nenhuma migration, SQL remoto, chamada à Simples API ou alteração de preços/comissões foi executada nesta entrega.
- A manutenção automática passou a usar uma conexão exclusiva para `GET_LOCK`/`RELEASE_LOCK`, com transação e recuperação por reexecução na mesma sessão.
- Versões iniciais conhecidas e aprovadas de `ENGINE_REGISTRATION`, `LOWERED_SUSPENSION` e `OTHER_MODIFICATIONS` são publicadas automaticamente apenas quando continuam ativas, disponíveis, DRAFT, versão 1 e com resumo inicial reconhecido.
- Despesas externas deixaram de gerar pendências comerciais de status, visibilidade, vigência ou valor.
- Testes efetivos da rotina cobrem lock, concorrência, rollback, reexecução, publicação dos três serviços e preservação de configurações não iniciais.
- Versão 0.8.4 integrada na `main` pelo commit `626847eeccf36bf2a2f43c479c4e3f78b83c78ca`; deploy online confirmado em staging.

## [0.8.3] — Hotfix — publicação de serviços sem erro HTTP 503

- Corrigida a rota administrativa de publicação para encaminhar rejeições assíncronas ao middleware JSON do Express, evitando página HTML/branca no phpMyAdmin/painel.
- Publicação, arquivamento da versão anterior e auditoria agora ocorrem na mesma transação; falha de auditoria ou atualização provoca rollback do conjunto.
- Adicionados logs estruturados com request ID, etapa, versão, código MySQL e SQLSTATE, sem credenciais ou dados pessoais.
- O painel identifica respostas HTML/503 como indisponibilidade temporária e recarrega o diagnóstico antes de nova tentativa.
- Nenhuma migration, SQL remoto, regularização automática, alteração de preços/comissões ou chamada à Simples API foi executada.

## [0.8.2] — Hotfix — compatibilidade das cobranças legadas

- Integrada na `main` pelo commit `9aa53b7`; rollback `rollback-before-0-8-2` permanece apontando para `841a4a4`.
- Adicionada prévia e regularização administrativa idempotente das nove cobranças comerciais legadas, com confirmação explícita, transação e auditoria.
- Valores persistidos e vínculos por serviço são preservados; `TRANSFER_FEE` passa a ser exibida como `Taxa de modificação`, e `TRANSFER_FEE`/`MERCOSUR_PLATE_AUTHORIZATION` são normalizadas para `DOC_MOTOR`.
- ITL/CSV permanece `THIRD_PARTY`, sem preço, sem total, sem comissão e sem bloqueio comercial.
- Diagnósticos de publicação agora identificam status, vigência, visibilidade, classificação, vínculo e valor ausentes separadamente.
- Seeds de instalação nova foram alinhados à configuração comercial normalizada; migrations históricas e banco remoto não foram alterados.
- Versão `0.8.3` integrada na `main` pelo commit `b64d9ea681e7a26b91d337f75c9117d30344d804`; deploy Hostinger e homologação online aguardam confirmação, pois o domínio não resolveu neste ambiente.

## [0.8.1] — Publicação definitiva — consistência operacional

- Publicada na `main` pelo commit `76f0954`; rollback `rollback-before-0-8-1` permanece apontando para `af46919`.
- Deploy Hostinger confirmado em 29/11/2026 por HTTP: `/api/health`, `/api/runtime-config` e `/manifest.json` retornam `0.8.1`; `/api/services/catalog` retorna HTTP 200.
- Endpoints públicos de Motor, Suspensão e Outras Modificações passaram a reutilizar `isCommercialBillingReady` antes de gerar orçamento.
- Vínculos de cobrança associados a versões `PUBLISHED` agora são somente leitura; alterações exigem rascunho.
- `validateHybridPublication` passou a aplicar os mesmos critérios de status, vigência, visibilidade e valor efetivo do catálogo público.
- Validações finais: 42 arquivos e 300 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.

## [0.8.1] — Hotfix final — consistência comercial efetiva

- O avaliador compartilhado passou a excluir cobranças `THIRD_PARTY`, `CLIENT_DIRECT` e `include_in_total=0` do total, pendências, comissão e bloqueio de orçamento; quando aplicável, exibe somente o aviso sobre valores de vistorias e inspeções não inclusos.
- Catálogo público e publicação comercial passaram a considerar status, visibilidade, validade e valor efetivo da cobrança, preservando serviços publicados enquanto existe rascunho mais novo.
- Painel comercial separado entre versão publicada e rascunho, com edição protegida por rascunho, publicação explícita, preservação de descrição curta existente e conversão correta de `300`, `300,00` e `1.300,00`.
- Adicionados testes efetivos para cobrança externa, cobrança própria sem preço, validade/visibilidade, versões publicadas/rascunhos e valores monetários brasileiros.
- Suíte final local: 42 arquivos e 300 testes aprovados; lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.
- Nenhuma migration, SQL remoto, alteração de preços/comissões, limpeza de cache ou chamada real à Simples API foi executada. A integração permanece desabilitada e o deploy online/homologação visual aguardam autorização e conferência do proprietário.

## [0.8.1] — Hotfix — administração comercial e orçamentos públicos

- Corrigida a validação de publicação para distinguir cobranças próprias do Doc Motor de despesas de terceiros/clientes, como ITL/CSV; essas despesas não exigem preço, não entram no total, não geram comissão e não bloqueiam o orçamento.
- A publicação cliente-only deixou de exigir disponibilidade para parceiros; o diagnóstico de itens pendentes do catálogo não bloqueia indevidamente Motor e Suspensão.
- Catálogo público atualizado para “O que você precisa regularizar?” com orçamento online sem cadastro e CTAs de orçamento sem encaminhamento prematuro para WhatsApp.
- Formulário público não exibe mais suporte humano como CTA principal antes da análise; o atendimento especializado permanece contextual ao resultado.
- Nenhuma migration, SQL remoto, alteração de preços/comissões, limpeza de cache ou chamada real à Simples API foi executada.
- Validações locais: 41 arquivos e 295 testes aprovados, lint, typecheck, build, sintaxe Node.js e `git diff --check`.
- Painel `Serviços e preços` passou a permitir disponibilidade separada, edição da identificação, revisão de valores efetivos, preparação segura de `OTHER_MODIFICATIONS`, publicação explícita e acesso aos orçamentos; commit complementar `aa11d73`.
- Catálogo administrativo reorganizado com listagem inicial, pesquisa, filtro por status, ordenação e editor secundário para preservar a operação sem expor o código como informação principal; commit `5b319fb`.
- Catálogo público e disponibilidade administrativa passaram a validar a configuração comercial efetiva antes de liberar orçamento; commit `74278df`.

## [0.8.0] — Fase 6.1 — frente comercial pública

- Home pública substituída pela experiência cliente-primeiro, com orçamento, atendimento, serviços, processo, diferenciais, FAQ e acesso às áreas existentes.
- Páginas individuais receberam conteúdo, imagem, benefícios e FAQ específicos; rodas e pneus usam `OTHER_MODIFICATIONS` com modalidade de catálogo, sem serviço independente.
- Disponibilidade pública passou a distinguir carregamento, falha temporária e serviço publicado.
- Formulários públicos usam “Gerar orçamento”, e resultados públicos/PDF/WhatsApp usam linguagem de orçamento sem criar pedido fictício.
- Adicionadas rotas comerciais amigáveis para serviços, cadastro de motor, suspensão, rodas/pneus, modificações e parceria.
- Catálogo público baseado nos serviços ativos, publicados e disponíveis ao cliente; itens indisponíveis encaminham ao atendimento especializado.
- Orçamento público reformulado sem login obrigatório para iniciar a análise, sem persistência fictícia e com apresentação comercial orientativa.
- Mantidos os formulários, avaliadores, PDF, WhatsApp, permissões, preços, comissões, cache e integrações existentes.
- Nenhuma migration, consulta SQL remota, chamada real à Simples API ou pagamento foi executado.
- Complementação da Fase 6.1: removido o entrypoint comercial legado, incluído conteúdo específico para cadastro de motor sem nota fiscal e mantida a distinção entre disponibilidade temporária e indisponibilidade comercial.
- Suíte final: 290 testes aprovados; homologação visual e online permanecem pendentes do proprietário.
- Ajuste final da apresentação: formulários operacionais e públicos propagam contexto `budget`; somente o construtor interno mantém `simulation`.
- PDFs comerciais sem persistência não exibem ID fictício nem a identificação de simulação; observações e mensagens específicas do serviço continuam preservadas.

## [0.7.6] — Fase 5.3 — design system e experiência do usuário

- Consolidada a linguagem visual dos painéis e formulários com tokens CSS reutilizáveis para azul institucional, estados semânticos, tipografia, bordas, sombras e espaçamento.
- Refinados shell administrativo, navegação ativa, campos, botões, cartões, resultados, foco de teclado e responsividade.
- Reestilizados `MotorForm`, `SuspensionForm`, `ModificationsForm` e `ServiceResultView` sem alterar regras, permissões, preços, comissões ou integrações.
- Substituído o marcador improvisado do cartão veicular por um ícone vetorial embutido, sem imagens genéricas ou chamadas externas.
- Publicação online confirmada em 29/11/2026 na Hostinger, mantendo staging e bloqueio de indexação.

## [0.7.5] — Hotfix — contrato do cache e apresentação veicular

- Unificado o contrato HTTP de consulta externa e cache em `status`, `data.identity`, `data.technical` e `data.provenance`, preservando cache legado sem devolver linhas brutas ao frontend.
- Removidas da interface operacional as mensagens sobre origem/reaproveitamento do cache; diagnóstico administrativo e auditoria continuam preservando a procedência interna.
- Reformulado o cartão de identificação com estado neutro de sucesso, informações responsivas e tradução comercial de combustíveis, sem placeholders para dados ausentes.
- Adicionadas regressões de endpoint e interação para cache antigo, cache completo, consulta externa e preenchimento do formulário.
- Publicação online confirmada em 29/11/2026 na Hostinger com staging e bloqueio de indexação preservados.

## [0.7.4] — Fase 5.2 — identificação visual veicular

- Adicionados dados complementares normalizados de identificação visual, sem armazenar a resposta FIPE bruta ou dados pessoais.
- Cartões responsivos de veículo identificado no veículo principal e doador, preservando a placa digitada e distinguindo cache de fornecedor.
- Implementada hierarquia de cilindrada cadastral, FIPE `exact` e estimativa nominal pela versão, com confirmação explícita antes da análise.
- Corrigido o tratamento de potência FIPE numérica simples e adicionadas fixtures de identificação, transmissão e cilindrada.
- Painel administrativo agora diagnostica a disponibilidade pública dos serviços e seus motivos, sem alterar configurações comerciais.

## [0.7.3] — Fase 5.1 — contrato da Simples API e orçamentos públicos em homologação

- Adicionado `docs/simples-api-openapi.json` como contrato oficial versionado da integração.
- Normalização veicular alinhada ao contrato: cilindrada cadastral com fallback FIPE `exact` como referência, potência direta ou FIPE compatível, opções de potência ambígua e procedência explícita; FIPE bruto continua fora do cache.
- Erros do provedor preservam os códigos oficiais sem encerrar a sessão Doc Motor; saldo administrativo é validado e exibido somente em campos estruturados.
- Criados endpoints públicos para catálogo, editor publicado e simulação sem autenticação, com disponibilidade ao cliente, bloqueio de DRAFT, limites persistidos e nenhuma persistência de orçamento nesta fase.
- A integração externa permanece desabilitada e nenhum crédito real foi consumido.

## [0.7.2] — Hotfix — validação de placas

- Corrigida a validação do endpoint `POST /api/admin/motor/lookup`, que usava um normalizador sem a propriedade `valid`.
- Preservada a normalização de placas antigas, Mercosul, letras minúsculas, hífens e equivalência comercial/cache.
- Adicionados testes integrados do router para placas válidas, inválidas, motocicletas, cache, fornecedor simulado e resolução de credencial.
- Nenhuma migration, operação SQL remota, chamada real à Simples API, alteração de preço, comissão ou regra técnica foi realizada.
- Publicação: merge `c56014e` na `main`; implementação `362a956`; rollback `rollback-before-0-7-2` apontando para `5031aa3`.

## [0.7.1] — Hotfix — gerenciamento seguro de chaves API

- Adicionado armazenamento administrativo reutilizável de credenciais com AES-256-GCM, IV/tag aleatórios e chave mestra em `API_CREDENTIALS_ENCRYPTION_KEY`.
- O resolvedor backend prioriza a credencial criptografada do banco e usa `SIMPLES_API_KEY` somente quando não há credencial cadastrada; erro de descriptografia não faz fallback silencioso.
- O painel `/admin/chaves-api` permite cadastrar, substituir, remover e consultar saldo sem retornar a chave ao frontend.
- Migration 015 importada e verificada manualmente na Hostinger; nenhuma migration foi reexecutada e nenhum SQL remoto foi executado pelo agente.
- Publicação: merge `5f0943e` na `main`; implementação `2f6ae5a`; rollback `rollback-before-0-7-1` apontando para `2963635`.
- A integração permanece desabilitada enquanto aguarda homologação administrativa do proprietário.

## [0.7.0] — Fase 4.1 — Simples API e cache veicular — publicada para homologação

- Preparado adaptador backend para consulta por placa no `MOTOR_V1`, com normalização, procedência, timeout, erros e alternativa manual.
- Criado cache MySQL e controle persistido de TTL, concorrência, limites e auditoria pela Migration 014.
- Adicionado painel administrativo de integração e preenchimento assistido do veículo principal/doador.
- Integração desabilitada por padrão; nenhum crédito consumido, SQL remoto executado ou consulta real realizada.
- Publicação: merge `c129b75` na `main`; implementação final `9c8262c`; rollback `rollback-before-0-7-0` apontando para `6fbfc5c`.
- Verificação online pendente: `docmotor.online` não resolveu DNS no ambiente do Codex.

## [0.6.0] — Fase 3.21 — configuração administrativa híbrida

- Criada a área administrativa `Serviços e preços` com diagnóstico dos três serviços híbridos, versões, cobranças, comissão e pendências do catálogo.
- Adicionada prévia e confirmação explícita para preparar `OTHER_MODIFICATIONS`; a operação é protegida por administrador/CSRF, transacional, idempotente e não sobrescreve preços ou configurações existentes.
- Publicação de serviços híbridos valida no backend serviço ativo, disponibilidade para parceiros e cobranças obrigatórias sem exigir o editor no-code legado.
- O construtor legado permanece acessível por compatibilidade, mas não é mais a entrada principal do painel.
- Nenhuma migration, SQL remoto, chamada à Simples API ou alteração de preços/comissões foi realizada.

## [0.5.11] — Fase 3.20 C.5 — integração comercial

- Separados os contextos backend `SUSPENSION_V1` e `MODIFICATIONS_V1`; rodas e pneus são aceitos no serviço independente sem duplicar a seção própria da suspensão.
- O serviço independente exige serviço ativo/publicado para parceiros e consulta somente a versão publicada mais recente, sem fallback silencioso para a suspensão.
- O catálogo da suspensão expõe apenas as modalidades inicialmente autorizadas para o contexto, mantendo demais registros persistidos no serviço independente.
- Adicionada descrição obrigatória para tipos de suspensão/alteração marcados como “Outra”; preços, comissões, migrations e chamadas à Simples API não foram alterados.

## [0.5.10] — Fase 3.20 C.4 — demais modificações

- Adicionados formulários compartilhados para PCD, comandos de autoescola, lotação, carroceria, chassi, eixos, motorcasa, dispositivo de carga e outras espécies.
- Centralizada a decisão de análise manual com a categoria validada do veículo e limpeza de itens comerciais quando o resultado é manual.
- Mantidos preços, comissões, catálogo persistido, `MOTOR_V1` e `SUSPENSION_V1` sem migration ou SQL remoto.

## [0.5.9] — Fase 3.20 C.3 — potência, cilindrada e espécies

- Adicionados componentes compartilhados para alteração de potência/cilindrada, veículo de coleção e veículo de competição.
- Backend valida valores positivos, calcula a variação real, encaminha aumentos acima de 10% de automóveis para análise manual e não confia em percentuais do cliente.
- Veículos de competição exigem ciência explícita das restrições de circulação; coleção e categorias pesadas permanecem sujeitas à análise individual.
- Nenhuma migration, SQL remoto, alteração de preços/comissões ou chamada à Simples API.

## [0.5.8] — Fase 3.20 C.2 — GNV, combustível e blindagem

- Adicionados componentes compartilhados para GNV, alteração de combustível e blindagem dentro do `ModificationList`.
- Validadas notas fiscais, registro no Inmetro, declaração substitutiva, alteração estrutural, combinações contraditórias e instalação de GNV em categorias não permitidas para orçamento automático.
- Descrições de mudança de cor são reconstruídas no backend; respostas específicas de rodas não podem ser sobrepostas por conformidade genérica.
- Itens `A_CONFIRMAR` continuam em análise manual; preços, comissões, migrations e configurações comerciais persistidas não foram alterados.
- Nenhuma chamada à Simples API ou SQL remoto foi executada.

## [0.5.7] — Fase 3.20 C.1 — checklists específicos

- Padronizada a nomenclatura pública para `Taxa de modificação`, preservando `TRANSFER_FEE`, preços e comissões.
- Criados checklists React para mudança de cor/envelopamento e rodas/pneus, reutilizados nos cartões dos serviços de suspensão e Outras Modificações.
- Adicionadas validações backend para campos específicos, contato semântico, cobertura de cor, duplicidade de cobrança e respostas desconhecidas.
- Documentos iniciais não exibem CSV, ECV ou autorização prévia; o orçamento informa somente que os valores de vistorias e inspeções não estão inclusos.
- Nenhuma migration, alteração de preço/comissão, SQL remoto ou chamada à Simples API foi realizada.

## [0.5.6] — Fase 3.20 publicada para homologação

- Corrigido o filtro do catálogo de modificações da suspensão para não eliminar opções persistidas antes da seleção de categoria e UF.
- Criado `ModificationList` compartilhado e preparado o fluxo independente `MODIFICATIONS_V1` para administrador e parceiro.
- Catálogo, preços e permissões continuam sob autoridade do backend; itens sem confirmação jurídica seguem para análise manual.
- Criada a matriz preliminar `docs/MATRIZ-EXIGENCIAS-MODIFICACOES-SP.md` com fontes oficiais e itens `A_CONFIRMAR`.
- Nenhuma migration, operação SQL remota, alteração de preço/comissão ou chamada à Simples API foi realizada.

# [0.5.5] — Publicação do acabamento de modificações adicionais

- Publicação da branch `fix/0-5-4-modificacoes-moto-textos` na `main`, preservando a lógica comercial da versão 0.5.4.
- Descrição e conformidade individual obrigatórias para modificações adicionais; respostas `Não` e `Não sei informar` encaminham para análise manual sem alterar preços ou comissões.
- Aviso de motocicletas atualizado com a redação aprovada e exemplos de compatibilidade de cilindrada.
- Nenhuma migration, operação SQL remota ou chamada à Simples API foi realizada.

## [0.5.4] — Hotfix — apresentação comercial e aviso de compatibilidade

- Descrições administrativas de `billing_items` deixaram de ser expostas como texto comercial na tela e no PDF; descrições complementares digitadas em modificações adicionais continuam preservadas.
- A cobrança `MODIFICATION_REQUEST` recebe nome comercial contextual para potência, cilindrada e combustível, sem alterar código, valor, regras ou comissões.
- A composição de serviços e valores passou a usar lista comercial com valores alinhados e sem quebra monetária.
- O aviso de compatibilidade de motocicletas ganhou destaque visual, exemplos explícitos e checkbox não selecionado automaticamente.
- No acabamento da branch `fix/0-5-4-modificacoes-moto-textos`, os cards de modificações adicionais passaram a exigir descrição e confirmação de conformidade; respostas `Não` ou `Não sei informar` encaminham para análise manual. Os textos de motocicleta foram ajustados para a redação aprovada.
- Nenhuma migration, operação SQL remota, alteração de banco ou chamada à Simples API foi realizada.

## [0.5.3] — Hotfix — normalização e revisão do formulário de motor

- Removida a duplicidade do texto de ajuda no modal de inviabilidade/análise manual, preservando motivos, WhatsApp e revisão das informações.
- A entrada do motor agora é normalizada no backend antes dos cálculos técnicos; campos derivados enviados pelo frontend não são aceitos como autoridade.
- Preços, regras técnicas e comissões continuam sendo obtidos pelas configurações existentes; nenhuma migration, SQL remoto ou chamada à Simples API foi realizada.
- Versão sincronizada no package, lockfile e manifest PWA. Homologação visual online permanece pendente do proprietário.

## [0.5.2] — Hotfix — regressões nos formulários híbridos

- Corrigida a interpretação de condições `NOT_EQUALS` no formulário `MOTOR_V1`; automóveis, caminhões e ônibus voltam a exibir os campos técnicos esperados.
- Restauradas as opções `Sim` e `Não` para nota fiscal do motor e os dados técnicos no modo de consulta por placa, mantendo o modo manual e a análise manual quando a origem é desconhecida.
- Restauradas as opções de suspensão em português, incluindo Rosca, Kit Lift e Não sei informar; o valor `COILOVER` deixou de ser apresentado como opção.
- Melhorado o layout do grupo de modificações adicionais e o tratamento visual de erros do formulário de motor.
- Nenhuma migration, operação SQL remota ou chamada à Simples API foi realizada. Homologação visual/online permanece pendente.

## [0.5.1] — Fase 3.19 — arquitetura híbrida da suspensão

- Publicada na `main` pelo merge `432bcf2`; commit final da implementação `21b2081`.
- Criado o fluxo `SUSPENSION_V1`, com formulário React próprio, regras técnicas versionadas em código e uso do catálogo/preços persistidos.
- Operação administrativa, parceiro e simulador do construtor passam a compartilhar o mesmo fluxo de suspensão; cadastro de motor e simulador legado permanecem preservados.
- Auditoria complementar corrigiu checklist duplicado, combinações de conformidade, catálogo vazio, limite de modificações, `fixtureContext` operacional e seleção de versão publicada para parceiros.
- Nenhuma migration, operação SQL remota ou chamada à Simples API foi realizada.
- Rollback: `rollback-before-0-5-1-20261127` (`8208c7e2943e1de59fbde23dab055a8bf3f8a256`). Homologação visual e online pendente.

## [0.4.12] — Fase 3.16 — acabamento e documentação da suspensão

- Menu autenticado com navegação alinhada, item ativo, colapso persistido e adaptação mobile.
- Gestão de parceiros inicia em Ativos e mantém solicitações pendentes em seção independente, com contadores e os fluxos existentes de aprovação/recusa.
- Campos declarativos de nota fiscal das peças e do serviço adicionados ao serviço de suspensão, sem cobrança automática e com rótulos amigáveis em resultado, PDF e WhatsApp.
- Migration 013 e artefatos Hostinger gerados para importação manual; nenhuma operação SQL remota foi executada.
- Homologação visual e funcional permanece pendente do proprietário.

## [0.4.11] — Fase 3.15 — estrutura operacional

- Reorganizados os menus administrativo e de parceiros em Gestão, Serviços, Configurações e Conta; o simulador genérico deixou de ser item operacional do menu e sua rota legada permanece compatível.
- A página declarativa passou a receber o código do serviço persistido, preparando a reutilização do renderer, avaliador, resultado e PDF nas páginas operacionais.
- Criadas rotas operacionais para cadastro de motor, suspensão, outras modificações, emissor de CRLV e consultas; funcionalidades ainda não configuradas informam desenvolvimento sem simular resultados.
- Adicionada API autenticada para parceiros, limitada a serviços ativos, publicados e disponíveis ao perfil; motor e suspensão reutilizam o mesmo fluxo declarativo do administrador.
- O gerador de PDF passou a quebrar títulos longos pela largura disponível.
- Fase 3.15 integrada na `main` pelo merge `4778456`; rollback `rollback-before-0-4-11-20261127`. Homologação visual online permanece pendente.
- Criados `docs/ESTRUTURA-OPERACIONAL.md` e `docs/HOMOLOGACAO-FASE-3.15.md`. Nenhuma migration nova ou chamada à Simples API foi realizada.

## [0.4.10] — Usabilidade do simulador de suspensão — 27/11/2026

- Unificados os dois simuladores no renderer declarativo compartilhado, com erros estruturados, rótulos persistidos, foco no primeiro campo inválido e limpeza de valores ocultos.
- Corrigida a apresentação de modificações adicionais no resultado, PDF e WhatsApp, preservando os totais calculados pelo backend.
- Criada a Migration 011 para rótulos semânticos dos checklists e regra declarativa que encaminha `OTHER_STATE` para análise manual no serviço de suspensão.
- Migrations 011 e 012 foram aplicadas e verificadas manualmente pelo proprietário; nenhuma chamada real à Simples API foi realizada.
- Corrigidos os artefatos de precheck/verify 011 para usar somente SELECTs estáticos, evitando a incompatibilidade de renderização do phpMyAdmin com `EXECUTE`.
- Auditoria pré-publicação identificou incompatibilidade semântica nas regras persistidas de contato da Migration 010; Migration 012 corrigiu `YES` como contato irregular, `NO` como ausência de contato e `UNKNOWN` como análise manual, após aplicação manual pelo proprietário.
- Fase 3.14 publicada na `main` pelo merge `f649d70c86e52a0f4fd15bb6617b149a35cf38ed`; rollback `rollback-before-0-4-10-20261127`. Homologação online permanece pendente por falha de resolução DNS neste ambiente.

## [0.4.9] — Suspensão e catálogo de modificações — 26/11/2026

- Corrigidos os precheck/verify da Migration 010 para não consultar tabelas novas antes da criação e para diagnosticar execução parcial sem interromper todas as verificações.
- Corrigido o gerador Hostinger para preservar aspas SQL escapadas em comandos `PREPARE`; ampliado o validador para conferir ordem de criação/uso e registro final da migration.
- Corrigidas as consultas dinâmicas dos artefatos Hostinger para qualificar explicitamente `u891593158_doc`, evitando dependência do contexto `information_schema` do phpMyAdmin.
- Ajustado o `PREPARE` para não devolver result sets diretamente ao phpMyAdmin: resultados são capturados com `SELECT ... INTO` e apresentados por consultas normais.
- Precheck corrigido executado pelo proprietário sem erro; banco confirmado sem registro, tabelas ou colunas da Migration 010 e sem execução parcial identificada.
- Corrigida ambiguidade `#1052` na subconsulta da carga de opções (`SELECT sv.id`); o validador passou a detectar `SELECT id` não qualificado em consultas com `JOIN`.
- Precheck de recuperação confirmou execução parcial segura para retomada: estruturas e catálogo criados, migration não registrada e campos finais ainda pendentes.
- Corrigida a carga de `technical_rules` da Migration 010: os aliases `name` e `description` agora são declarados na primeira linha da tabela derivada, evitando `#1054` no MariaDB/phpMyAdmin. Artefatos Hostinger e `database/install.sql` regenerados; nenhuma operação remota executada.
- Corrigida a condição JSON da regra `5A000000-0000-4000-8000-000000000006` (`Checklist compatível`), que causava `#4025` por fechamento incompleto da estrutura `all`/`any`. O validador agora analisa literais JSON SQL e o verify confere `JSON_VALID` nas sete regras de suspensão.
- Auditoria funcional local da Fase 3.13: o simulador passou a carregar e aplicar escopos de categoria/UF do catálogo de modificações; adicionados testes de filtragem, cenários financeiros e regressão do validador. Nenhum SQL remoto executado.

- Corrigida a inicialização do primeiro DRAFT no construtor para serviços existentes ainda sem versão.
- Adicionado catálogo central reutilizável de modificações, com CRUD administrativo protegido, status ativo/inativo e bloqueio de cadastro de motor como adicional.
- Preparada a configuração declarativa de regularização de suspensão, rodas/pneus e grupo repetível de modificações adicionais.
- Adicionada cobrança declarativa por quantidade e validação backend contra catálogo ativo, duplicidade e descrições obrigatórias.
- Criada a Migration 010 e os SQLs Hostinger; não executados remotamente.
- Ajustado o registro da Migration 010 para ocorrer somente após a última regra técnica e as verificações de completude.
- Validações locais aprovadas; homologação online, importação manual e publicação na `main` permanecem pendentes.
- Adicionado simulador declarativo administrativo com múltiplas modificações selecionadas do catálogo ativo.
- Ampliada a administração do catálogo com edição de exigências, documentos, mensagens, referências oficiais e orientações persistidas.
- Conectada a tela administrativa completa ao painel, incluindo vínculo de cobrança e escopo por categoria de veículo e UF, com persistência protegida no backend.
- Corrigida a classificação declarativa da suspensão compatível e ampliado o checklist condicional de rodas e pneus; adicionados testes de obrigatoriedade e viabilidade.

## [0.4.8] — Ajustes finais do simulador — 26/11/2026

- Alinhadas as condições declarativas dos campos do motor no modo PLATE/MANUAL e mantida a limpeza de valores ocultos.
- Melhorada a apresentação da declaração de compatibilidade de motocicletas, com aviso, exemplos e estado confirmado configuráveis pelo construtor no-code.
- Criada a Migration 009 e seus artefatos Hostinger; não executada remotamente e ainda pendente de autorização/importação.
- Adicionados quatro testes de regressão do fluxo; branch de trabalho `feature/fase-3-12-ajustes-finais-simulador`.
- Versão local/PWA `0.4.8`; homologação visual e publicação na `main` ainda não autorizadas.
- Revisão posterior: normalização de visibilidade passou para layout effect; PDF revisado com acentuação, espaçamento compacto e exemplos regenerados em uma página.
- Migration 009 importada e verificada manualmente pelo proprietário na Hostinger: banco `u891593158_doc`, MariaDB `11.8.9-MariaDB-log`, cinco campos presentes/atualizados, registro `schema_migrations` confirmado e `migration_009_count = 1`, sem erro SQL.
- Publicada na `main` no commit `3373ee5845ca0a25a6091c4f4fa715ec50281cb7`; rollback `rollback-before-0-4-8-20261126` aponta para a main anterior. Health check online não pôde ser resolvido por DNS neste ambiente; homologação funcional permanece pendente.

## [0.4.7] — Correção funcional do simulador — 26/11/2026

- Corrigida a inconsistência entre visibilidade e obrigatoriedade de `engine.identification_mode` para motocicletas.
- Preparada a Migration 008 para tornar a configuração persistida consistente sem alterar migrations anteriores.
- Adicionado teste de regressão para o erro real da Hostinger e cenários de declaração ausente, troca de categoria e descarte de valores ocultos.
- O logotipo oficial passou a ser incorporado no bundle do frontend e embutido no PDF sem requisição durante a geração.
- Modal de análise manual refinado com identidade visual, mensagem orientativa e ação de WhatsApp configurável.
- 17 arquivos de teste e 135 testes aprovados localmente; Migration 008 importada e verificada manualmente pelo proprietário. Publicação integrada na `main` pelo merge `365980a`; rollback `rollback-before-0-4-7-20261126`; homologação online permanece pendente.

## [0.4.6] — Fluxo condicional, análise manual e PDF — 2026-11-26

- Campos condicionais agora são ocultados no simulador e valores ocultos são descartados também no backend.
- Motocicletas usam declaração de compatibilidade; dados desconhecidos encaminham o caso para análise manual sem valores.
- Regras arquivadas foram excluídas do editor; mensagens incompatíveis com o resultado final não são exibidas.
- Adicionado modal acessível de análise manual e mensagem de WhatsApp com rótulos amigáveis, sem chaves internas.
- PDF usa o logotipo oficial incorporado, formatação monetária brasileira e textos com acentuação compatível.
- 16 arquivos de teste e 133 testes aprovados localmente; publicação integrada na `main` pelo merge `aa20697`.
- Rollback registrado na tag `rollback-before-0-4-6-20261126`; homologação funcional online permanece pendente.

## [0.4.5] — Correção da validação declarativa do editor — 2026-11-26

- Corrigida a exceção em `validateConfiguration` causada por metadado `calculation` sem `operands` em campo `CHECKBOX` da Migration 007.
- O grafo de dependências agora considera somente campos `CALCULATED`; configurações incompletas retornam erros específicos de validação.
- Adicionados testes de regressão para o caso real, campos calculados incompletos e coleções ausentes.
- Mantidos os logs privados do hotfix 0.4.4, sem alteração de banco ou regras comerciais.
- Hotfix publicado na `main` com implementação `1add237` e merge `fa6cd1a`; rollback registrado em `rollback-before-0-4-5-20261126`.
- Homologação online permanece pendente de confirmação do proprietário.

## [0.4.4] — Diagnóstico do erro interno do editor — 2026-11-26

- Instrumentado o pós-processamento do editor com logs privados por etapa, request ID, mensagem original, nome, código, stack e tipo do valor, sem conteúdo de registros ou segredos.
- Normalização de colunas JSON compatível com strings, objetos, `NULL` e arrays vazios do MariaDB; JSON inválido continua sendo rejeitado e agora identifica a coluna e a etapa.
- Adicionados testes de regressão para resultados realistas do MariaDB, regras e ações da Migration 007, cobranças, documentos, mensagens e serialização.
- Versão do PWA sincronizada para `0.4.4`.
- Esta versão é de diagnóstico/correção local; a homologação funcional na Hostinger ainda depende de execução pelo proprietário.

## [0.4.3] — Hotfix do editor de serviços — 2026-11-26

- Corrigido o tratamento assíncrono do endpoint `/api/admin/services/:serviceId/editor`, evitando rejeições não tratadas no Express.
- Adicionado diagnóstico privado por request ID, etapa, duração e código SQL, sem credenciais ou dados pessoais.
- Substituída a consulta agregada de regras por carregamento separado de regras e ações, preservando o contrato do editor e melhorando a compatibilidade MariaDB.
- Adicionados testes de contrato do carregamento completo do editor e de propagação controlada de falhas SQL.
- A versão do PWA foi sincronizada para `0.4.3`; hotfix publicado na `main` no commit `27c8b190938aa7f7b687a2c53282e28178aef3e2`.
- Homologação real na Hostinger ainda não foi executada.

## [0.4.2] — Publicação da Fase 3.9 — 2026-11-26

- Migration 007 instalada e verificada pelo proprietário no banco remoto.
- Layout comercial dos PDFs aprovado visualmente e integrado à branch `main` neste ciclo.
- Mantidos staging, bloqueio de indexação e ausência de chamadas à Simples API.
- Homologação funcional online permanece pendente de execução pelo proprietário.

## [0.4.2] — Auditoria da Fase 3.9 — 2026-11-26

- Adicionada edição administrativa dos contatos da análise manual, sem número fixo no frontend.
- Resultado manual não exibe orçamento, valores ou PDF; quando configurado, encaminha os dados reais preenchidos ao WhatsApp administrativo.
- PDF A4 reorganizado com logotipo oficial, identificação, responsável, data, dados técnicos, serviços, total, documentos e contato.
- Seleção visual do estado limitada a São Paulo e Outros estados; o backend continua como autoridade.
- Validações locais executadas: lint, typecheck, 120 testes e build.
- Gerados três PDFs demonstrativos com o mesmo gerador da aplicação e prévias PNG conferidas visualmente; publicação continua aguardando aprovação visual.

## [0.4.2] — Recuperação da Migration 007 após erro #1582 — 2026-11-26

- Substituída a condição aninhada da cobrança `MODIFICATION_REQUEST` por JSON serializado validado, eliminando a chamada `JSON_OBJECT` que falhava no MariaDB da Hostinger.
- Reauditadas as expressões JSON e mantido o avaliador declarativo como referência semântica.
- A Migration 007 continua idempotente para o estado parcial informado; nenhuma migration anterior foi alterada.

## [0.4.1] — Correção definitiva da Migration 007 — 2026-11-26

- Corrigida a linha `motorcycle.compatibility_declaration`, que tinha 13 valores para 14 colunas.
- Reauditados todos os `INSERT`s da Migration 007; 20 linhas tiveram correspondência de colunas e valores validada por script estático.
- Corrigidos UUIDs de documentos e mensagens e reforçada a condição de registro em `schema_migrations` somente após a estrutura completa existir.
- Preparada recuperação idempotente para o estado parcial real da Hostinger, preservando as três colunas de contato já criadas.
- Confirmada a limitação: MariaDB descartável não está disponível neste ambiente; não houve execução SQL remota.

## [0.4.0] — Fase 3.9 — Correção de regras e pacote SQL Hostinger — 2026-11-26

- Preparada a Migration 007 incremental, sem operações destrutivas, para regras comerciais autorizadas, documentos, mensagens e contato de análise manual.
- Corrigida a geração dos artefatos Hostinger com `USE`, referências qualificadas ao banco e preservação de `information_schema`.
- O orçamento automático agora exclui ITL/CSV e cobra no máximo uma solicitação de modificação quando aplicável.
- Adicionados testes locais para limites de 10%, dados ausentes, deduplicação e validação de configuração.
- Publicação na `main` permanece suspensa até a importação manual e confirmação do proprietário no phpMyAdmin.

## [0.3.5] — Fase 3.6 — Auditoria do simulador NO-CODE — 2026-11-25

- Confirmada a Migration 005 instalada pelo proprietário no banco remoto.
- Adicionado contrato Zod para o payload do simulador, tratamento específico de falhas e garantia de zero chamadas externas.
- Adicionados 13 cenários de homologação executável para o avaliador declarativo, com placas, potência, cilindrada, combustível, nota fiscal, motocicleta e preenchimento manual.

## [0.3.4] — Fase 3.6 — Design system e homologação do simulador — 2026-11-25

- Criado shell SaaS responsivo para áreas autenticadas, com navegação específica de administrador e parceiro, topbar, títulos objetivos e conta separada.
- Corrigido o carregamento de cidade/UF no painel do parceiro pela consulta oficial do backend.
- Tornada a configuração global de comissão condicional ao modelo, com valor fixo exibido em reais e conversão para centavos no envio.
- Itens operacionais futuros permanecem explicitamente indisponíveis; não foram criadas operações simuladas nem integração real com a Simples API.
- Adicionado simulador de comissão sem persistência financeira, usando o avaliador backend e exibindo total, base elegível, honorários e comissão.
- O simulador permite selecionar um parceiro ativo e calcula a regra efetiva global, personalizada ou desativada.
- Preparada Migration 005 para configurações gerais comerciais persistidas, com precheck, atualização e verify manuais.
- Migration 005 confirmada pelo proprietário no phpMyAdmin, com `application_settings` criada, registro inicial e migration registrada.
- Adicionado roteiro executável com 13 cenários do simulador NO-CODE, incluindo placas, potência, cilindrada, combustível, nota fiscal, motocicleta e entrada manual sem API externa.

## [0.3.3] — Fase 3.5 — Administração e comissionamento — 2026-11-25

- Branch `feature/fase-3-5-admin-comissoes` integrada na `main` após validação local completa.
- Reestruturada a área administrativa com rotas independentes para visão geral, parceiros, clientes, serviços, comissões, chaves API e configurações.
- Corrigido o fluxo transacional de aprovação de parceiros com request ID e diagnóstico SQL seguro.
- Preparados comissão global, override individual, herança global, modelos em centavos e classificação semântica de honorários.
- Migration 004 importada e validada manualmente pelo proprietário no banco de homologação; comissões permanecem desativadas por padrão.

## [0.3.2] — Fase 3.4 — Usabilidade, cadastro e mensagens — 2026-11-25

- Corrigido o fluxo que deixava `PJ` fixo e causava `DOCUMENT_TYPE_MISMATCH` ao informar CPF.
- Adicionada máscara automática CPF/CNPJ, inferência PF/PJ, normalização no backend e suporte à validação de CNPJ alfanumérico.
- Removido o campo redundante de nome de acesso do cadastro de parceiros.
- Centralizadas mensagens amigáveis para erros da API e adicionadas máscaras reutilizáveis de documento, telefone e CEP.

## [0.3.1] — Fase 3.3 — Fluxo de parceiros — 2026-11-25

- Conectados os CTAs comerciais de parceiro ao cadastro real e à área autenticada.
- Adicionado acompanhamento seguro do status do próprio parceiro pendente.
- Ampliada a gestão administrativa com pesquisa, filtros por status/segmento/UF, indicadores por status e confirmações de mutação.
- Preservadas as migrations existentes, o construtor no-code e a integração exclusiva por WhatsApp para atendimento geral.

## [0.3.0] — Fase 3 — Construtor no-code — 2026-11-25

- Revisado o schema Fase 3 para versões de serviço, formulários dinâmicos, fontes simuladas, catálogo de cobranças, ações, documentos e mensagens.
- Implementado editor administrativo genérico e simulador baseado nas configurações persistidas.
- Implementado avaliador declarativo sem `eval`, com deduplicação de cobranças, limites, análise manual e bloqueios.
- Adicionados testes dos cenários financeiros A–J, placas, 10%, dados ausentes, ciclos e referências inválidas.
- Completa a auditoria das mutações do builder, incluindo campos, opções, vínculos de cobrança, ações, regras e documentos.
- Adicionada aba de configuração geral/versionamento e exposição no builder para disponibilidade, publicação e arquivamento de versões.
- Preparada Migration 003 incremental para completar cálculo de potência, padrão de placa, UFs, adaptadores externos, CSV sem valor e regras preliminares pendentes.
- Padronizados SQLs manuais Hostinger com gerador local, `USE`, `SELECT DATABASE()`, schema explícito e referências qualificadas.
- Publicada a versão `0.3.0` na `main` e validada por HTTP na Hostinger; testes autenticados do builder permanecem sob responsabilidade do proprietário.
- Ampliada a interface do builder para opções, campos calculados, condições de visibilidade, cobranças condicionais, mapeamentos e ações de regras.
- Adicionado roteiro persistente em `docs/HOMOLOGACAO-FASE-3.2.md` com 12 cenários do motor, checklist do segundo serviço no-code e limites da validação.
- Alinhada a documentação de fase: 3.1 implementada, 3.2 em homologação autenticada e migrations 001–003 confirmadas, sem reimportação.

## [0.3.0-prep] — Preparação anterior de serviços, preços e regras técnicas — 2026-11-25

- Preparado schema SQL para serviços, categorias, UFs, disponibilidade, relações, preços e regras técnicas.
- Criados precheck, atualização manual e verificação pós-importação.
- Regras preliminares entram inativas (`DRAFT`) e nenhum preço real é semeado.
- Código da aplicação ainda não consulta as novas tabelas; aguarda confirmação do phpMyAdmin.

## [0.2.1] — Ajustes de autenticação e provisionamento administrativo

- Ajustadas as políticas de senha por perfil: cliente (6), parceiro (8) e administrador (12 com complexidade).
- Aplicadas validações de senha em cadastro, alteração e redefinição sem afetar o login de usuários existentes.
- Adicionado mostrar/ocultar senha, autocomplete e mensagens simples nos formulários.
- Traduzidos status nos painéis, removida duplicidade de logo e ampliado o layout desktop.
- Provisionamento administrativo mantido sem credenciais padrão ou endpoint público.

## [0.2.0] — Fase 2 — 2026-11-25

- Adicionada persistência MySQL com migrations para usuários, parceiros, clientes, sessões, rate limit e auditoria.
- Adicionados perfis, cadastros, login, logout, alteração e recuperação de senha via SMTP configurável.
- Adicionados CSRF, cookies HttpOnly/Secure, bcrypt e scripts de migration/provisionamento.
- Preservado o site comercial; sem Simples API, motor de regras, orçamentos ou financeiro.
- Painel administrativo inicial com indicadores reais e ações de aprovação, recusa e suspensão de parceiros.
- Gestão inicial de usuários, auditoria protegida e matriz documentada de permissões.
- Adicionados artefatos de instalação manual pelo phpMyAdmin: `database/install.sql`, `database/create-admin.sql`, `database/verify.sql` e documentação operacional.

## [0.1.1] — Fase 1.4 — 2026-11-25

- Substituída a marca de apresentação pelo logotipo retangular oficial.
- Criado componente reutilizável `BrandLogo` para futuras telas autenticadas.
- Gerados favicons, Apple Touch Icon e ícones PWA a partir do ícone oficial quadrado.
- Atualizadas referências do manifest, HTML e documentação de identidade visual.
- Versão centralizada atualizada para `0.1.1`.

## [0.1.0] — Fase 1.1 — 2026-11-25

- Adicionada configuração centralizada de ambientes e variáveis de homologação.
- Adicionados `/api/health` e `/api/runtime-config` sem dados sensíveis.
- Adicionados banner de staging e proteção condicional contra indexação.
- Atualizada documentação do fluxo Hostinger → GitHub → testes online.

## [0.1.0] — Fase 1 — 2026-11-25

- Criada fundação React + TypeScript + Vite + Express.
- Criada landing page comercial responsiva da Doc Motor.
- Integrada logo fornecida e imagens automotivas locais geradas para o projeto.
- Implementados serviços, FAQ, fluxo de parceria e CTAs de WhatsApp.
- Adicionados manifest PWA, robots.txt, sitemap.xml e metadados SEO.
- Registrada arquitetura compatível com Hostinger Web Apps Node.js.
## 0.3.3 — Fase 3.5

- Reestruturada a área administrativa com navegação independente para visão geral, parceiros, clientes e configuração de serviços.
- Corrigida a transição de status de parceiros com atualização atômica de empresa e usuários vinculados, request ID e logs estruturados sem PII.
- Preparada a migration 004 de comissionamento genérico, inicialmente com modelo `NONE` e sem valores comerciais ativos.
- A migration 004 ainda depende de importação manual no phpMyAdmin antes da integração em `main`.

# 0.3.6 - Fase 3.7

- Corrigida a normalização declarativa do simulador para combustível, placas e cilindradas.
- Adicionados testes do cenário do proprietário, equivalência Álcool/Etanol e placas antigas/Mercosul.
- Migration 006 importada e validada pelo proprietário no banco da Hostinger; nenhum SQL remoto foi executado pelo projeto.
- A versão permanece `0.3.6`, pois o estado atual da branch já havia avançado de `0.3.5`; não foi realizado downgrade de versão.

# 0.3.7 - Fase 3.7.1

- Corrigido o HTTP 422 causado por referências a `vehicle_target.plate_pattern` e `vehicle_donor.plate_pattern`, agora tratados como campos derivados internos.
- Corrigida a conversão visual de cilindradas no blur e a apresentação de detalhes seguros de configuração no simulador.
- Adicionado teste de integração do contrato equivalente à configuração persistida pelas migrations 001–006; nenhuma Migration 007 foi criada.

# 0.3.8 - Correção de combustíveis do simulador

- Aceito o valor interno `ALCOHOL`, que estava ausente no mapa backend e causava `INVALID_FUEL` para a opção Álcool.
- Padronizados aliases de Álcool/Etanol, Gasolina, Diesel e Flex no frontend e backend, com normalização idempotente.
- Adicionados testes de integração para os quatro valores internos, aliases, alteração efetiva e valor inválido.

# 0.3.9

- Adicionada apresentação visual reutilizável do resultado do simulador.
- Adicionados PDF A4 real, visualização, download, impressão e compartilhamento com fallback responsável para WhatsApp.
- Corrigido o filtro de regras por categoria do veículo e descartadas ações vazias de `LEFT JOIN`.
- Modo manual agora remove a placa e o padrão derivados do motor de origem.
- Documentação permanente em `docs/GERACAO-DE-DOCUMENTOS.md`.

# 0.4.10 — Fase 3.14 — em desenvolvimento

- Centraliza a renderização dos campos declarativos nos dois simuladores.
- Corrige a disponibilidade visual de São Paulo e Outros estados.
- Oculta PBT sem regra técnica aplicável e melhora a semântica dos checklists.
- Conecta modificações adicionais ao catálogo persistido com grupos repetíveis.
- Sem Migration 011, sem SQL remoto e sem integração Simples API nesta etapa.

# [0.5.0] — Fase 3.18 — fundação híbrida de motor

- Adicionado o fluxo operacional `MOTOR_V1` para regularização de motor, compartilhado entre administrador e parceiro.
- Formulário, opções e regras de motor passaram a ser definidos em código; preços, comissões, permissões e disponibilidade continuam persistidos e validados no backend.
- Mantido o fluxo declarativo legado para compatibilidade e rollback dos serviços ainda não migrados.
- Migration 013 retirada do fluxo ativo de instalação e geração Hostinger; seu histórico permanece no Git anterior.
- Não houve SQL remoto, Migration 014 ou chamada à Simples API.
- Publicada na `main` pelo merge `b039b77f0ddef8f31ddb4ca44c16417d8877b504`; homologação visual online permanece pendente.

## 0.7.0 — Fase 4.2

- Simplificada a consulta veicular para cilindrada e combustível diretos de `vehicle_info`, com potência direta prioritária e referência FIPE `exact` inequívoca como fallback editável.
- O objeto FIPE, preços, histórico, código, alternativas, bateria e demais campos não são armazenados; motocicletas não consultam provedor nem cache.
- Preservada a placa digitada para o formulário e cobrança; equivalência antiga/Mercosul é exclusiva da chave técnica do cache.
- Corrigida a aquisição inicial e a recuperação do cache persistente sem nova migration.

# [0.10.0] - Em desenvolvimento

- Adicionado acompanhamento autenticado de pedidos com linha do tempo e envio privado de documentos.
- Adicionada carteira de parceiro com ledger idempotente e solicitação de saque com análise administrativa manual.
- Preparadas as Migrations 018, 019 e 020; nenhuma foi executada remotamente.
- Validação local: 346 testes, lint, typecheck, build, sintaxe Node.js e `git diff --check` aprovados.
- Adicionada manutenção idempotente de lembretes documentais, sem envio externo e protegida quando a Migration 019 ainda não foi instalada.
- Adicionada tela administrativa de revisão de documentos operacionais.
- O upload de documentos passou a respeitar o checklist do snapshot do pedido.

# 0.10.1 — Fundação premium e alinhamento operacional

- Preparada a derivação de `OS-AAAA-NNNNNN` a partir do número comercial persistido do orçamento, preservando o ano de emissão e a idempotência por orçamento.
- Adicionada a Migration 021 com pré-check, atualização, verificação e rollback manuais; nenhum SQL remoto foi executado.
- Criada a base reutilizável de tabelas administrativas, menus compactos e estado de sucesso com animação acessível.
- Mantidos staging, noindex, Mercado Pago em TEST, preços, comissões, credenciais e integrações existentes.
- A recuperação 022 foi aplicada e verificada pelo proprietário após o truncamento observado na importação da 021; nenhum SQL adicional é necessário.

# [0.10.11] — SMTP, armazenamento persistente e homologação do Grupo A

- Registrada a evidência fornecida pelo proprietário de que as Migrations 001–025 e 026 estão aplicadas e verificadas no banco remoto; a Migration 013 não existe no projeto e não deve ser criada.
- Corrigido o cadastro inicial da senha SMTP, preservada a senha existente quando o campo fica vazio e adicionados modos SSL/TLS e STARTTLS, diagnóstico com `transporter.verify()` e mensagens sanitizadas.
- Centralizado o armazenamento privado em `PRIVATE_DOCUMENTS_DIR`, com criação restrita, diagnóstico administrativo, validação de caminho e proteção contra exposição pública.
- Mantida pendente a homologação funcional online dos orçamentos do Grupo A e a confirmação de persistência após novo deploy.

# 0.10.14

- Corrigida a recuperação de senha com campo único para e-mail, CPF ou CNPJ, incluindo CNPJ alfanumérico e busca segura do responsável de empresa parceira.
- Mantida resposta uniforme contra enumeração, rate limit e logs técnicos sem PII; tokens hash-only agora têm consumo atômico e revogação de sessões.
- Preservadas as correções operacionais de rodas e pneus.

# 0.11.9

- adiciona o gerenciador unificado de serviços persistidos, com pesquisa, filtros, criação com código/slug automáticos, duplicação e ciclo de vida seguro;
- preserva o editor declarativo legado para configurações detalhadas e não cria migration.

# 0.11.20

- Persistência versionada de perfis de reconhecimento documental, com importação do JSON do calibrador, publicação administrativa e endpoint seguro para perfis publicados.
- Diagnóstico reutiliza regiões calibradas na execução convencional e normaliza o rótulo documental de marca/modelo.
- Migration 032 instalada e validada manualmente pelo proprietário no MariaDB da Hostinger.

# 0.11.21

- O calibrador documental agora carrega, salva, duplica e publica perfis pela persistência existente da Migration 032.
- Alterações pendentes são protegidas ao encerrar a calibração; a jornada mantém processamento local.

# 0.11.22

- Integrada a aplicação dos perfis documentais publicados no diagnóstico administrativo e na jornada do cliente.
- O diagnóstico agora permite modo automático, perfil publicado específico, calibração atual e extrator genérico, informando perfil, regiões e motivo de fallback.
- Perfis publicados sem critérios de compatibilidade não são aplicados automaticamente; a persistência existente e a Migration 032 foram preservadas.

# 0.11.23

- Concluído o gerenciador administrativo de perfis documentais, com criação, duplicação versionada, calibração local, critérios de compatibilidade, testes, publicação, desativação, exportação e exclusão controlada.
- Preservadas a Migration 032, o perfil publicado existente e suas regiões calibradas.

# 0.11.24

- Corrigido o carregamento local de PDFs no gerenciador de perfis, com renderização via extrator compartilhado, feedback do arquivo e testes reais das regiões calibradas.
- Corrigidos identificadores de novos perfis, ações administrativas e contraste dos botões.

## 0.11.36

- Reorganiza o acompanhamento do cliente em abas de resumo, documentos, andamento e orçamento.
- Mantém a conferência documental manual acessível após leitura parcial ou falha do OCR.
- Ajusta o layout compacto dos PDFs de procuração, preservando conteúdo e assinatura.

## 0.11.37

- Compacta a central documental e apresenta a procuração conforme o estado persistido.
- Separa o endereço em uma seção própria e reduz a lista de documentos recebidos.
- Ajusta a navegação do pedido para Resumo, Documentos, Andamento e Mais.

# 0.11.39

- Refinada a experiência de regularizações do cliente com cards, indicadores, ações contextuais e navegação inferior persistente no acompanhamento.
- Corrigida a contagem de pendências para não duplicar a procuração gerada e adicionadas estatísticas agregadas de acompanhamento.

# 0.12.0

- Iniciada a rede de representantes comerciais com perfil separado, cadastro pendente, referência segura, vínculo administrativo a empresas parceiras e comissão independente registrada no snapshot do serviço.
- Preparada a integração da comissão do representante ao ledger existente, com crédito somente na conclusão operacional e idempotência por pedido e beneficiário.

## 0.14.11 — central administrativa de pedidos

- Detalhe administrativo com resumo documental, tarefas, ficha operacional editável, demonstrativo dos snapshots e histórico traduzido; listagem com filtros de andamento, modalidade, pendências e ordenação.
- Confirmação financeira avança somente o estado inicial para documentação; conclusão transacional valida pagamento, conferência documental e tarefas, reutilizando as comissões/ledger existentes e protegendo repetições.
- Recebimento externo documental registrado pelo administrador com observação, confirmação de assinatura quando exigida, conferência posterior, eventos e auditoria; sem criar arquivos fictícios.
- Documentos agrupados logicamente com versões anteriores recolhidas e formulários expansíveis; geração administrativa permite escolher destinatário autorizado.
- Preservados declaração oficial, baseline/calibrador, OCR, dados históricos, contratos e separação TEST/produção. Sem migration ou SQL remoto.

## 0.14.12 — autonomia administrativa de status

- Administradores ativos podem avançar diretamente entre etapas operacionais de pedidos pagos, incluindo conclusão, sem etapas intermediárias obrigatórias. As transições automáticas continuam restritas; o financeiro não é editável pela ação operacional.
- Reconciliação condicional e auditada do estado legado `PAID`/`AWAITING_PAYMENT` ao abrir o detalhe e nos caminhos de confirmação financeira, sem concluir pedidos ou gerar créditos.
- Checklist de conclusão compartilhado entre prévia e validação transacional, com pendências específicas, atalhos e reconhecimento do recebimento externo conferido. Confirmação explícita exigida também na API.
- Modal compacto com foco, Escape, campos premium, situação atual, novo andamento e consequências. Comissões e honorários mantêm snapshots, transação e idempotência existentes.

# 0.14.17 — central premium de saques e correção CSRF

- Correção do cliente HTTP administrativo para renovar o CSRF apenas após rejeição do middleware, sem desabilitar a proteção ou repetir mutações sem essa confirmação.
- Modal compartilhado com seletor obrigatório e validação de tipo de chave Pix para parceiros e representantes.
- Central `/admin/saques` reorganizada com abas, filtros, indicadores, paginação local e modais de decisão.
- TEST continua segregado e identificado somente na administração; nenhum pagamento bancário é disparado.

# 0.19.4 — Elegibilidade da transferência veicular

- Diferencia recibo verde, ATPV-e digital e tipo não informado antes da contratação.
- Remove a ATPV-e da checklist documental inicial e cria produção operacional administrativa.
- Adiciona Migration 045 para atualizar a configuração publicada sem alterar históricos.

