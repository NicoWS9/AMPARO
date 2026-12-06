// Respostas de "Como você está hoje?". Usado na tela do idoso e no painel da família.
// Os ids são os mesmos da tabela humores (veja HUMORES no server.js). tom = cor em TONS (humorStyles).
// frase: como aparece para o familiar
export const HUMORES = [
  { id: 'muito_bem', texto: 'Muito bem', frase: 'Está muito bem', icone: 'emoticon-excited-outline', tom: 'azul' },
  { id: 'bem', texto: 'Bem', frase: 'Está bem', icone: 'emoticon-happy-outline', tom: 'azul' },
  { id: 'mais_ou_menos', texto: 'Mais ou menos', frase: 'Está mais ou menos', icone: 'emoticon-neutral-outline', tom: 'amarelo' },
  { id: 'nao_estou_bem', texto: 'Não estou bem', frase: 'Não está bem', icone: 'emoticon-sad-outline', tom: 'amarelo' },
  { id: 'preciso_ajuda', texto: 'Preciso de ajuda', frase: 'Precisa de ajuda', icone: 'emoticon-cry-outline', tom: 'rosa' },
];
