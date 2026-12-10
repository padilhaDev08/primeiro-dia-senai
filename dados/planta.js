// =====================================================================
//  PLANTA DA ESCOLA — dados que geram o mundo 3D
// ---------------------------------------------------------------------
//  Cada sala é um ou mais retângulos [x1, y1, x2, y2] medidos na FOLHA
//  do PDF da planta (assets/planta-original.pdf), numa imagem da página
//  com 1300 px de largura. O código converte para metros.
//
//  Para RENOMEAR uma sala: mude "nome" (e "apelidos" para a busca).
//  Para uma PORTA nova: acrescente [x, y] ou [x, y, largura_em_metros]
//  na lista PORTAS da folha certa.
// =====================================================================

export const CELULA = 0.4;                              // metros por célula da grade
export const MUNDO = { largura: 160, profundidade: 106 }; // metros

export const NIVEIS = { '0': 'Térreo', '-1': 'Piso inferior' };

// Como cada folha da planta se encaixa no terreno (metros).
// s = metros por pixel; (ax, ay) pixel âncora -> (wx, wz) no mundo.
// y = altura do piso da folha em metros (0 = térreo; -4,4 = piso inferior, 24 degraus abaixo).
// nivel = camada de colisão (0 térreo, -1 piso inferior). Uma sala pode ter seu próprio "y".
export const FOLHAS = {
  AB: { s: 0.054,  ax: 316, ay: 462, wx: 86.3,  wz: 85.5, rot: 0,  y: 0,    nivel: 0,  bloco: 'A' }, // pág. 2 (Blocos A e B térreo)
  B1: { s: 0.044,  ax: 705, ay: 490, wx: 103.2, wz: 83.3, rot: 0,  y: -4.4, nivel: -1, bloco: 'B' }, // pág. 3 (oficinas)
  C1: { s: 0.0558, ax: 185, ay: 175, wx: 26,    wz: 43.3, rot: 0,  y: -4.4, nivel: -1, bloco: 'C' }, // pág. 4 (quadra)
  C0: { s: 0.0558, ax: 158, ay: 97,  wx: 26,    wz: 43.3, rot: 0,  y: 0,    nivel: 0,  bloco: 'C' }, // pág. 5
  D0: { s: 0.063,  ax: 815, ay: 203, wx: 87.6,  wz: 47.8, rot: 0,  y: 0,    nivel: 0,  bloco: 'D' }, // pág. 6 (direita)
  D1: { s: 0.063,  ax: 115, ay: 203, wx: 87.6,  wz: 47.8, rot: 0,  y: -4.4, nivel: -1, bloco: 'D' }, // pág. 6 (esquerda)
  E0: { s: 0.055,  ax: 160, ay: 615, wx: 125.5, wz: 52,   rot: 90, y: 0,    nivel: 0,  bloco: 'E' }, // pág. 7 (girada)
};

// Terreno (pág. 1, implantação), em metros
export const LOTE = [[5.2, 101.4], [41.6, 0.65], [57.9, 0.65], [158.6, 57.9], [158.6, 101.4]];
export const CALCADA = [0, 101, 160, 104.6];
export const ENTRADA = { x: 105, z: 103.2, nivel: 0, nome: 'Portão principal (Rua Xingu)' };

// Relevo do terreno (metros do mundo). O lote cai uns 4,5 m da Rua Xingu para os fundos.
// platos: chão plano na altura y dentro do polígono. rampas: a altura varia ao longo do
// eixo ('x' ou 'z'), de [coord, y] até [coord, y]; anda: false = barranco (não dá para andar).
// Quem vem depois vale mais. Fora de tudo, o chão fica em y 0.
export const TERRENO = {
  platos: [
    { nome: 'Pátio de baixo', y: -4.4,
      pol: [[25.8, 44.4], [41.6, 0.65], [57.9, 0.65], [134.9, 44.4], [126.3, 44.4], [126.3, 61], [127.4, 61], [127.4, 80.1], [73.7, 80.1], [73.7, 44.4]] },
  ],
  rampas: [
    { nome: 'Rampa da Rua Emílio Denegri', eixo: 'x', de: [158.6, -1.2], ate: [132, -4.4], anda: true,
      pol: [[126.3, 44.4], [134.9, 44.4], [158.6, 57.9], [158.6, 62], [144.9, 62], [144.9, 57], [135.1, 57], [135.1, 52.5], [126.3, 52.5]] },
    { nome: 'Lateral do auditório', eixo: 'z', de: [101.4, 0], ate: [62, -1.2], anda: true,
      pol: [[144.9, 62], [158.6, 62], [158.6, 101.4], [144.9, 101.4]] },
    { nome: 'Barranco do ginásio', eixo: 'z', de: [80, 0], ate: [44.4, -4.4], anda: false,
      pol: [[12.9, 80], [27.2, 80], [27.2, 44.4], [25.8, 44.4]] },
  ],
};

