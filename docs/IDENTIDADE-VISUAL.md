# Identidade visual

- Marca: Doc Motor.
- A identidade visual institucional é cadastrada por instalação no painel `/admin/personalizacao` e entregue pela rota pública `/media/brand/`.
- Cabeçalho, rodapé, favicon e ícones PWA consomem somente os assets publicados da instalação; sem configuração, a interface usa o nome da marca sem imagem estática embutida.
- Não há cópia institucional legada em `public/assets/brand` ou `public/icons`; documentos históricos podem mencionar caminhos antigos apenas como evidência de homologação.
- Paleta da plataforma: azul royal `#1942E8`, midnight `#0B1220`, navy `#17233C`, ice white `#F4F7FC`, branco e slate `#64748B`. Verde indica sucesso; âmbar indica atenção; vermelho fica reservado a erro, recusa e ações destrutivas.
- Tipografia: Manrope para interface e DM Mono para microtextos técnicos.
- Direção: premium, automotiva, técnica e legível; usar imagens com textura real, contraste e espaço para conteúdo.
- Evitar excesso de gradientes, cards arredondados, emojis como elementos e animações pesadas.
- Ações comuns usam azul royal; vermelho é reservado exclusivamente para erro, recusa, falha, invalidação e ações destrutivas. O guard `npm run check:branding` impede o retorno dos seletores legados.

## Direção premium 0.10.1

As áreas autenticadas adotam linguagem visual de aplicativo financeiro digital: navegação lateral escura, cartões de leitura rápida, hierarquia forte, progresso visível e celebrações discretas após eventos confirmados pelo backend. Toda a interface permanece em português brasileiro; referências visuais externas não são textos de interface.

## Etapa 0.10.1-B1 — Home institucional Luxury Premium

- A home pública usa Royal Blue `#1942E8`, Midnight `#0B1220`, Deep Navy `#17233C`, Ice White `#F4F7FC` e Slate `#64748B`.
- Botões, links e elementos decorativos comuns não usam vermelho; vermelho permanece reservado a erro, recusa e ações destrutivas.
- A home reutiliza o logotipo oficial e as imagens existentes em `public/assets/`, com inventário em `docs/IMAGENS-HOME-0.10.1-B1.md`.
- A navegação mobile é recolhível, as animações são CSS e respeitam `prefers-reduced-motion`; nenhuma biblioteca adicional de animação foi necessária.

## Fase 5.3 — design system operacional (0.7.6)

- Tokens compartilhados ficam centralizados em `src/styles.css` nas variáveis `--dm-*`: azul principal `#2563EB`, azul institucional `#0F172A`, verde de sucesso `#16A34A`, fundo `#F1F5F9` e cartões `#FFFFFF`.
- O shell SaaS usa navegação ativa com ícones Lucide existentes, menu recolhível, foco visível e layout responsivo; permissões e rotas não foram alteradas.
- `MotorForm`, `SuspensionForm`, `ModificationsForm`, `ModificationList`, `ServiceFieldRenderer` e `ServiceResultView` continuam sendo os componentes compartilhados de comportamento. A fase altera apresentação e estados visuais, sem duplicar formulários ou criar uma nova stack.
- O cartão de identificação usa ícone vetorial embutido em CSS, sem fotografia genérica, e mantém a regra de não exibir origem do cache.
- Não foram executadas migrations, SQL remoto, chamadas reais à Simples API ou limpeza de cache.

## Fase 6.1 — experiência comercial pública (0.8.0)

- A frente comercial usa azul institucional `#1942E8`, azul-marinho `#111827`, branco e cinza claro `#F4F6F8`, com estilos escopados por `commercial-`.
- O logo oficial continua sendo usado em cabeçalhos, rodapés e PDFs; não foram introduzidas imagens externas.
- As páginas públicas privilegiam CTA de orçamento, atendimento especializado e textos responsáveis, sem prometer checkout, pagamento ou aprovação oficial.

## Fase 1.4

O proprietário aprovou visualmente a página comercial publicada e solicitou somente a substituição da identidade visual pelos arquivos oficiais retangular e quadrado.
