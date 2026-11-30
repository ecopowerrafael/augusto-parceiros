# Homologação — Fase 0.10.0

## Estado do banco

O proprietário confirmou a importação e verificação das Migrations 017, 018, 019 e 020 no MariaDB da Hostinger. Não executar novamente esses arquivos.

## Checklist funcional

- [ ] Alterar status operacional somente com administrador.
- [ ] Confirmar que pagamento e andamento operacional são estados independentes.
- [ ] Concluir o mesmo pedido duas vezes e confirmar crédito único da comissão.
- [ ] Tentar concluir sem pagamento confirmado e confirmar bloqueio.
- [ ] Criar pagamento de teste e, após o administrador concluir o pedido, confirmar o crédito idempotente da comissão na carteira.
- [ ] Solicitar dois saques concorrentes acima do saldo e confirmar rejeição segura.
- [ ] Aprovar, recusar e marcar saque manualmente como pago.
- [ ] Simular estorno/contestação e conferir estado financeiro, evento e reversão/ajuste pendente.
- [ ] Enviar documento válido, reiniciar/republicar a aplicação e confirmar que o arquivo privado permanece acessível.
- [ ] Confirmar prazo documental de 30 dias e que valores pagos não são cancelados automaticamente.
- [ ] Criar e publicar nova versão de Termos/Política pelo painel; confirmar snapshot integral em novo pedido.
- [ ] Confirmar que documentos contratuais exibem a identificação legal completa do prestador antes do uso comercial.
- [ ] Tentar configurar Mercado Pago em produção no staging e confirmar bloqueio do backend.

## Limitações atuais

A execução SQL real e a persistência física dos arquivos entre deploys não são comprovadas pelo ambiente local. A identificação legal completa do prestador depende dos dados empresariais oficiais, que não devem ser inventados no código.