// Tipos de ambiente: cor do piso e comportamento
export const TIPOS = {
  aula:        { cor: '#F6D776', rotulo: 'Sala de aula' },
  lab:         { cor: '#8EC5FF', rotulo: 'Laboratório / oficina' },
  adm:         { cor: '#D9D2F5', rotulo: 'Administração' },
  atendimento: { cor: '#B9A6FF', rotulo: 'Atendimento' },
  saude:       { cor: '#F7B7C3', rotulo: 'Saúde' },
  banheiro:    { cor: '#9FE2D6', rotulo: 'Banheiro' },
  comida:      { cor: '#FFB38A', rotulo: 'Alimentação' },
  quadra:      { cor: '#D9A066', rotulo: 'Esporte', aberto: true },
  arquibancada:{ cor: '#B8C1D1', rotulo: 'Esporte', aberto: true, oculto: true },
  vestiario:   { cor: '#A9DCEB', rotulo: 'Vestiário' },
  biblioteca:  { cor: '#A8E6A1', rotulo: 'Biblioteca' },
  auditorio:   { cor: '#CDA8EC', rotulo: 'Auditório' },
  servico:     { cor: '#D2CCC0', rotulo: 'Serviço' },
  circulacao:  { cor: '#F1ECE2', rotulo: 'Circulação', aberto: true, oculto: true },
  galeria:     { cor: '#E4DED0', rotulo: 'Circulação', aberto: true, externo: true, oculto: true },
  escada:      { cor: '#BDB3A2', rotulo: 'Escada', aberto: true, oculto: true },
  saida:       { cor: '#CFE8D5', rotulo: 'Porta para fora', aberto: true, oculto: true },
  vazio:       { cor: '#6F7D96', rotulo: 'Vão', oculto: true },
};

