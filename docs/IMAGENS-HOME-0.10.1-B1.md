# Inventário de imagens — Home 0.10.1-B1

## Imagens reutilizadas

| Arquivo | Finalidade | Dimensões recomendadas | Proporção | Tratamento atual |
|---|---|---:|---:|---|
| `public/assets/hero.png` | Hero principal da home | 1600 × 1200 px | 4:3 | `object-fit: cover`; substituir por fotografia automotiva premium sem texto incorporado quando o marketing entregar a versão definitiva. |
| `public/assets/service-motor.png` | Card de cadastro de motor | 1200 × 800 px | 3:2 | Corte horizontal responsivo, com área segura para conteúdo. |
| `public/assets/service-suspensao.png` | Card de regularização de suspensão | 1200 × 800 px | 3:2 | Corte horizontal responsivo, sem texto na imagem. |
| `public/assets/service-modificados.png` | Card de outras modificações | 1200 × 800 px | 3:2 | Veículo modificado em ambiente técnico premium. |
| `public/assets/partner.png` | Página/seção de parceiros | 1400 × 1000 px | 7:5 | Corte responsivo, sem promessa visual de credenciamento. |

## Imagem não usada na nova home

`public/assets/service-rodas.png` permanece disponível para compatibilidade de materiais anteriores, mas não é apresentado como serviço comercial independente. Rodas e pneus continuam dentro do catálogo de modificações veiculares.

## Requisitos para substituição pelo marketing

- Fotografia real ou licenciada, sem textos, selos, marcas governamentais ou promessas de aprovação.
- Formato WebP ou AVIF acompanhado de fallback otimizado.
- Compressão orientada a web e área segura para cortes mobile e desktop.
