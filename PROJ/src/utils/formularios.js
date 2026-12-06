// Máscaras e validações usadas nos formulários de cadastro.

export const somenteNumeros = (texto = '') => texto.replace(/\D/g, '');

// 42999998888 -> (42) 99999-8888
export function formatarTelefone(texto) {
  const d = somenteNumeros(texto).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

// 10 ou 11 números, DDD válido e, com 11 números, celular começando em 9
export function telefoneValido(texto) {
  const d = somenteNumeros(texto);
  if (d.length !== 10 && d.length !== 11) return false;
  if (Number(d.slice(0, 2)) < 11) return false;
  if (d.length === 11 && d[2] !== '9') return false;
  return true;
}

// 25121950 -> 25/12/1950
export function formatarData(texto) {
  const d = somenteNumeros(texto).slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

// 'DD/MM/AAAA' de uma data que existe de verdade (não aceita 31/02). Devolve a data ou null.
function dataReal(texto) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (!m) return null;
  const [dia, mes, ano] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(ano, mes - 1, dia);
  const confere = data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
  return confere ? data : null;
}

// Data de nascimento: real, a partir de 1900 e que não seja no futuro
export function dataValida(texto, hoje = new Date()) {
  const data = dataReal(texto);
  return !!data && data.getFullYear() >= 1900 && data <= hoje;
}

// Data de compromisso: real e de hoje em diante
export function dataNaoPassada(texto, hoje = new Date()) {
  const data = dataReal(texto);
  return !!data && data >= new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
}

// 1430 -> 14:30
export function formatarHora(texto) {
  const d = somenteNumeros(texto).slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}:${d.slice(2)}`;
}

export const horaValida = (texto) => /^([01]\d|2[0-3]):[0-5]\d$/.test(texto);

// Data do celular -> '2026-12-01' (o dia local, não o de UTC)
export const isoDoDia = (data) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;

// 25/12/1950 -> 1950-12-25 (o formato que o MySQL espera na coluna DATE)
export function dataParaISO(texto) {
  const [dia, mes, ano] = texto.split('/');
  return `${ano}-${mes}-${dia}`;
}

export function emailValido(texto = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(texto.trim());
}

// Pelo menos nome e sobrenome
export function nomeCompletoValido(texto = '') {
  const partes = texto.trim().split(/\s+/).filter(Boolean);
  return partes.length >= 2 && texto.trim().length >= 5;
}

export const senhaValida = (texto = '') => texto.length >= 6;

// ---------- Partes comuns aos dois cadastros (usuário e familiar) ----------

// Mensagens de erro dos campos nome, telefone, e-mail e senha ({} se estiver tudo certo)
export function validarDadosBasicos({ nome, telefone, email, senha }) {
  const erros = {};
  if (!nomeCompletoValido(nome)) erros.nome = 'Digite seu nome e sobrenome.';
  if (!telefoneValido(telefone)) erros.telefone = 'Digite o telefone com DDD. Ex.: (42) 99999-8888';
  if (email.trim() && !emailValido(email)) erros.email = 'Esse e-mail não parece certo. Confira.';
  if (!senhaValida(senha)) erros.senha = 'A senha precisa ter pelo menos 6 caracteres.';
  return erros;
}

// Os mesmos campos já limpos, no formato que o servidor espera
export function montarDadosBasicos({ nome, telefone, email, senha }) {
  const emailLimpo = email.trim().toLowerCase();
  return {
    nome: nome.trim(),
    telefone: somenteNumeros(telefone),
    email: emailLimpo || null,
    senha,
  };
}

// ---------- Novo remédio ----------

// 7 -> '07'
export const doisDigitos = (n) => String(n).padStart(2, '0');

// Os horários do dia a partir da primeira dose e do intervalo (em horas), na ordem em que são tomados:
//   calcularHorarios(8, 0, 8)  -> ['08:00', '16:00', '00:00']
//   calcularHorarios(7, 30, 24) -> ['07:30']
export function calcularHorarios(hora, minuto, intervalo) {
  return Array.from(
    { length: 24 / intervalo },
    (_, i) => `${doisDigitos((hora + i * intervalo) % 24)}:${doisDigitos(minuto)}`
  );
}

// '16:00' -> 'tarde'
export function periodoDoDia(horario) {
  const h = Number(horario.slice(0, 2));
  if (h < 6) return 'madrugada';
  if (h < 12) return 'manhã';
  if (h < 18) return 'tarde';
  return 'noite';
}

// Último dia de um tratamento de `dias` dias que começa hoje (hoje conta como o 1º dia):
//   ultimoDia(7) em 03/12 -> data de 09/12.   'continuo' -> null (sem data para acabar)
export function ultimoDia(duracao, hoje = new Date()) {
  if (duracao === 'continuo') return null;
  return new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + duracao - 1);
}

// Mensagens de erro do formulário de remédio ({} se estiver tudo certo)
export function validarMedicamento({ nome, intervalo, duracao, todosOsDias, dias }) {
  const erros = {};
  if (nome.trim().length < 2) erros.nome = 'Digite o nome do remédio.';
  if (!intervalo) erros.intervalo = 'Escolha de quanto em quanto tempo, como na receita.';
  if (duracao === null) erros.duracao = 'Escolha por quanto tempo, como na receita.';
  else if (duracao !== 'continuo' && !(duracao >= 1 && duracao <= 365)) {
    erros.duracao = 'Digite quantos dias: de 1 a 365.';
  }
  if (!todosOsDias && dias.length === 0) erros.dias = 'Escolha pelo menos um dia.';
  return erros;
}

// Os dados no formato que o servidor espera (POST /medicamentos).
// O servidor só recebe a lista de horários: quem calcula é o app.
export function montarMedicamento({ nome, quantidade, hora, minuto, intervalo, duracao, todosOsDias, dias }) {
  const fim = ultimoDia(duracao);
  return {
    nome: nome.trim(),
    quantidade,
    horarios: calcularHorarios(Math.min(Number(hora) || 0, 23), Math.min(Number(minuto) || 0, 59), intervalo),
    dias: todosOsDias ? null : dias, // null = todos os dias; senão [0..6], 0 = domingo
    dataFim: fim && isoDoDia(fim), // null = uso contínuo
  };
}

// O CONTRÁRIO do montarMedicamento: pega um remédio salvo (GET /medicamentos/:id)
// e devolve os campos do formulário, para abrir a tela já preenchida na edição.
//   { nome, dose: '2 comprimidos', horarios: ['08:00', '20:00'], dias: null|[1,3], dataFim: null|'2026-12-20' }
export function formularioDoMedicamento({ nome, dose, horarios, dias, dataFim }, hoje = new Date()) {
  const quantidade = Math.min(10, Math.max(1, parseInt(dose, 10) || 1));

  // A "primeira dose do dia" é o primeiro horário a partir das 05:00
  // (ex.: 00:00, 08:00, 16:00 -> começa às 08:00, que é como a pessoa pensa)
  const ordenados = [...horarios].sort();
  const primeira = ordenados.find((h) => h >= '05:00') ?? ordenados[0] ?? '08:00';
  const [hora, minuto] = primeira.split(':');

  // De quanto em quanto tempo: 24 / quantidade de horários, se os horários forem
  // mesmo de N em N horas. Se não forem (cadastro antigo), a pessoa escolhe de novo.
  const tentativa = 24 / ordenados.length;
  const confere = (intervalo) =>
    calcularHorarios(Number(hora), Number(minuto), intervalo).sort().join() === ordenados.join();
  const intervalo = [4, 6, 8, 12, 24].includes(tentativa) && confere(tentativa) ? tentativa : null;

  // Por quanto tempo: quantos dias faltam até o fim, contando hoje
  let duracao = 'continuo';
  if (dataFim) {
    const [a, m, d] = dataFim.split('-').map(Number);
    const fim = new Date(a, m - 1, d);
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const restam = Math.round((fim - inicio) / 86400000) + 1;
    duracao = restam >= 1 ? Math.min(restam, 365) : null; // já acabou: escolhe de novo
  }

  return {
    nome,
    quantidade,
    hora,
    minuto,
    intervalo,
    duracao,
    todosOsDias: dias === null,
    dias: dias ?? [],
  };
}

// ---------- Novo compromisso (agenda) ----------

export function validarCompromisso({ titulo, data, hora }) {
  const erros = {};
  if (titulo.trim().length < 2) erros.titulo = 'Diga o que é. Ex.: Cardiologista';
  if (!dataNaoPassada(data)) erros.data = 'Digite uma data de hoje em diante. Ex.: 25/12/2026';
  if (!horaValida(hora)) erros.hora = 'Digite a hora. Ex.: 14:30';
  return erros;
}

export const montarCompromisso = ({ titulo, local, data, hora }) => ({
  titulo: titulo.trim(),
  local: local.trim() || null,
  data: dataParaISO(data),
  hora,
});


// ---------- Novo contato de apoio ----------

export function validarContato({ nome, telefone }) {
  const erros = {};
  if (nome.trim().length < 2) erros.nome = 'Digite o nome.';
  if (!telefoneValido(telefone)) erros.telefone = 'Digite o telefone com DDD. Ex.: (42) 99999-8888';
  return erros;
}

export const montarContato = ({ nome, telefone, relacao, emergencia }) => ({
  nome: nome.trim(),
  telefone: somenteNumeros(telefone),
  relacao: relacao.trim() || null,
  emergencia, // true = recebe o aviso do botão "Só avisar minha família"
});
