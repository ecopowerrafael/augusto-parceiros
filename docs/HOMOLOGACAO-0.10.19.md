# Homologação 0.10.19

## Objetivo

Validar a geração de orçamento público nos três serviços e a apresentação das orientações operacionais das modalidades de modificação.

## Cenários de orçamento

1. Abrir os fluxos públicos de cadastro de motor, regularização de suspensão e outras modificações sem login; preencher um caso comercialmente válido e gerar o orçamento.
2. Repetir os três cenários com sessão ativa de cliente, parceiro e administrador. O formulário deve renovar o CSRF quando o token de `sessionStorage` estiver ausente ou antigo, sem duplicar o orçamento.
3. Repetir com sessão expirada. A interface deve orientar novo login, sem expor dados privados.
4. Testar origem inválida, token CSRF inválido e conta inativa; cada resposta deve manter seu diagnóstico específico e não permitir a operação.
5. Confirmar que afiliados, comissões, rate limit e escopo de cliente/parceiro continuam preservados.

## Orientações operacionais

Conferir o componente “Como funciona a regularização?” em:

- Instalação e retirada de GNV.
- Adaptação PCD.
- Alteração de lotação.
- Dispositivo de carga.

Cada bloco deve apresentar etapas numeradas, destaque “Importante”, layout responsivo e não exigir notas fiscais, CSV, ECV ou certificados que ainda serão produzidos como condição para iniciar a assistência.

## Limitações

A homologação online na Hostinger deve ser realizada pelo proprietário. Nenhuma chamada paga à Simples API, SQL remoto ou migration faz parte desta versão.
