// =====================================================================
//  VETERANOS — NPCs que dão conselhos pela escola
// ---------------------------------------------------------------------
//  ⚠ OS TEXTOS ABAIXO SÃO EXEMPLOS. Troquem pelos conselhos reais da
//  turma de vocês, que é esse o "legado".
//
//  sala:   id da sala em dados/planta.js (o NPC fica no centro dela)
//  ou x/z/nivel: posição exata em metros
//  cores:  camisa, calca, pele, cabelo
// =====================================================================

export const VETERANOS = [
  {
    id: 'portao', nome: 'Rafa', papel: 'Veterano · Mecatrônica',
    x: 103.2, z: 100.3, nivel: 0,
    cores: { camisa: '#D35400', calca: '#24314F', pele: '#C68B59', cabelo: '#1B1B1B' },
    falas: [
      'E aí! Bem-vindo ao SENAI. Sou da turma que montou este guia pra você.',
      'Quer ir pra algum lugar? Toca em "Para onde?" e o Guia te leva até lá.',
      'No primeiro dia, chega uns 15 minutos antes. Dá tempo de achar a sala sem correria.',
    ],
  },
  {
    id: 'hall', nome: 'Bia', papel: 'Veterana · Administração',
    sala: 'b-hall-educacao', dx: -2, dz: 0,
    cores: { camisa: '#E0457B', calca: '#2B2B45', pele: '#8D5524', cabelo: '#3B2219' },
    falas: [
      'Este é o Hall Educação, o coração do Bloco B.',
      'Dúvida com documento, carteirinha ou declaração? Procura o Atendimento ao Aluno, no fim do corredor norte.',
      'Anota o nome dos seus instrutores na primeira semana. Ajuda demais.',
    ],
  },
  {
    id: 'biblioteca', nome: 'Duda', papel: 'Veterana · Desenvolvimento de Sistemas',
    sala: 'b-biblioteca', dx: -3, dz: 1,
    cores: { camisa: '#2BAE66', calca: '#3A3A3A', pele: '#F1C27D', cabelo: '#B5651D' },
    falas: [
      'A biblioteca é ótima pra estudar no intervalo. Mas fala baixo, hein!',
      'Os livros técnicos daqui salvam qualquer véspera de prova.',
    ],
  },
  {
    id: 'praca', nome: 'Léo', papel: 'Veterano · Eletrotécnica',
    sala: 'd1-praca', dx: 0, dz: 1,
    cores: { camisa: '#F2A007', calca: '#1F2A44', pele: '#E0AC69', cabelo: '#2A1A10' },
    falas: [
      'Aqui é o Espaço de Convivência. No intervalo a galera toda se encontra aqui (tem até pingue-pongue).',
      'Traz uma garrafinha de água. Oficina esquenta!',
    ],
  },
  {
    id: 'mecanica', nome: 'Gui', papel: 'Veterano · Mecânica',
    sala: 'b1-mecanica', dx: -4, dz: 2,
    cores: { camisa: '#5B6B7F', calca: '#1E2B3C', pele: '#D9A066', cabelo: '#111111' },
    falas: [
      'Na oficina, EPI não é opcional: óculos, botina e tudo o que o instrutor pedir.',
      'Nunca liga uma máquina sem o instrutor autorizar. Na dúvida, pergunta!',
    ],
  },
  {
    id: 'quadra', nome: 'Nina', papel: 'Veterana · Logística',
    sala: 'c1-quadra', dx: 6, dz: 0,
    cores: { camisa: '#8E44AD', calca: '#22223B', pele: '#FFDBAC', cabelo: '#E6BE8A' },
    falas: [
      'A quadra fica no piso inferior do Bloco C. Os vestiários ficam do lado leste.',
      'Fazer amigos de outros cursos é uma das melhores partes daqui. Puxa conversa!',
    ],
  },
  {
    id: 'auditorio', nome: 'Caio', papel: 'Veterano · Química',
    sala: 'e0-foyer', dx: 0, dz: 0,
    cores: { camisa: '#C0392B', calca: '#2C3E50', pele: '#A1665E', cabelo: '#0D0D0D' },
    falas: [
      'No Auditório rolam palestras, eventos e a recepção dos novos alunos.',
      'Fica de olho nos avisos. Muita oportunidade de estágio aparece em palestra.',
    ],
  },
  {
    id: 'robotica', nome: 'Mari', papel: 'Veterana · Robótica',
    sala: 'b-robotica', dx: 0, dz: 0,
    cores: { camisa: '#16A3B5', calca: '#26303F', pele: '#C68642', cabelo: '#4A2C1A' },
    falas: [
      'Curte robótica? Pergunta aos instrutores sobre projetos e competições.',
      'Errar faz parte. O primeiro robô de todo mundo anda torto!',
    ],
  },
];