// ---------------------------------------------------------------------
// SALAS — a ordem importa: quem vem depois "pinta por cima".
// ---------------------------------------------------------------------
export const SALAS = [
  // ===== Blocos A e B — térreo (folha AB) =====
  { id: 'b-hall-educacao', nome: 'Hall Educação', tipo: 'circulacao', listar: true, folha: 'AB', bloco: 'B', r: [[318, 366, 575, 461], [318, 461, 399, 497]], apelidos: ['hall', 'entrada educação'] },
  { id: 'b-circ-oeste', tipo: 'galeria', folha: 'AB', bloco: 'B', r: [[280, 366, 318, 480]] },
  { id: 'b-hall-escada', nome: 'Hall da Escada', tipo: 'circulacao', folha: 'AB', bloco: 'B', r: [[500, 316, 682, 366]] },
  { id: 'b-circ-norte', tipo: 'circulacao', folha: 'AB', bloco: 'B', r: [[680, 151, 719, 316], [719, 218, 948, 256]] },
  { id: 'b-passagem-d', nome: 'Corredor Bloco B ↔ Bloco D', tipo: 'circulacao', folha: 'AB', bloco: 'B', r: [[680, 110, 719, 151]], apelidos: ['passagem', 'ligação bloco d'] },
  { id: 'b-circ-robotica', tipo: 'circulacao', folha: 'AB', bloco: 'B', r: [[375, 290, 410, 366]] },
  { id: 'a-recepcao-saude', nome: 'Recepção Saúde', tipo: 'circulacao', listar: true, folha: 'AB', bloco: 'A', r: [[531, 474, 737, 640], [531, 461, 575, 474]], apelidos: ['entrada principal', 'recepção'] },
  { id: 'a-circ-adm', tipo: 'circulacao', folha: 'AB', bloco: 'A', r: [[382, 497, 412, 627], [382, 558, 542, 597], [495, 539, 531, 558]] },
  { id: 'a-circ-saude', tipo: 'circulacao', folha: 'AB', bloco: 'A', r: [[737, 558, 942, 604], [870, 539, 1016, 558], [919, 604, 951, 688]] },

  { id: 'b-sala-aula', nome: 'Sala de Aula (Bloco B)', tipo: 'aula', folha: 'AB', bloco: 'B', r: [[195, 151, 397, 290]], apelidos: ['sala b'] },
  { id: 'b-robotica', nome: 'Robótica', tipo: 'lab', folha: 'AB', bloco: 'B', r: [[195, 290, 375, 366]], apelidos: ['robo', 'laboratório de robótica', 'arduino'] },
  { id: 'b-tecnicos', nome: 'Sala dos Técnicos', tipo: 'adm', folha: 'AB', bloco: 'B', r: [[410, 151, 526, 316]], apelidos: ['técnicos', 'instrutores'] },
  { id: 'b-prof', nome: 'Sala dos Professores', tipo: 'adm', folha: 'AB', bloco: 'B', r: [[526, 151, 603, 316]], apelidos: ['prof', 'professores'] },
  { id: 'b-pedag', nome: 'Pedagógico', tipo: 'adm', folha: 'AB', bloco: 'B', r: [[603, 151, 680, 316]], apelidos: ['coordenação pedagógica', 'pedagogia', 'orientação'] },
  { id: 'b-ti1', nome: 'Sala de TI 1', tipo: 'adm', folha: 'AB', bloco: 'B', r: [[410, 316, 462, 366]], apelidos: ['ti', 'informática', 'suporte'] },
  { id: 'b-ti2', nome: 'Sala de TI 2', tipo: 'adm', folha: 'AB', bloco: 'B', r: [[462, 316, 500, 366]], apelidos: ['ti', 'informática', 'suporte'] },
  { id: 'b-atendimento', nome: 'Atendimento ao Aluno', tipo: 'atendimento', folha: 'AB', bloco: 'B', r: [[719, 151, 776, 218]], apelidos: ['secretaria', 'atendimento', 'matrícula', 'documentos', 'carteirinha', 'declaração'] },
  { id: 'b-laboratorio', nome: 'Laboratório (Bloco B)', tipo: 'lab', folha: 'AB', bloco: 'B', r: [[776, 151, 948, 218]], apelidos: ['lab', 'laboratório'] },
  { id: 'b-biblioteca', nome: 'Biblioteca', tipo: 'biblioteca', folha: 'AB', bloco: 'B', r: [[719, 256, 948, 365]], apelidos: ['livros', 'estudar', 'leitura'] },
  { id: 'b-escada', nome: 'Escada do Bloco B', tipo: 'escada', folha: 'AB', bloco: 'B', r: [[575, 370, 682, 474]] },
  { id: 'b-reunioes', nome: 'Sala de Reuniões (Bloco B)', tipo: 'adm', folha: 'AB', bloco: 'B', r: [[682, 364, 737, 479]], apelidos: ['reunião'] },

  { id: 'a-recepcao-unidade', nome: 'Recepção da Unidade', tipo: 'atendimento', folha: 'AB', bloco: 'A', r: [[316, 497, 382, 525]], apelidos: ['portaria', 'recepção', 'informações'] },
  { id: 'a-copa', nome: 'Copa', tipo: 'comida', folha: 'AB', bloco: 'A', r: [[316, 525, 382, 588]] },
  { id: 'a-reunioes', nome: 'Sala de Reuniões (Bloco A)', tipo: 'adm', folha: 'AB', bloco: 'A', r: [[316, 588, 382, 627]], apelidos: ['reunião'] },
  { id: 'a-apoio', nome: 'Administrativo e Financeiro', tipo: 'adm', folha: 'AB', bloco: 'A', r: [[316, 627, 497, 688], [412, 597, 497, 627]], apelidos: ['financeiro', 'compras', 'apoio e suporte', 'administração'] },
  { id: 'a-pcd3', nome: 'Banheiro PCD 3', tipo: 'banheiro', folha: 'AB', bloco: 'A', r: [[399, 462, 448, 497]], apelidos: ['acessível', 'wc'] },
  { id: 'a-pcd2', nome: 'Banheiro PCD 2', tipo: 'banheiro', folha: 'AB', bloco: 'A', r: [[448, 462, 495, 497]], apelidos: ['acessível', 'wc'] },
  { id: 'a-pcd1', nome: 'Banheiro PCD 1', tipo: 'banheiro', folha: 'AB', bloco: 'A', r: [[495, 462, 531, 497]], apelidos: ['acessível', 'wc'] },
  { id: 'a-is-fem', nome: 'Banheiro Feminino (Bloco A)', tipo: 'banheiro', folha: 'AB', bloco: 'A', r: [[412, 497, 452, 558]], apelidos: ['wc', 'feminino'] },
  { id: 'a-is-masc', nome: 'Banheiro Masculino (Bloco A)', tipo: 'banheiro', folha: 'AB', bloco: 'A', r: [[452, 497, 495, 558]], apelidos: ['wc', 'masculino'] },
  { id: 'a-almox', nome: 'Almoxarifado', tipo: 'servico', folha: 'AB', bloco: 'A', r: [[495, 497, 531, 539]] },
  { id: 'a-gerencia', nome: 'Gerência', tipo: 'adm', folha: 'AB', bloco: 'A', r: [[497, 597, 542, 688]], apelidos: ['diretor', 'diretoria', 'gerente'] },
  { id: 'a-iel', nome: 'IEL + PJ Saúde', tipo: 'adm', folha: 'AB', bloco: 'A', r: [[542, 578, 592, 688]], apelidos: ['iel', 'estágio'] },
  { id: 'a-coord-saude', nome: 'Coordenação Saúde', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[592, 623, 657, 688]] },
  { id: 'a-tecnicos-saude', nome: 'Sala dos Técnicos (Saúde)', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[737, 479, 870, 558]] },
  { id: 'a-is-masc-saude', nome: 'Banheiro Masculino (Saúde)', tipo: 'banheiro', folha: 'AB', bloco: 'A', r: [[870, 462, 904, 539]], apelidos: ['wc', 'masculino'] },
  { id: 'a-is-fem-saude', nome: 'Banheiro Feminino (Saúde)', tipo: 'banheiro', folha: 'AB', bloco: 'A', r: [[904, 462, 935, 539]], apelidos: ['wc', 'feminino'] },
  { id: 'a-utilidades', nome: 'Utilidades', tipo: 'servico', folha: 'AB', bloco: 'A', r: [[935, 462, 966, 539]] },
  { id: 'a-vacina', nome: 'Sala de Vacina', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[966, 479, 1016, 539]] },
  { id: 'a-coleta', nome: 'Sala de Coleta', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[942, 558, 1016, 604]], apelidos: ['exame'] },
  { id: 'a-audiometria', nome: 'Audiometria', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[951, 604, 1016, 649]] },
  { id: 'a-arquivo', nome: 'Arquivo Saúde', tipo: 'servico', folha: 'AB', bloco: 'A', r: [[951, 649, 1016, 688]] },
  { id: 'a-consulta', nome: 'Consulta Médica', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[737, 604, 788, 688]], apelidos: ['médico', 'enfermaria'] },
  { id: 'a-acuidade', nome: 'Acuidade Visual / Triagem', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[788, 604, 838, 688]], apelidos: ['triagem'] },
  { id: 'a-eeg', nome: 'EEG / ECG', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[838, 604, 878, 688]] },
  { id: 'a-espiro', nome: 'Espirometria', tipo: 'saude', folha: 'AB', bloco: 'A', r: [[878, 604, 919, 688]] },

  // ===== Bloco B — piso das oficinas (folha B1) =====
  { id: 'b1-circ-a', tipo: 'circulacao', folha: 'B1', r: [[475, 315, 965, 418], [420, 285, 505, 320], [965, 355, 1195, 385]] },
  { id: 'b1-circ-n', tipo: 'circulacao', folha: 'B1', r: [[610, 147, 650, 315]] },
  { id: 'b1-circ-b', tipo: 'circulacao', folha: 'B1', r: [[562, 418, 628, 478]] },
  { id: 'b1-circ-e', tipo: 'circulacao', folha: 'B1', r: [[1015, 385, 1085, 490]] },
  { id: 'b1-escada', nome: 'Escada do Bloco B (oficinas)', tipo: 'escada', folha: 'B1', r: [[628, 418, 780, 560]] },
  { id: 'b1-eletrica-ind', nome: 'Elétrica Industrial', tipo: 'lab', folha: 'B1', r: [[50, 147, 505, 285], [50, 285, 205, 418]], apelidos: ['elétrica', 'eletricista', 'oficina'] },
  { id: 'b1-eletrica-predial', nome: 'Elétrica Predial', tipo: 'lab', folha: 'B1', r: [[205, 285, 420, 418]], apelidos: ['elétrica', 'instalações'] },
  { id: 'b1-sala-1', nome: 'Sala de Aula (Oficinas 1)', tipo: 'aula', folha: 'B1', r: [[505, 147, 610, 315]] },
  { id: 'b1-sala-2', nome: 'Sala de Aula (Oficinas 2)', tipo: 'aula', folha: 'B1', r: [[255, 418, 562, 552]] },
  { id: 'b1-dep-1', nome: 'Depósito (Oficinas)', tipo: 'servico', folha: 'B1', r: [[420, 320, 475, 418]] },
  { id: 'b1-dep-2', nome: 'Depósito (Oficinas 2)', tipo: 'servico', folha: 'B1', r: [[475, 355, 560, 418]] },
  { id: 'b1-dep-3', nome: 'Depósito (Escada)', tipo: 'servico', folha: 'B1', r: [[562, 478, 628, 552]] },
  { id: 'b1-mecanica', nome: 'Mecânica', tipo: 'lab', folha: 'B1', r: [[650, 147, 1110, 355]], apelidos: ['oficina mecânica', 'usinagem', 'torno', 'oficina'] },
  { id: 'b1-hidraulica', nome: 'Laboratório de Hidráulica', tipo: 'lab', folha: 'B1', r: [[1110, 147, 1195, 355]], apelidos: ['hidráulica', 'lab'] },
  { id: 'b1-dep-4', nome: 'Depósito (Mecânica)', tipo: 'servico', folha: 'B1', r: [[965, 385, 1015, 418], [1085, 385, 1185, 418]] },
  { id: 'b1-forca-1', nome: 'Casa de Força', tipo: 'servico', folha: 'B1', r: [[848, 418, 952, 548]] },
  { id: 'b1-bombas', nome: 'Casa de Bombas', tipo: 'servico', folha: 'B1', r: [[955, 418, 1015, 548]] },
  { id: 'b1-transformador', nome: 'Transformador', tipo: 'servico', folha: 'B1', r: [[1085, 418, 1185, 490]] },
  { id: 'b1-forca-2', nome: 'Casa de Força 2', tipo: 'servico', folha: 'B1', r: [[1015, 490, 1185, 548]] },

  // ===== Bloco C — quadra (folha C1, piso inferior) =====
  { id: 'c1-circ', tipo: 'circulacao', folha: 'C1', r: [[210, 195, 960, 740]] },
  // a arquibancada grande sobe da quadra até o térreo; os depósitos ficam embaixo dela, por dentro (confirmado pela turma)
  { id: 'c1-arq-n', nome: 'Arquibancada', tipo: 'arquibancada', folha: 'C1', r: [[250, 287, 920, 338]] },
  { id: 'c1-dep-6', nome: 'Depósito 06', tipo: 'servico', folha: 'C1', r: [[257, 232, 499, 287]] },
  { id: 'c1-dep-5', nome: 'Depósito 05', tipo: 'servico', folha: 'C1', r: [[499, 232, 547, 287]] },
  { id: 'c1-dep-4', nome: 'Depósito 04', tipo: 'servico', folha: 'C1', r: [[547, 232, 642, 287]] },
  { id: 'c1-dep-3', nome: 'Depósito 03', tipo: 'servico', folha: 'C1', r: [[642, 232, 739, 287]] },
  { id: 'c1-dep-2', nome: 'Depósito 02', tipo: 'servico', folha: 'C1', r: [[739, 232, 835, 287]] },
  { id: 'c1-dep-1', nome: 'Depósito 01', tipo: 'servico', folha: 'C1', r: [[835, 232, 920, 287]] },
  // lado sul: passarela 0,6 m acima da quadra (com rampa no oeste) e 2 degraus de banco atrás
  { id: 'c1-passarela-s', nome: 'Passarela Sul da Quadra', tipo: 'circulacao', folha: 'C1', y: -3.8, r: [[250, 690, 920, 712]] },
  { id: 'c1-arq-s', nome: 'Arquibancada (lado sul)', tipo: 'arquibancada', folha: 'C1', r: [[250, 712, 920, 740]] }, // vai até a parede sul (sem sobrar uma fresta andável atrás dos bancos)
  { id: 'c1-quadra', nome: 'Quadra Poliesportiva', tipo: 'quadra', folha: 'C1', r: [[302, 358, 875, 667]], apelidos: ['ginásio', 'quadra', 'educação física', 'esporte', 'futsal', 'vôlei'] },
  { id: 'c1-vest-m', nome: 'Vestiário Masculino', tipo: 'vestiario', folha: 'C1', r: [[960, 245, 1040, 385]], apelidos: ['banheiro', 'chuveiro'] },
  { id: 'c1-lazer-1', nome: 'Material de Lazer', tipo: 'servico', folha: 'C1', r: [[960, 385, 1040, 425]], apelidos: ['bola'] },
  { id: 'c1-circ-2', tipo: 'circulacao', folha: 'C1', r: [[960, 425, 1040, 450]] },
  { id: 'c1-lazer-2', nome: 'Material de Lazer 2', tipo: 'servico', folha: 'C1', r: [[960, 450, 1040, 485]] },
  { id: 'c1-vest-f', nome: 'Vestiário Feminino', tipo: 'vestiario', folha: 'C1', r: [[960, 485, 1040, 625]], apelidos: ['banheiro', 'chuveiro'] },
  { id: 'c1-circ-3', tipo: 'circulacao', folha: 'C1', r: [[960, 625, 1040, 706]] }, // patamar de baixo da escada da entrada
  { id: 'c1-escada', nome: 'Escada do Ginásio (quadra)', tipo: 'escada', folha: 'C1', r: [[922, 239, 958, 359]] }, // canto nordeste, sobe para a passarela
  { id: 'c1-escada-se', nome: 'Escada da Entrada do Ginásio', tipo: 'escada', folha: 'C1', r: [[960, 706, 1027, 828]] },
  { id: 'c1-escada-so', nome: 'Escada Oeste do Ginásio', tipo: 'escada', folha: 'C1', r: [[211, 598, 246, 740]] },

  // ===== Bloco C — térreo (folha C0) =====
  // o 1º retângulo é o saguão do sul (a placa "GINÁSIO DO SESI" usa ele); depois o hall da porta,
  // a ala de entrada, o corredor leste (em cima dos vestiários) e a passarela no alto da arquibancada
  { id: 'c0-circ', nome: 'Galeria do Ginásio', tipo: 'circulacao', listar: true, folha: 'C0', r: [[180, 662, 1000, 750], [860, 750, 1010, 790], [1000, 552, 1121, 790], [933, 105, 1000, 628], [180, 105, 933, 161]], apelidos: ['bloco c', 'entrada do ginásio'] },
  { id: 'c0-vazio', nome: 'Vão do ginásio', tipo: 'vazio', folha: 'C0', r: [[183, 161, 933, 662]] }, // o ginásio é aberto até o telhado (só a passarela do norte fica no térreo)
  { id: 'c0-escada', nome: 'Escada do Ginásio', tipo: 'escada', folha: 'C0', r: [[895, 161, 931, 281]] },
  { id: 'c0-escada-se', nome: 'Escada da Entrada do Ginásio', tipo: 'escada', folha: 'C0', r: [[933, 628, 1000, 750]] },
  { id: 'c0-escada-so', nome: 'Escada Oeste do Ginásio', tipo: 'escada', folha: 'C0', r: [[184, 520, 219, 662]] },

  // ===== Bloco D — térreo (folha D0) =====
  { id: 'd0-circ', tipo: 'circulacao', folha: 'D0', r: [[925, 318, 1140, 378], [925, 378, 960, 410], [1105, 378, 1140, 500]] },
  // numeração conferida pela turma: a Sala 1 fica a leste (perto da escada) e a 5 a oeste
  { id: 'd0-sala-1', nome: 'Sala de Aula 1 (Bloco D)', tipo: 'aula', folha: 'D0', r: [[1140, 318, 1250, 435]], apelidos: ['sala 1', 'd1'] },
  { id: 'd0-sala-2', nome: 'Sala de Aula 2 (Bloco D)', tipo: 'aula', folha: 'D0', r: [[1122, 203, 1250, 318]], apelidos: ['sala 2', 'd2'] },
  { id: 'd0-sala-3', nome: 'Sala de Aula 3 (Bloco D)', tipo: 'aula', folha: 'D0', r: [[942, 203, 1122, 335]], apelidos: ['sala 3', 'd3'] },
  { id: 'd0-sala-4', nome: 'Sala de Aula 4 (Bloco D)', tipo: 'aula', folha: 'D0', r: [[815, 203, 942, 318]], apelidos: ['sala 4', 'd4'] },
  { id: 'd0-sala-5', nome: 'Sala de Aula 5 (Bloco D)', tipo: 'aula', folha: 'D0', r: [[815, 318, 925, 435]], apelidos: ['sala 5', 'sala 05', 'd5'] },
  { id: 'd0-is-m', nome: 'Banheiro Masculino (Bloco D)', tipo: 'banheiro', folha: 'D0', r: [[960, 378, 1030, 435]], apelidos: ['wc', 'masculino'] },
  { id: 'd0-is-f', nome: 'Banheiro Feminino (Bloco D)', tipo: 'banheiro', folha: 'D0', r: [[1033, 378, 1105, 435]], apelidos: ['wc', 'feminino'] },
  { id: 'd0-dml', nome: 'DML (Bloco D)', tipo: 'servico', folha: 'D0', r: [[925, 410, 960, 435]] },
  { id: 'd0-escada', nome: 'Escada do Bloco D', tipo: 'escada', folha: 'D0', r: [[1140, 435, 1225, 500]] },

  // ===== Bloco D — subsolo (folha D1) =====
  { id: 'd1-circ', tipo: 'circulacao', folha: 'D1', r: [[200, 322, 335, 358], [290, 350, 440, 380], [405, 380, 440, 500], [355, 285, 375, 350]] },
  // na escola ela se chama "Espaço de Convivência" (placa do Bloco B2): mesas e cadeiras brancas,
  // mesas de pingue-pongue, balcão azul e parede de vidro para o pátio do leste (fotos de 2026; móveis ainda não refeitos)
  { id: 'd1-praca', nome: 'Espaço de Convivência', tipo: 'comida', aberto: true, folha: 'D1', r: [[415, 200, 555, 435], [375, 290, 415, 350]], apelidos: ['praça de alimentação', 'convivência', 'bloco b2', 'pingue-pongue', 'ping-pong', 'cantina', 'lanche', 'refeitório', 'intervalo', 'comida', 'almoço', 'recreio'] },
  // porta aberta da lanchonete para fora (o terreno desce: a lanchonete fica no nível do auditório)
  { id: 'd1-saida', nome: 'Porta da Lanchonete', tipo: 'saida', folha: 'D1', r: [[533, 290, 555, 340]] },
  // o subsolo continua a contagem do térreo: 6 perto da cozinha, 7 no canto e 8 do lado de baixo
  { id: 'd1-sala-6', nome: 'Sala de Aula 6 (subsolo D)', tipo: 'aula', folha: 'D1', r: [[228, 203, 335, 322]], apelidos: ['sala 6', 'sala 06', 'd6'] },
  { id: 'd1-sala-7', nome: 'Sala de Aula 7 (subsolo D)', tipo: 'aula', folha: 'D1', r: [[120, 203, 228, 322]], apelidos: ['sala 7', 'sala 07', 'd7'] },
  // a placa do Bloco B2 lista: Espaço de Convivência, Laboratório de Eletrônica, Sala 06, Sala 07 e Banheiros
  // (não tem "Sala 08"): por isso a 3ª sala virou o laboratório. CONFERIR com a turma qual sala é qual.
  { id: 'd1-sala-8', nome: 'Laboratório de Eletrônica', tipo: 'lab', folha: 'D1', r: [[120, 358, 290, 435]], apelidos: ['eletrônica', 'lab', 'bloco b2', 'sala 8', 'sala 08', 'd8'] },
  { id: 'd1-dep', nome: 'Depósito (subsolo D)', tipo: 'servico', folha: 'D1', r: [[120, 322, 200, 358]] },
  { id: 'd1-preparo', nome: 'Preparo', tipo: 'comida', folha: 'D1', r: [[335, 203, 375, 250]] },
  { id: 'd1-cozinha', nome: 'Cozinha', tipo: 'comida', folha: 'D1', r: [[335, 250, 375, 290]] },
  { id: 'd1-dep-2', nome: 'Depósito da Cozinha', tipo: 'servico', folha: 'D1', r: [[335, 290, 355, 350]] },
  { id: 'd1-bar', nome: 'Lanchonete', tipo: 'comida', folha: 'D1', r: [[375, 203, 415, 290]], apelidos: ['bar', 'cantina', 'lanche'] },
  { id: 'd1-ban-m', nome: 'Banheiro Masculino (subsolo D)', tipo: 'banheiro', folha: 'D1', r: [[290, 380, 335, 435]], apelidos: ['wc', 'masculino'] },
  { id: 'd1-ban-pcd', nome: 'Banheiro PCD (subsolo D)', tipo: 'banheiro', folha: 'D1', r: [[335, 380, 365, 435]], apelidos: ['wc', 'acessível'] },
  { id: 'd1-ban-f', nome: 'Banheiro Feminino (subsolo D)', tipo: 'banheiro', folha: 'D1', r: [[365, 380, 405, 435]], apelidos: ['wc', 'feminino'] },
  { id: 'd1-escada', nome: 'Escada do Bloco D (subsolo)', tipo: 'escada', folha: 'D1', r: [[440, 435, 525, 500]] },

  // ===== Bloco E — auditório (folha E0) =====
  { id: 'e0-foyer', nome: 'Foyer do Auditório', tipo: 'circulacao', listar: true, folha: 'E0', r: [[700, 262, 850, 530]], apelidos: ['entrada auditório'] },
  { id: 'e0-galeria', tipo: 'circulacao', folha: 'E0', r: [[850, 325, 1000, 420]] },
  // galeria coberta: escada externa que desce do térreo (sul) até o pátio de baixo (norte)
  { id: 'e0-galeria-coberta', nome: 'Galeria Coberta', tipo: 'galeria', folha: 'E0', r: [[464, 530, 690, 580]] },
  { id: 'e0-galeria-baixa', nome: 'Galeria Coberta (pátio de baixo)', tipo: 'galeria', folha: 'E0', y: -4.4, r: [[300, 530, 464, 580]] },
  { id: 'e0-auditorio', nome: 'Auditório', tipo: 'auditorio', grupo: 'aud', aberto: true, folha: 'E0', r: [[360, 262, 700, 530]], apelidos: ['palestra', 'teatro', 'evento', 'formatura'] },
  { id: 'e0-palco', nome: 'Palco', tipo: 'auditorio', grupo: 'aud', aberto: true, folha: 'E0', r: [[250, 262, 360, 530]] },
  { id: 'e0-cam-circ', tipo: 'circulacao', folha: 'E0', r: [[230, 490, 295, 545], [230, 545, 262, 600]] },
  { id: 'e0-is-f', nome: 'Banheiro Feminino (Auditório)', tipo: 'banheiro', folha: 'E0', r: [[625, 295, 700, 350]], apelidos: ['wc', 'feminino'] },
  { id: 'e0-som', nome: 'Som e Imagem', tipo: 'servico', folha: 'E0', r: [[625, 355, 700, 420]] },
  { id: 'e0-is-m', nome: 'Banheiro Masculino (Auditório)', tipo: 'banheiro', folha: 'E0', r: [[625, 420, 700, 500]], apelidos: ['wc', 'masculino'] },
  { id: 'e0-coord-1', nome: 'Coordenador (Bloco E)', tipo: 'adm', folha: 'E0', r: [[850, 262, 905, 325]], apelidos: ['coordenação'] },
  { id: 'e0-coord-2', nome: 'Coordenador 2 (Bloco E)', tipo: 'adm', folha: 'E0', r: [[905, 262, 975, 325]], apelidos: ['coordenação'] },
  { id: 'e0-lavabo', nome: 'Lavabo (Bloco E)', tipo: 'banheiro', folha: 'E0', r: [[975, 290, 1000, 325]], apelidos: ['wc'] },
  { id: 'e0-reunioes', nome: 'Reuniões (Bloco E)', tipo: 'adm', folha: 'E0', r: [[800, 430, 880, 525]], apelidos: ['reunião'] },
  { id: 'e0-secretaria', nome: 'Secretaria (Bloco E)', tipo: 'atendimento', folha: 'E0', r: [[880, 420, 960, 495]], apelidos: ['secretaria'] },
  { id: 'e0-cam-m', nome: 'Camarim Masculino', tipo: 'servico', folha: 'E0', r: [[170, 440, 262, 490]] },
  { id: 'e0-is-m-cam', nome: 'Banheiro Masculino (Camarins)', tipo: 'banheiro', folha: 'E0', r: [[170, 490, 230, 545]], apelidos: ['wc'] },
  { id: 'e0-is-f-cam', nome: 'Banheiro Feminino (Camarins)', tipo: 'banheiro', folha: 'E0', r: [[170, 545, 230, 600]], apelidos: ['wc'] },
  { id: 'e0-cam-f', nome: 'Camarim Feminino', tipo: 'servico', folha: 'E0', r: [[262, 545, 295, 610]] },
];

