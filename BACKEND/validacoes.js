// Regras de validação do cadastro.
// O servidor SEMPRE confere os dados de novo, mesmo que o app já tenha conferido:
// qualquer pessoa pode mandar um pedido direto para a API, sem passar pelo app.

export const PERFIS = ['usuario', 'familia'];
export const PARENTESCOS = ['Filho(a)', 'Neto(a)', 'Cônjuge', 'Irmão(ã)', 'Cuidador(a)', 'Outro'];

const somenteNumeros = (valor) => String(valor ?? '').replace(/\D/g, '');
const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

// 10 ou 11 números, DDD válido (11 a 99) e, com 11 números, celular começando em 9
function telefoneValido(digitos) {
  if (digitos.length !== 10 && digitos.length !== 11) return false;
  if (Number(digitos.slice(0, 2)) < 11) return false;
  if (digitos.length === 11 && digitos[2] !== '9') return false;
  return true;
}

function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// Data no formato AAAA-MM-DD que exista de verdade (não aceita 2025-02-30). Devolve a data ou null.
function dataReal(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof iso === 'string' ? iso : '');
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(ano, mes - 1, dia);
  const confere = data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
  return confere ? data : null;
}

// Data de nascimento: real, a partir de 1900 e que não seja no futuro
function dataValida(iso) {
  const data = dataReal(iso);
  return !!data && data.getFullYear() >= 1900 && data <= new Date();
}

const horaValida = (h) => typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);

// Recebe o corpo do pedido (o que o app mandou) e devolve:
//   campos - mensagens de erro por campo ({} se estiver tudo certo)
//   dados  - os valores já limpos, prontos para gravar
export function validarCadastro(corpo) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const campos = {};

  const perfil = texto(c.perfil);
  const nome = texto(c.nome);
  const telefone = somenteNumeros(c.telefone);
  const email = texto(c.email).toLowerCase();
  const senha = typeof c.senha === 'string' ? c.senha : '';
  const dataNascimento = texto(c.dataNascimento);
  const parentesco = texto(c.parentesco);
  const telefoneAcompanhado = somenteNumeros(c.telefoneAcompanhado);

  if (!PERFIS.includes(perfil)) campos.perfil = 'Perfil inválido.';

  if (nome.split(/\s+/).filter(Boolean).length < 2 || nome.length < 5) {
    campos.nome = 'Digite nome e sobrenome.';
  } else if (nome.length > 100) {
    campos.nome = 'O nome pode ter no máximo 100 caracteres.';
  }

  if (!telefoneValido(telefone)) campos.telefone = 'Digite o telefone com DDD.';

  if (email && (!emailValido(email) || email.length > 150)) campos.email = 'E-mail inválido.';

  if (senha.length < 6) {
    campos.senha = 'A senha precisa ter pelo menos 6 caracteres.';
  } else if (Buffer.byteLength(senha) > 72) {
    campos.senha = 'A senha pode ter no máximo 72 caracteres.'; // limite do bcrypt
  }

  let recebeAlertas = true;

  if (perfil === 'usuario' && !dataValida(dataNascimento)) {
    campos.dataNascimento = 'Informe uma data de nascimento válida (AAAA-MM-DD).';
  }

  if (perfil === 'familia') {
    if (!PARENTESCOS.includes(parentesco)) campos.parentesco = 'Escolha o parentesco.';

    if (!telefoneValido(telefoneAcompanhado)) {
      campos.telefoneAcompanhado = 'Digite o telefone da pessoa que você vai acompanhar.';
    } else if (telefoneAcompanhado === telefone) {
      campos.telefoneAcompanhado = 'Esse é o seu próprio número.';
    }

    if (c.recebeAlertas !== undefined) {
      if (typeof c.recebeAlertas === 'boolean') recebeAlertas = c.recebeAlertas;
      else campos.recebeAlertas = 'Valor inválido.';
    }
  }

  return {
    campos,
    dados: {
      perfil,
      nome,
      telefone,
      email: email || null,
      senha,
      dataNascimento: perfil === 'usuario' ? dataNascimento : null,
      parentesco,
      telefoneAcompanhado,
      recebeAlertas,
      // Código do SMS (só do familiar). Quem confere é o server.js, porque ele precisa
      // existir só no 2º passo: no 1º o familiar ainda está pedindo o código.
      codigo: somenteNumeros(c.codigo),
    },
  };
}

