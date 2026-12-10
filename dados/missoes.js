// =====================================================================
//  CAÇA AO TESOURO — missões com QR Code
// ---------------------------------------------------------------------
//  1. Abra qrcodes.html (no site publicado) e imprima os cartões.
//  2. Cole cada QR Code na porta do local certo.
//  3. O aluno escaneia com a câmera do celular, o site abre e marca a missão.
//
//  "codigo" é o que vai dentro do QR. Se alguém espalhar os códigos, troque
//  por outros (letras e números, sem espaço) e reimprima.
// =====================================================================

export const MISSOES = [
  { id: 'biblioteca',  sala: 'b-biblioteca',   titulo: 'Ache a Biblioteca',              dica: 'Bloco B, no fim do corredor que sai do Hall Educação.', pontos: 100, codigo: 'PD-BIB-7Q2K' },
  { id: 'atendimento', sala: 'b-atendimento',  titulo: 'Encontre o Atendimento ao Aluno', dica: 'É aqui que se resolve documento e carteirinha.',        pontos: 150, codigo: 'PD-ATD-3M9X' },
  { id: 'praca',       sala: 'd1-praca',       titulo: 'Hora do intervalo!',              dica: 'Desça a escada do Bloco D.',                             pontos: 100, codigo: 'PD-PRA-8T4C' },
  { id: 'quadra',      sala: 'c1-quadra',      titulo: 'Visite a Quadra',                 dica: 'Piso inferior do Bloco C, o ginásio.',                   pontos: 100, codigo: 'PD-QUA-5W1N' },
  { id: 'auditorio',   sala: 'e0-auditorio',   titulo: 'Conheça o Auditório',             dica: 'Bloco E, o prédio curvo perto da Rua Emilio Denegri.',  pontos: 100, codigo: 'PD-AUD-2H6R' },
  { id: 'robotica',    sala: 'b-robotica',     titulo: 'Laboratório de Robótica',         dica: 'Bloco B, lado oeste.',                                   pontos: 150, codigo: 'PD-ROB-9F3D' },
  { id: 'mecanica',    sala: 'b1-mecanica',    titulo: 'Oficina de Mecânica',             dica: 'Desça a escada do Bloco B.',                             pontos: 150, codigo: 'PD-MEC-4J8P' },
  { id: 'sala5',       sala: 'd0-sala-5',      titulo: 'A famosa Sala 5',                 dica: 'Bloco D, térreo.',                                       pontos: 100, codigo: 'PD-S05-6V7L' },
];

export const PATENTES = [
  { min: 0,    nome: 'Calouro' },
  { min: 250,  nome: 'Explorador' },
  { min: 550,  nome: 'Desbravador' },
  { min: 950,  nome: 'Veterano honorário' },
];
