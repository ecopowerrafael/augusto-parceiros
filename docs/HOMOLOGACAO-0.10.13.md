# Homologação 0.10.13 — rodas e pneus

## Situação

A versão `0.10.13` foi integrada na `main` no commit `d251211c4aa37a2cbae3e26a38c4d0f6720e41af`, com rollback `rollback-before-0.10.13` apontando para `be49598b6f85b15dfac18ef1266d9e5dacc8a338`. A confirmação do deploy e a homologação online ainda estão pendentes.

O orçamento de mudança de cor do proprietário (`DM-2026-000010`, cor branca para amarela) permanece fora do escopo e não deve ter suas regras alteradas.

## Roteiro manual

Nos fluxos de Suspensão e Outras Modificações, testar `WHEELS_TIRES` com:

1. **Sim:** confirmar que somente a declaração é exibida, sem medidas ou checklist desnecessário.
2. **Não:** confirmar encaminhamento para análise manual sem solicitar medidas adicionais.
3. **Não sei informar, preciso de ajuda:** confirmar medida original, medida pretendida, para-lamas e contato.
4. Informar `185/70/14`, `185/70 R14`, `185/70R14` e `205/55 R16`; conferir o cálculo auxiliar e a validação do backend.
5. Informar medida inválida ou deixar a medida desconhecida incompleta; confirmar análise manual e mensagem específica.
6. Recuperar orçamento antigo com campos numéricos separados e conferir compatibilidade, snapshot, PDF e WhatsApp.
7. Repetir autenticado como cliente e parceiro.

## Critérios

- Respostas negativas, desconhecidas, incompatíveis ou sem dados suficientes não podem gerar contratação ou pagamento automático.
- Campos ocultos não podem causar validação, cobrança ou mensagem indevida.
- O backend recalcula medidas e não confia no diâmetro ou percentual enviados pelo frontend.
- Não executar migrations, SQL remoto, chamadas à Simples API ou pagamentos reais.

## Validação local

Foram aprovados 75 arquivos e 471 testes em worker único, além de lint, typecheck, build, sintaxe Node.js e `git diff --check`. A validação visual e a confirmação na Hostinger permanecem pendentes.