// Novo remédio. O app manda:
//   { nome, quantidade: 1..10, horarios: ['08:00', '21:00'], dias: null (todos) ou [0..6] (0 = domingo),
//     dataFim: null (uso contínuo) ou 'AAAA-MM-DD' (último dia do tratamento, calculado pelo app) }
// Devolve { campos, dados: { nome, dosagem: '2 comprimidos', horarios, diasSemana: '1,3' ou null, dataFim } }
export function validarMedicamento(corpo) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const campos = {};

  const nome = texto(c.nome);
  if (nome.length < 2) campos.nome = 'Digite o nome do remédio.';
  else if (nome.length > 100) campos.nome = 'O nome pode ter no máximo 100 caracteres.';

  const quantidade = c.quantidade;
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 10) {
    campos.quantidade = 'Escolha de 1 a 10 por vez.';
  }

  const horarios = Array.isArray(c.horarios) ? c.horarios : [];
  if (horarios.length === 0 || horarios.length > 12 || !horarios.every(horaValida)
      || new Set(horarios).size !== horarios.length) {
    campos.horarios = 'Adicione pelo menos um horário (sem repetir).';
  }

  let diasSemana = null;
  if (c.dias !== null && c.dias !== undefined) {
    const dias = Array.isArray(c.dias) ? c.dias : [];
    const diaValido = (d) => Number.isInteger(d) && d >= 0 && d <= 6;
    if (dias.length === 0 || !dias.every(diaValido) || new Set(dias).size !== dias.length) {
      campos.dias = 'Escolha pelo menos um dia.';
    } else {
      diasSemana = [...dias].sort().join(',');
    }
  }

  const dataFim = c.dataFim ?? null;
  if (dataFim !== null && !dataReal(dataFim)) campos.dataFim = 'Escolha por quanto tempo.';

  return {
    campos,
    dados: {
      nome,
      dosagem: `${quantidade} ${quantidade === 1 ? 'comprimido' : 'comprimidos'}`,
      horarios: [...horarios].sort(),
      diasSemana,
      dataFim,
    },
  };
}

// Novo compromisso. O app manda: { titulo, local (ou null), data: 'AAAA-MM-DD', hora: 'HH:MM' }
// "Não pode ser no passado" quem confere é o app, que sabe o dia de hoje da pessoa.
export function validarCompromisso(corpo) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const campos = {};

  const titulo = texto(c.titulo);
  const local = texto(c.local);
  const data = texto(c.data);
  const hora = texto(c.hora);

  if (titulo.length < 2) campos.titulo = 'Diga o que é o compromisso.';
  else if (titulo.length > 100) campos.titulo = 'Pode ter no máximo 100 caracteres.';
  if (local.length > 100) campos.local = 'Pode ter no máximo 100 caracteres.';
  if (!dataReal(data)) campos.data = 'Data inválida.';
  if (!horaValida(hora)) campos.hora = 'Hora inválida.';

  return { campos, dados: { titulo, local: local || null, data, hora } };
}

// Para o GET /agenda: o primeiro dia da semana que o app quer ver ('AAAA-MM-DD')
export const dataDaAgendaValida = (iso) => !!dataReal(iso);

// Novo contato de apoio. O app manda:
//   { nome, telefone (só números ou com máscara), relacao (opcional), emergencia (true/false, opcional) }
export function validarContato(corpo) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const campos = {};

  const nome = texto(c.nome);
  const telefone = somenteNumeros(c.telefone);
  const relacao = texto(c.relacao);

  if (nome.length < 2) campos.nome = 'Digite o nome.';
  else if (nome.length > 100) campos.nome = 'O nome pode ter no máximo 100 caracteres.';
  if (!telefoneValido(telefone)) campos.telefone = 'Digite o telefone com DDD.';
  if (relacao.length > 50) campos.relacao = 'Pode ter no máximo 50 caracteres.';
  if (c.emergencia !== undefined && typeof c.emergencia !== 'boolean') campos.emergencia = 'Valor inválido.';

  return { campos, dados: { nome, telefone, relacao: relacao || null, emergencia: c.emergencia === true } };
}

// Login: a pessoa pode entrar com o TELEFONE (obrigatório no cadastro) ou com o E-MAIL.
// Devolve:
//   campos - mensagens de erro por campo ({} se estiver tudo certo)
//   dados  - { login, senha }, com o login já limpo:
//            e-mail em minúsculas, ou telefone só com números
export function validarLogin(corpo) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const campos = {};

  const digitado = texto(c.login);
  const senha = typeof c.senha === 'string' ? c.senha : '';

  if (!digitado) campos.login = 'Digite seu telefone ou e-mail.';
  if (!senha) campos.senha = 'Digite sua senha.';

  // Tem "@"? Então é e-mail. Senão, tratamos como telefone.
  const login = digitado.includes('@') ? digitado.toLowerCase() : somenteNumeros(digitado);

  return { campos, dados: { login, senha } };
}
// "Esqueci minha senha". O app manda:
//   1º passo (pedir o código): { telefone }
//   2º passo (trocar a senha): { telefone, codigo, senha }
// comCodigo = true confere também o código e a senha nova.
export function validarNovaSenha(corpo, { comCodigo = false } = {}) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const campos = {};

  const telefone = somenteNumeros(c.telefone);
  const codigo = somenteNumeros(c.codigo);
  const senha = typeof c.senha === 'string' ? c.senha : '';

  if (!telefoneValido(telefone)) campos.telefone = 'Digite o telefone com DDD.';

  if (comCodigo) {
    if (codigo.length !== 6) campos.codigo = 'Digite os 6 números do código.';
    if (senha.length < 6) {
      campos.senha = 'A senha precisa ter pelo menos 6 caracteres.';
    } else if (Buffer.byteLength(senha) > 72) {
      campos.senha = 'A senha pode ter no máximo 72 caracteres.'; // limite do bcrypt
    }
  }

  return { campos, dados: { telefone, codigo, senha } };
}
