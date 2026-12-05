# Exemplos de procuração

Os três PDFs desta pasta foram gerados em 2026-12-05 com o mesmo `generateDocumentPdf` utilizado pela aplicação, usando dados fictícios e um modelo de exemplo explicitamente sem validade jurídica.

- `cadastro-motor.pdf`: exemplo para `ENGINE_REGISTRATION`.
- `regularizacao-suspensao.pdf`: exemplo para `LOWERED_SUSPENSION`.
- `outras-modificacoes.pdf`: exemplo para `OTHER_MODIFICATIONS`.

Os exemplos não representam modelos jurídicos publicados nem substituem a configuração administrativa. A auditoria local do repositório não encontrou seeds de modelos `POWER_OF_ATTORNEY` publicados. Para habilitar a geração real, o administrador deve acessar `/admin/modelos-documentos`, cadastrar uma versão por procedimento (ou um modelo compatível com os três códigos), preencher o conteúdo oficial revisado, configurar os campos obrigatórios mínimos e publicar cada versão. Também deve conferir o cadastro em `/admin/dados-procurador`.

Os modelos simplificados devem exigir apenas os dados disponíveis do outorgante: nome, CPF, RG/identificação quando exigido, endereço e dados do veículo. Profissão, nacionalidade, estado civil, complemento, e-mail e telefone do outorgante não são requisitos gerais. O e-mail e o telefone do procurador não são variáveis de procuração.