// ---------------------------------------------------------------------
// PORTAS — [x, y] ou [x, y, largura_m] na folha. Abrem a parede ali.
// ---------------------------------------------------------------------
export const PORTAS = {
  AB: [
    [375, 310], [388, 290], [513, 316, 1.4], [595, 316], [665, 316], [436, 366], [481, 366],
    [719, 200, 1.8], [790, 218, 1.8], [770, 256, 2], [710, 479],
    [382, 511], [382, 556], [382, 607], [440, 597], [432, 558], [474, 558], [513, 539],
    [424, 462], [471, 462], [513, 462], [520, 597], [567, 578], [625, 623],
    [737, 520], [737, 580, 2], [887, 539], [920, 539], [950, 539], [990, 539], [942, 580],
    [951, 625], [951, 668], [762, 604], [812, 604], [858, 604], [898, 604],
    [700, 640, 3.2],
  ],
  B1: [
    [205, 350], [505, 270], [610, 290], [580, 315], [300, 418], [562, 440], [475, 335], [517, 355],
    [462, 285, 2], [420, 302, 1.5],
    [595, 478], [700, 355, 1.8], [930, 355, 1.8], [1110, 300], [1150, 355, 1.6], [965, 400], [990, 385], [1130, 385],
    [900, 418], [1015, 450], [1085, 455], [1050, 490],
    [630, 147], [1195, 370, 1.6], // portas para o pátio de baixo (norte e leste)
  ],
  C1: [[960, 382], [960, 410, 1.2], [960, 467], [960, 500], [378, 232], [523, 232], [594, 232], [690, 232], [787, 232], [877, 232]],
  C0: [[935, 790, 4], [1061, 790, 3.6]],
  D0: [[933, 318], [925, 350], [1030, 335], [1131, 318], [1140, 350], [995, 378], [1070, 378], [942, 410]],
  D1: [[214, 322], [245, 322], [200, 340], [270, 358], [375, 226], [375, 270], [355, 320], [365, 285], [415, 250], [395, 290], [312, 380], [350, 380], [385, 380],
    [422, 500], [555, 315, 2.6]], // para o pátio de baixo: embaixo da passarela (sul) e a porta de vidro da lanchonete (leste)
  E0: [
    [700, 278, 1.6], [700, 515, 1.6], [405, 530, 3], [700, 322], [700, 388], [700, 470],
    [878, 325], [940, 325], [987, 325], [830, 430], [920, 420],
    [248, 490, 1.6], [230, 515], [230, 572], [262, 578], [272, 490], [760, 530, 3.5],
  ],
};

