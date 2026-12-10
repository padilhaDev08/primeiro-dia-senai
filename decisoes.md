# Registro de decisões

## D001: Jogo 3D no navegador com Three.js, sem build
- Data: 2026-11-24
- Contexto: hospedagem no GitHub Pages, a turma não programa, prazo de 7 aulas.
- Decisão: HTML/CSS/JS em módulos ES + Three.js 0.170 via importmap (jsDelivr). Basta subir os arquivos.
- Alternativa descartada e motivo: Vite/React/Unity WebGL exigem build e deploy mais complexo; Unity pesa demais no celular.
- Responsável: Arquiteto (02) / Front-end (04)

## D002: Mundo gerado de dados, não modelado à mão
- Data: 2026-11-24
- Contexto: precisa ser fiel à planta e fácil de corrigir.
- Decisão: dados/planta.js guarda cada sala como retângulos nas coordenadas da folha do PDF. O código rasteriza numa grade de 0,4 m por andar e dela saem paredes, pisos, colisão, mapa e rotas (A*). As portas são pontos que abrem a parede.
- Alternativa descartada e motivo: modelar no Blender, porque toda correção de sala exigiria remodelar e exportar.
- Responsável: Arquiteto (02)

## D003: Andares e escadas
- Data: 2026-11-24
- Decisão: dois níveis (0 = térreo, -1 = piso inferior). Só o andar atual é exibido, sem teto. As escadas são zonas: dentro delas aparece o botão Subir/Descer, que leva ao outro andar.
- Alternativa descartada e motivo: rampas físicas e câmera com oclusão, que dariam muito mais trabalho e são ruins no celular.

## D004: Caça ao tesouro por QR Code com URL
- Data: 2026-11-24
- Decisão: cada QR aponta para o site com ?qr=CÓDIGO. A câmera nativa do celular abre o link e o progresso fica no localStorage. qrcodes.html imprime os cartões.
- Alternativa descartada e motivo: leitor de QR dentro do site, que pede permissão de câmera e é mais frágil.

## D005: Multiplayer adiado
- Data: 2026-11-24
- Decisão: fase 2 com Firebase Realtime Database (plano gratuito). O GitHub Pages não tem servidor. O boneco já tem nome e cores salvos para isso.
