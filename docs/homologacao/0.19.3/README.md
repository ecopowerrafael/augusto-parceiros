# Gestão de serviços 0.19.3

Capturas do build local no Chrome em 1440 × 900 e 390 × 844, com sessão administrativa e identidade simuladas. Os dados do catálogo e do tutorial vieram dos routers Express conectados ao MariaDB 12.3.4 descartável. As imagens de teste são retângulos sem dados pessoais. As seis medições de largura da página coincidiram com o viewport.

| Área | Desktop | Mobile |
| --- | --- | --- |
| Catálogo | [1440](catalogo-1440.png) | [390](catalogo-390.png) |
| Preços | [1440](editor-1440.png) | [390](editor-390.png) |
| Transferência após recarregar | [1440](transferencia-1440.png) | [390](transferencia-390.png) |

## Verificações locais

- Consulta dos editores de motor, suspensão, rodas, modificações, autorização, inspeção e transferência. Apenas transferência tinha versão publicada na base inicial. Os testes de escrita usaram esse serviço com disponibilidade habilitada na base descartável.
- Simulação e publicação de preço de R$ 70 para R$ 71, conferência da nova versão publicada e do valor persistido. Criação de rascunho com origem, adição de seção e documento opcional, releitura de campos, cobranças e documentos.
- Gravação e recuperação do procurador e instruções de consulta manual. Dois uploads PNG, leitura HTTP, edição e ordenação, exclusão de uma etapa e conferência da restante.
- Testes HTTP do servidor da aplicação para rotas privadas, 404 e noindex em server/public-seo.test.js.

O preparo local adaptou em memória o instalador consolidado para MariaDB. Foi necessário tolerar uma descrição longa durante a carga histórica, desambiguar o JOIN antes de ON DUPLICATE KEY e separar o final do bloco 034 do início de 035. O instalador original não foi homologado. Nenhuma alteração em banco remoto ou nos SQLs de instalação.