// Escadas que ligam um andar ao outro (ids de SALAS)
export const ESCADAS = [
  // Cada escada de verdade tem "trechos" em metros do mundo:
  //   ['lance', x1, z1, x2, z2, sobe, yBaixo, yAlto]  sobe = para onde você olha ao SUBIR: 'N' (-z), 'S' (+z), 'L' (+x), 'O' (-x)
  //   ['patamar', x1, z1, x2, z2, y]
  // Opcionais: degraus (padrão: altura / 0,183), corrimao: false, rampa: true.
  // V1: Bloco B, em U: lance 1 na metade oeste sobe para o sul, patamar no sul, lance 2 na metade leste sobe para o norte
  { a: 'b-escada', b: 'b1-escada', nome: 'Escada do Bloco B', degraus: 24,
    trechos: [['lance', 100.3, 80.5, 103.1, 84.1, 'S', -4.4, -2.2], ['patamar', 100.3, 84.1, 106.1, 86.1, -2.2], ['lance', 103.3, 80.5, 106.1, 84.1, 'N', -2.2, 0]] },
  // ----- Ginásio (Bloco C): quadra em y -4,4, térreo em 0 (metros do mundo) -----
  // E2: canto nordeste, encostada na parede leste; sobe para o norte até a passarela do alto da arquibancada
  { a: 'c0-escada', b: 'c1-escada', nome: 'Escada do Ginásio', degraus: 24,
    trechos: [['lance', 67.12, 46.87, 69.13, 53.57, 'N', -4.4, 0]] },
  // E1: escada principal da entrada (sudeste); desce para o norte até o patamar ao lado da quadra
  { a: 'c0-escada-se', b: 'c1-escada-se', nome: 'Escada da Entrada do Ginásio', degraus: 24,
    trechos: [['lance', 69.25, 72.93, 72.98, 79.74, 'S', -4.4, 0], ['patamar', 69.25, 68.41, 73.71, 72.93, -4.4]] },
  // E3: escada oeste, 2 lances de 12 com patamar no meio; chega no saguão por uma abertura na parede sul
  { a: 'c0-escada-so', b: 'c1-escada-so', nome: 'Escada Oeste do Ginásio', degraus: 24,
    trechos: [['lance', 27.45, 66.9, 29.4, 70.27, 'S', -4.4, -2.2], ['patamar', 27.45, 70.27, 29.4, 71.47, -2.2], ['lance', 27.45, 71.47, 29.4, 74.83, 'S', -2.2, 0]] },
  // passarela sul (0,6 m acima da quadra): rampa no oeste e 3 degraus em cada passagem do gradil
  { a: 'c1-circ', b: 'c1-passarela-s', nome: 'Rampa da passarela', rampa: true, corrimao: false,
    trechos: [['lance', 29.63, 72.04, 37.03, 73.26, 'L', -4.4, -3.8]] },
  { a: 'c1-circ', b: 'c1-passarela-s', nome: 'Degraus da passarela (oeste)', degraus: 3, corrimao: false,
    trechos: [['lance', 39.9, 71.14, 41.1, 72.04, 'S', -4.4, -3.8]] },
  { a: 'c1-circ', b: 'c1-passarela-s', nome: 'Degraus da passarela (leste)', degraus: 3, corrimao: false,
    trechos: [['lance', 55.9, 71.14, 57.1, 72.04, 'S', -4.4, -3.8]] },
  { a: 'c1-circ', b: 'c1-passarela-s', nome: 'Degraus da passarela (canto)', degraus: 3, corrimao: false,
    trechos: [['lance', 67.01, 72.04, 67.9, 73.26, 'O', -4.4, -3.8]] },
  // V2: Bloco D, em U: lance 1 (metade sul) sobe para o leste, patamar no leste, lance 2 (metade norte) sobe para o oeste
  { a: 'd0-escada', b: 'd1-escada', nome: 'Escada do Bloco D', degraus: 24,
    trechos: [['lance', 108.1, 64.55, 111.6, 66.5, 'L', -4.4, -2.2], ['patamar', 111.6, 62.4, 113.4, 66.5, -2.2], ['lance', 108.1, 62.4, 111.6, 64.35, 'O', -2.2, 0]] },
  // V5: galeria coberta do auditório: desce para o norte até o pátio de baixo
  { a: 'e0-galeria-coberta', b: 'e0-galeria-baixa', nome: 'Escada da Galeria Coberta', degraus: 24,
    trechos: [['lance', 127.4, 75.6, 130.2, 79.2, 'S', -2.2, 0], ['patamar', 127.4, 72.0, 130.2, 75.6, -2.2], ['lance', 127.4, 68.7, 130.2, 72.0, 'S', -4.4, -2.2]] },
];
