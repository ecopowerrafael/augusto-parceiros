# Homologação 0.10.12 — regras operacionais do Grupo A

## Escopo

Esta versão separa a contratação da assistência Doc Motor da conclusão do procedimento oficial. A falta de autorização prévia, CSV ou ECV não bloqueia isoladamente a solicitação quando o serviço está disponível e a avaliação técnica/comercial é suficiente. Esses itens continuam sendo acompanhados como documentos ou etapas operacionais quando aplicáveis.

## Modalidades revisadas

- Mudança de cor e envelopamento: opção comercial unificada, tipo pintura/envelopamento, cores livres, abrangência superior a 50% e observações.
- Rodas e pneus: medidas, diâmetro, contato, limites dos para-lamas e exceções continuam sendo requisitos técnicos efetivos.
- Demais modalidades do catálogo: preservam seus campos estruturados, exigências documentais, `legal_status` e encaminhamento individual quando não houver confirmação suficiente.
- Suspensão: as perguntas genéricas sobre modificação já realizada e autorização prévia foram retiradas da forma comercial; respostas legadas continuam toleradas na recuperação.

## Pendências

Ainda dependem de homologação funcional: orçamento persistente, recuperação, PDF/WhatsApp, fluxo documental operacional e persistência real de documentos privados após deploy na Hostinger. Esta documentação não declara aprovação pelo Detran nem homologação jurídica das modalidades.

## Correção final da branch

Pintura e envelopamento compartilham o mesmo cartão, mas mantêm o código persistido correto (`COLOR_CHANGE` ou `WRAPPING`) e preservam os detalhes durante a troca. A disponibilidade é filtrada pelo catálogo ativo, categoria e UF; itens inativos não são oferecidos indiretamente. O resultado do orçamento mantém os motivos específicos de análise manual retornados pelo avaliador.

Validação local realizada: 75 arquivos e 468 testes aprovados em worker único, com lint, typecheck, build, sintaxe Node.js e `git diff --check`. A confirmação visual e a execução real contra MariaDB/Hostinger continuam pendentes.
