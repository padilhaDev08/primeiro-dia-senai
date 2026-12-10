# Primeiro Dia

Guia 3D da escola feito pela turma (projeto "Orientação aos novos aprendizes: legado humano").
O aluno novo anda pela escola com um boneco, pede ao **Guia** para levá-lo a qualquer sala,
conversa com **veteranos** que dão conselhos e participa de uma **caça ao tesouro** com QR Codes colados na escola de verdade.

## Como abrir no computador
O site usa módulos JavaScript, então **não abre com dois cliques no index.html**. Rode um servidor simples dentro da pasta:

```
python servidor.py
```
Depois abra http://localhost:8000 no navegador. (O `servidor.py` impede o navegador de mostrar uma versão antiga depois de cada mudança.)

## Como publicar no GitHub Pages (grátis)
1. Crie um repositório no GitHub (ex.: `primeiro-dia`) e envie todos os arquivos desta pasta.
2. No repositório: **Settings → Pages → Source: Deploy from a branch → Branch: main / (root) → Save**.
3. Em 1–2 minutos o site fica em `https://SEU-USUARIO.github.io/primeiro-dia/`.
4. Gere um QR Code desse link e cole na entrada da escola.

## O que a turma pode editar (sem programar)
| Quero… | Arquivo |
|---|---|
| Trocar os conselhos dos veteranos, nomes, cores e posições | `dados/veteranos.js` |
| Colocar fotos reais dos locais | `assets/fotos/` + `dados/fotos.js` |
| Mudar missões, pontos e códigos dos QR | `dados/missoes.js` |
| Renomear salas ou adicionar apelidos para a busca | `dados/planta.js` (campo `nome` e `apelidos`) |
| Imprimir os QR Codes | abra `qrcodes.html` **no site publicado** e clique em Imprimir |

Depois de editar, envie de novo para o GitHub. O site atualiza sozinho.

## Links especiais
- `?ir=d0-sala-5`: abre o jogo e o Guia já leva até a sala (útil para um QR "Como chegar na Sala 5" num cartaz). Os ids estão em `dados/planta.js`.
- `?qr=CODIGO`: marca uma missão (é o que vai dentro dos QR Codes).

## Controles
- **Celular:** joystick à esquerda, arraste a tela para girar, pinça para zoom, toque no chão para andar, toque num veterano para conversar.
- **Computador:** WASD/setas, Shift corre, arraste para girar, roda do mouse para zoom, clique no chão para andar, E para conversar ou usar escada, / para buscar.

## Como funciona por dentro
- `dados/planta.js` guarda cada sala como retângulos medidos na planta em PDF (`assets/planta-original.pdf`).
- `js/mapa.js` transforma isso numa grade de 40 cm, que gera paredes, colisão e o caminho do Guia (algoritmo A*).
- `js/cena.js` desenha o 3D com Three.js: um mundo só, com relevo; os andares de baixo ficam 4,4 m abaixo e se chega neles pelas escadas.
- O progresso fica salvo só no celular do aluno (localStorage).

## Créditos
- Ruas e vizinhança (`dados/entorno.js`): © colaboradores do OpenStreetMap, licença ODbL.
- Fachada e interior baseados em fotos públicas de divulgação do Sistema Fiep e do Diário do Sudoeste.

## Próximas fases
- Ver os bonecos dos colegas online (Firebase, plano grátis).
- Minijogos.
