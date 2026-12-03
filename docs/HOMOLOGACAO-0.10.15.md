# Homologação 0.10.15

## Evidências confirmadas pelo proprietário

- Recuperação de senha: e-mail real recebido no ambiente de homologação.
- Rodas e pneus: conformidade declarada gerou orçamento automático `DM-2026-000014`, no valor de R$ 975,80.
- Mudança de cor: homologação anterior registrada nas documentações da 0.10.14.

Essas evidências não comprovam outros cenários, perfis, dispositivos ou combinações de modificações.

## Roteiro pendente

1. Gerar orçamento de motor, suspensão e Outras Modificações em desktop e celular e confirmar que o resultado aparece automaticamente na tela.
2. Confirmar que o botão mostra `Gerando orçamento…`, impede cliques duplicados e retorna ao estado normal após sucesso ou erro.
3. Testar erro de validação e verificar foco no primeiro campo inválido.
4. Testar `WHEELS_TIRES` com declaração Sim, Não e Não sei informar; conferir descrição automática e análise manual quando aplicável.
5. Solicitar recuperação de senha e conferir layout em Gmail/Outlook e a alternativa de texto, sem expor o token.
6. Repetir os fluxos em cliente, parceiro e construtor quando disponíveis.

## Limitações

O deploy online, a renderização visual e novos recebimentos de e-mail não foram verificados automaticamente nesta etapa. A integração na `main` ainda requer autorização específica.
