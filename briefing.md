# Briefing: Primeiro Dia
Data: 2026-11-24 · Status: prévia

## Objetivo e público
Projeto SENAI "Orientação aos novos aprendizes (legado humano)". Os alunos que chegam no próximo ano exploram uma versão 3D da escola, feita a partir da planta, pelo celular: andam com um boneco, pedem a um NPC guia para levá-los a um local ("Sala 5") e conversam com NPCs veteranos que dão conselhos.

## Funcionalidades
- Essenciais: escola 3D andável (Blocos A–E, térreo e piso inferior); busca de local e NPC guia que leva até lá com passo a passo; NPCs veteranos com conselhos; caça ao tesouro real com QR Codes colados na escola (pontos e selos); boneco personalizável.
- Desejáveis (fase 2): ver os bonecos dos colegas online (multiplayer); minijogos; fotos reais dos locais.
- Fora do escopo agora: login, servidor próprio, mural aberto de recados.

## Estilo visual
Low-poly colorido, divertido, cores por tipo de sala. Controles: joystick na tela, teclado (WASD) e tocar no chão para andar.

## Restrições
Hospedagem grátis no GitHub Pages (site estático). Prazo: 7 aulas. O código fica por conta do Claude; a turma só edita textos, fotos e dicas.

## Stack
HTML + CSS + JavaScript (módulos ES) + Three.js por CDN, sem etapa de build. Detalhes em decisoes.md.

## Fases
- [x] Prévia jogável (mundo 3D, guia, veteranos, missões)
- [ ] Aprovação da prévia
- [ ] Fotos reais + dicas reais da turma + impressão dos QR Codes
- [ ] Publicação no GitHub Pages
- [ ] Fase 2: multiplayer (Firebase) e minijogos

## Premissas a confirmar
- A planta "3 - Pavimento superior - Bloco B" (oficinas: Elétrica, Mecânica...) foi tratada como piso INFERIOR, porque a escada do térreo do Bloco B diz "DESCE" e o terreno cai para os fundos.
- Nomes das salas seguem a planta (ex.: "Sala de Aula 05" do Bloco D). Se a escola usa outros nomes ("D5", "Lab 2"), basta trocar em dados/planta.js.
- Conselhos dos veteranos são exemplos; a turma deve trocar pelos reais.
