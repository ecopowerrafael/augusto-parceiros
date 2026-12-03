# Homologação 0.10.14 — rodas e pneus

## Situação

A branch `fix/0-10-14-wheels-operational-homologation` foi criada a partir da main `976fc05a05b540ad5a948c7cb29542ca36871ab2`. A versão `0.10.14` ainda não foi integrada ou publicada.

A mudança de cor do proprietário no orçamento `DM-2026-000010` permanece registrada como homologada: cor branca para amarela, orçamento válido de R$ 975,80 e ação “Solicitar serviço”. Nenhuma regra desse fluxo foi alterada.

## Critérios preservados

O fluxo mantém a necessidade de autorização prévia como requisito operacional do atendimento, sem exigir que ela já esteja emitida para contratar o serviço. Para rodas e pneus em São Paulo, permanecem a conferência de ECV, ausência de projeção além dos para-lamas, ausência de contato e tolerância geral de ±3% do diâmetro. A dispensa de CSV para rodas/pneus segue o procedimento informado pelo Detran-SP; outras modificações continuam carregando seus próprios requisitos documentais.

Referências:

- [Resolução CONTRAN 916/2022](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf)
- [Carta de serviço Detran-SP — Alterar Características do Veículo](https://servicos.sp.gov.br/fcarta/3C5B0216-DF40-4427-BAB4-A6E5FF55B353)

## Roteiro manual

1. Em Outras Modificações e Suspensão, selecionar rodas e pneus e responder **Sim** sem medidas ou descrição; confirmar orçamento comercial quando a configuração estiver completa.
2. Responder **Não**; confirmar análise individual sem exigir medidas.
3. Responder **Não sei informar** e preencher `185/70 R14` e `205/70 R17`; confirmar análise manual por diferença de aproximadamente 16,95%.
4. Testar `185/70 R14` e `195/55 R15`. Pela fórmula de diâmetro externo e tolerância estrita de ±3%, a diferença calculada é aproximadamente -3,11%, portanto deve permanecer em análise manual até decisão normativa explícita; não relaxar a regra silenciosamente.
5. Testar contato confirmado, projeção além dos para-lamas, medida inválida e alteração entre todas as respostas; conferir motivos específicos.
6. Repetir com suspensão combinada, recuperar orçamento persistente e conferir PDF/WhatsApp.
7. Repetir autenticado como cliente e parceiro.

## Validação local

Foram aprovados 75 arquivos e 474 testes em worker único, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`. A homologação visual no navegador e a confirmação online na Hostinger permanecem pendentes.
