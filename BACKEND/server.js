// Servidor do Amparo: CADASTRO, LOGIN (com token JWT), MEDICAMENTOS, AGENDA, EXERCÍCIOS, CONTATOS,
// EMERGÊNCIAS, LEMBRETES, HISTÓRICO e o PAINEL DO FAMILIAR.
// Como rodar:  npm install  e depois  npm start
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rotasFichaMedica from './rotasFichaMedica.js';
import { pool } from './db.js'; // o db.js também carrega o .env
import { enviarSms } from './sms.js';
import { caixaDeCodigos, MINUTOS_VALIDADE_CODIGO } from './codigos.js';
import {
  validarCadastro,
  validarLogin,
  validarMedicamento,
  validarCompromisso,
  dataDaAgendaValida,
  validarContato,
  validarNovaSenha,
} from './validacoes.js';

// Segredo que "assina" os tokens. Fica no .env, nunca no código.
// Quem não conhece o segredo não consegue criar nem alterar um token.
const SEGREDO = process.env.JWT_SEGREDO;
if (!SEGREDO) {
  console.error('Falta o JWT_SEGREDO no arquivo .env do BACKEND.');
  process.exit(1);
}
const VALIDADE_TOKEN = '7d'; // depois de 7 dias a pessoa precisa entrar de novo

const app = express();
app.use(cors());
app.use(express.json());

// ---------- Token (JWT) ----------

// Cria o token de quem acabou de entrar. Dentro dele vão só o id e o perfil
// (nunca a senha: o conteúdo de um JWT pode ser lido por qualquer um, só não pode ser alterado).
function gerarToken(usuario) {
  return jwt.sign({ id: usuario.id, perfil: usuario.perfil }, SEGREDO, { expiresIn: VALIDADE_TOKEN });
}

// "Porteiro" das rotas protegidas: só deixa passar quem mandar um token válido
// no cabeçalho  Authorization: Bearer <token>.  Se passar, req.usuario = { id, perfil }.
function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Faça login para continuar.' });
  }
  try {
    req.usuario = jwt.verify(token, SEGREDO); // confere a assinatura e a validade
    next(); // token certo: segue para a rota
  } catch {
    res.status(401).json({ erro: 'Sua sessão expirou. Entre de novo.' });
  }
}

// Só os dados que podem voltar para o app (sem senha_hash)
const dadosPublicos = (u) => ({
  id: u.id,
  nome: u.nome,
  telefone: u.telefone,
  email: u.email,
  perfil: u.perfil,
});

// ---------- Cadastro ----------

// Grava uma pessoa na tabela usuarios e devolve o id novo.
async function inserirUsuario(conexao, dados, senhaHash) {
  const [resultado] = await conexao.execute(
    `INSERT INTO usuarios (nome, telefone, email, senha_hash, perfil, data_nascimento)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [dados.nome, dados.telefone, dados.email, senhaHash, dados.perfil, dados.dataNascimento]
  );
  return resultado.insertId;
}

// Mensagem para cada coluna UNIQUE da tabela usuarios de duplicata
const MENSAGENS_DUPLICADO = {
  telefone: 'Esse telefone já está cadastrado.',
  email: 'Esse e-mail já está cadastrado.',
};

// ---------- Código de confirmação do familiar (SMS) ----------
// Para virar familiar de alguém, a pessoa acompanhada precisa concordar:
//   1º passo: o familiar preenche o cadastro e o app chama POST /cadastro/codigo.
//             O servidor manda um SMS com um código de 6 números para o celular do IDOSO.
//   2º passo: o idoso passa o código para o familiar, que digita no app.
//             O app chama POST /cadastro com o código, e só então a conta é criada.
// Assim um estranho que só sabe o telefone do idoso não consegue se ligar a ele.
// (As regras do código, como validade e tentativas, ficam em codigos.js)

const codigosVinculo = caixaDeCodigos({
  tabela: 'codigos_vinculo',
  colunas: ['telefone_acompanhado', 'telefone_familiar'],
  dicaErro: 'Confira com a pessoa',
});

const primeiroNome = (nome) => String(nome ?? '').trim().split(/\s+/)[0];

// Acha a pessoa acompanhada (tem que ser do perfil 'usuario'). Devolve o id ou null.
async function acharAcompanhado(conexao, telefone) {
  const [achados] = await conexao.execute(
    "SELECT id FROM usuarios WHERE telefone = ? AND perfil = 'usuario'",
    [telefone]
  );
  return achados[0]?.id ?? null;
}

const NINGUEM_COM_ESSE_TELEFONE = {
  erro: 'Não encontramos ninguém com esse telefone. A pessoa precisa se cadastrar primeiro.',
  campos: { telefoneAcompanhado: 'Ninguém cadastrado com esse telefone.' },
};

// Gera o código, manda o SMS e responde para o app. Usado pelo familiar e pelo "esqueci a senha".
//   caixa   - codigosVinculo ou codigosSenha
//   valores - os telefones que identificam o pedido
//   para    - telefone que recebe o SMS
//   texto   - (codigo) => mensagem do SMS
async function enviarCodigo(res, { caixa, valores, para, texto }) {
  const falta = await caixa.segundosParaEsperar(valores);
  if (falta > 0) {
    return res.status(429).json({ erro: `Espere ${falta} segundos para pedir outro código.`, segundosParaReenviar: falta });
  }

  const codigo = await caixa.gerar(valores);
  if (!(await enviarSms(para, texto(codigo)))) {
    await caixa.apagar(valores); // não deixa valendo um código que nunca chegou
    return res.status(502).json({ erro: 'Não conseguimos enviar o SMS agora. Tente de novo.' });
  }
  res.json({ segundosParaReenviar: await caixa.segundosParaEsperar(valores) });
}

// POST /cadastro/codigo
// O app manda os MESMOS dados do cadastro do familiar (sem o código).
// Responde: { segundosParaReenviar } quando o SMS foi enviado.
app.post('/cadastro/codigo', async (req, res) => {
  const { campos, dados } = validarCadastro(req.body);
  if (dados.perfil !== 'familia') campos.perfil = 'Só o cadastro de familiar usa código.';
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados informados.', campos });
  }

  try {
    if (!(await acharAcompanhado(pool, dados.telefoneAcompanhado))) {
      return res.status(404).json(NINGUEM_COM_ESSE_TELEFONE);
    }

    // Já avisa agora se o telefone/e-mail do familiar já existe,
    // para ele não incomodar o idoso com um SMS à toa.
    const [repetidos] = await pool.execute(
      'SELECT telefone, email FROM usuarios WHERE telefone = ? OR (email IS NOT NULL AND email = ?)',
      [dados.telefone, dados.email]
    );
    if (repetidos.length > 0) {
      const chave = repetidos.some((u) => u.telefone === dados.telefone) ? 'telefone' : 'email';
      return res.status(409).json({ erro: MENSAGENS_DUPLICADO[chave], campos: { [chave]: MENSAGENS_DUPLICADO[chave] } });
    }

    // Sem acentos de propósito: SMS com acento usa outra codificação e cabe menos texto (custa mais).
    await enviarCodigo(res, {
      caixa: codigosVinculo,
      valores: [dados.telefoneAcompanhado, dados.telefone],
      para: dados.telefoneAcompanhado,
      texto: (codigo) =>
        `Amparo: ${primeiroNome(dados.nome)} (${dados.parentesco}) quer acompanhar voce no app. ` +
        `Codigo: ${codigo}. So passe este codigo se conhecer essa pessoa. Vale ${MINUTOS_VALIDADE_CODIGO} min.`,
    });
  } catch (erro) {
    console.error('Erro ao enviar código:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível enviar o código. Tente de novo.' });
  }
});

// POST /cadastro
// O app manda, em JSON:
//   usuário:  { perfil: 'usuario', nome, telefone, email, senha, dataNascimento: 'AAAA-MM-DD' }
//   familiar: { perfil: 'familia', nome, telefone, email, senha,
//               parentesco, telefoneAcompanhado, recebeAlertas,
//               codigo }  <- o código que chegou por SMS no celular da pessoa acompanhada
app.post('/cadastro', async (req, res) => {
  // 1) Conferir os dados (o servidor nunca confia só no app)
  const { campos, dados } = validarCadastro(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados informados.', campos });
  }

  let conexao;
  try {
    // Familiar: só continua se o código do SMS estiver certo.
    // (Fica fora da transação: se ficasse dentro, o "rollback" desfaria a contagem de tentativas.)
    if (dados.perfil === 'familia') {
      const problema = await codigosVinculo.conferir(
        [dados.telefoneAcompanhado, dados.telefone],
        dados.codigo
      );
      if (problema) {
        return res.status(400).json({ erro: problema, campos: { codigo: problema } });
      }
    }

    // 2) Guardar só o "hash" da senha, nunca a senha em si
    const senhaHash = await bcrypt.hash(dados.senha, 10);

    // 3) Tudo abaixo é uma transação: ou grava tudo, ou não grava nada
    conexao = await pool.getConnection();
    await conexao.beginTransaction();

    // Familiar: primeiro acha a pessoa que ele vai acompanhar (tem que ser do perfil 'usuario')
    let idPessoaAcompanhada = null;
    if (dados.perfil === 'familia') {
      idPessoaAcompanhada = await acharAcompanhado(conexao, dados.telefoneAcompanhado);
      if (!idPessoaAcompanhada) {
        await conexao.rollback();
        return res.status(404).json(NINGUEM_COM_ESSE_TELEFONE);
      }
    }

    // Grava a pessoa (usuário ou familiar) na tabela usuarios
    const novoId = await inserirUsuario(conexao, dados, senhaHash);

    // Familiar: grava também a ligação com a pessoa acompanhada
    if (dados.perfil === 'familia') {
      await conexao.execute(
        `INSERT INTO vinculos_familia (acompanhado_id, familiar_id, parentesco, recebe_alertas)
         VALUES (?, ?, ?, ?)`,
        [idPessoaAcompanhada, novoId, dados.parentesco, dados.recebeAlertas ? 1 : 0]
      );
      // Código usado: apaga para não servir de novo
      await codigosVinculo.apagar([dados.telefoneAcompanhado, dados.telefone], conexao);
    }

    await conexao.commit();
    res.status(201).json({ id: novoId, perfil: dados.perfil }); // a senha nunca volta na resposta
  } catch (erro) {
    if (conexao) await conexao.rollback().catch(() => {}); // desfaz o que tiver sido gravado

    // Telefone ou e-mail já cadastrado (as colunas são UNIQUE)
    if (erro.code === 'ER_DUP_ENTRY') {
      const chave = /for key '(?:\w+\.)?(\w+)'/.exec(erro.message)?.[1];
      const mensagem = MENSAGENS_DUPLICADO[chave];
      return res.status(409).json(
        mensagem ? { erro: mensagem, campos: { [chave]: mensagem } } : { erro: 'Esse cadastro já existe.' }
      );
    }

    console.error('Erro no cadastro:', erro.code ?? erro.message); // o detalhe fica só no servidor
    res.status(500).json({ erro: 'Não foi possível concluir o cadastro. Tente de novo.' });
  } finally {
    if (conexao) conexao.release(); // devolve a conexão ao pool, sempre
  }
});

// ---------- Login ----------

// POST /login
// O app manda: { login: telefone ou e-mail, senha }
// Responde:    { token, usuario: { id, nome, telefone, email, perfil } }
app.post('/login', async (req, res) => {
  const { campos, dados } = validarLogin(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Preencha o telefone (ou e-mail) e a senha.', campos });
  }

  try {
    // Procura pelo telefone OU pelo e-mail (o mesmo valor nos dois "?")
    const [achados] = await pool.execute(
      'SELECT id, nome, telefone, email, perfil, senha_hash FROM usuarios WHERE telefone = ? OR email = ?',
      [dados.login, dados.login]
    );
    const usuario = achados[0];

    // bcrypt.compare gera o hash da senha digitada e compara com o hash guardado
    const senhaCerta = usuario ? await bcrypt.compare(dados.senha, usuario.senha_hash) : false;

    // A mesma mensagem para "não existe" e "senha errada": assim ninguém descobre
    // quais telefones estão cadastrados tentando entrar.
    if (!senhaCerta) {
      return res.status(401).json({ erro: 'Telefone/e-mail ou senha incorretos.' });
    }

    res.json({ token: gerarToken(usuario), usuario: dadosPublicos(usuario) });
  } catch (erro) {
    console.error('Erro no login:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível entrar agora. Tente de novo.' });
  }
});

// ---------- Esqueci minha senha ----------
// 1º passo: POST /senha/codigo  { telefone }
//           O servidor manda um SMS com um código para o telefone CADASTRADO da pessoa.
// 2º passo: POST /senha/nova    { telefone, codigo, senha }
//           Com o código certo, troca a senha. O app já entra direto com a senha nova.
// Só quem está com o celular na mão recebe o código, então só o dono da conta troca a senha.

const codigosSenha = caixaDeCodigos({
  tabela: 'codigos_senha',
  colunas: ['telefone'],
  dicaErro: 'Confira o SMS',
});

app.post('/senha/codigo', async (req, res) => {
  const { campos, dados } = validarNovaSenha(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira o telefone.', campos });
  }

  try {
    const [achados] = await pool.execute('SELECT id FROM usuarios WHERE telefone = ?', [dados.telefone]);
    // Aqui dizemos se o telefone não existe (o cadastro já conta isso de qualquer jeito,
    // então esconder não protegeria nada, e ajuda quem digitou o número errado).
    if (achados.length === 0) {
      const mensagem = 'Não achamos uma conta com esse telefone.';
      return res.status(404).json({ erro: mensagem, campos: { telefone: mensagem } });
    }

    await enviarCodigo(res, {
      caixa: codigosSenha,
      valores: [dados.telefone],
      para: dados.telefone,
      texto: (codigo) =>
        `Amparo: seu codigo para criar uma senha nova e ${codigo}. ` +
        `Vale ${MINUTOS_VALIDADE_CODIGO} min. Se nao foi voce, ignore esta mensagem.`,
    });
  } catch (erro) {
    console.error('Erro ao enviar código de senha:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível enviar o código. Tente de novo.' });
  }
});

app.post('/senha/nova', async (req, res) => {
  const { campos, dados } = validarNovaSenha(req.body, { comCodigo: true });
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados informados.', campos });
  }

  try {
    const problema = await codigosSenha.conferir([dados.telefone], dados.codigo);
    if (problema) {
      return res.status(400).json({ erro: problema, campos: { codigo: problema } });
    }

    const senhaHash = await bcrypt.hash(dados.senha, 10);
    await pool.execute('UPDATE usuarios SET senha_hash = ? WHERE telefone = ?', [senhaHash, dados.telefone]);
    await codigosSenha.apagar([dados.telefone]); // código usado não serve de novo

    res.json({ trocada: true });
  } catch (erro) {
    console.error('Erro ao trocar a senha:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível trocar a senha. Tente de novo.' });
  }
});

// GET /me  (rota protegida: precisa do token)
// O app chama ao abrir, para conferir se o token salvo ainda vale e pegar os dados atualizados.
app.get('/me', autenticar, async (req, res) => {
  try {
    const [achados] = await pool.execute(
      'SELECT id, nome, telefone, email, perfil FROM usuarios WHERE id = ?',
      [req.usuario.id]
    );
    if (achados.length === 0) {
      return res.status(401).json({ erro: 'Conta não encontrada. Entre de novo.' });
    }
    res.json({ usuario: dadosPublicos(achados[0]) });
  } catch (erro) {
    console.error('Erro no /me:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar seus dados.' });
  }
});

// ---------- De quem são os remédios ----------
// As rotas de cadastro e edição de remédio servem para os DOIS perfis:
//   idoso    ('usuario') -> mexe nos próprios remédios
//   familiar ('familia') -> mexe nos remédios da pessoa que ele acompanha (vinculos_familia)
// Devolve { id, nome } do dono, ou null se o familiar ainda não acompanha ninguém.
async function donoDosRemedios(req) {
  if (req.usuario.perfil !== 'familia') {
    const [eu] = await pool.execute('SELECT id, nome FROM usuarios WHERE id = ?', [req.usuario.id]);
    return eu[0] ?? null;
  }
  const [vinculos] = await pool.execute(
    `SELECT u.id, u.nome FROM vinculos_familia v JOIN usuarios u ON u.id = v.acompanhado_id
      WHERE v.familiar_id = ? ORDER BY v.id LIMIT 1`,
    [req.usuario.id]
  );
  return vinculos[0] ?? null;
}
const SEM_DONO = { erro: 'Você ainda não acompanha ninguém.' };

// "08:00,16:00" (GROUP_CONCAT) -> ['08:00', '16:00'];  "1,3" -> [1, 3];  null -> null
const listaDeHorarios = (texto) => (texto ? texto.split(',') : []);
const listaDeDias = (texto) => (texto === null ? null : texto.split(',').map(Number));

// ---------- Medicamentos ----------

// GET /medicamentos  (rota protegida)
// Devolve as doses de HOJE de quem está logado, em ordem de horário:
//   { medicamentos: [{ id, medicamentoId, hora: '09:00', nome, dose, tomado, pulado }] }
// `id` é o do HORÁRIO (um remédio com 2 horários vira 2 linhas, cada uma com seu botão).
// Sem remédios cadastrados, devolve lista vazia (nunca erro).
app.get('/medicamentos', autenticar, async (req, res) => {
  try {
    const [linhas] = await pool.execute(
      `SELECT h.id            AS id,
              m.id            AS medicamentoId,
              TIME_FORMAT(h.horario, '%H:%i') AS hora,
              m.nome          AS nome,
              m.dosagem       AS dose,
              r.status        AS status
         FROM medicamentos m
         JOIN horarios_medicamento h ON h.medicamento_id = m.id
         LEFT JOIN registros_dose r ON r.horario_id = h.id AND r.data = CURDATE()
        WHERE m.usuario_id = ? AND m.ativo = 1
          -- só os remédios de hoje: todos os dias (NULL) ou hoje está na lista (0 = domingo)
          AND (m.dias_semana IS NULL OR FIND_IN_SET(DAYOFWEEK(CURDATE()) - 1, m.dias_semana))
          -- e que o tratamento ainda não acabou (NULL = uso contínuo)
          AND (m.data_fim IS NULL OR m.data_fim >= CURDATE())
        ORDER BY h.horario, m.nome`,
      [req.usuario.id]
    );
    res.json({
      medicamentos: linhas.map(({ status, ...l }) => ({
        ...l,
        tomado: status === 'tomado',
        pulado: status === 'pulado',
      })),
    });
  } catch (erro) {
    console.error('Erro ao listar medicamentos:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar os medicamentos.' });
  }
});

// POST /medicamentos  (rota protegida, idoso ou familiar)
// Cadastra um remédio do dono (veja donoDosRemedios): o idoso, ou a pessoa que o familiar acompanha. Corpo: veja validarMedicamento (validacoes.js).
// Grava o remédio e os horários numa transação: ou grava tudo, ou nada.
app.post('/medicamentos', autenticar, async (req, res) => {
  const { campos, dados } = validarMedicamento(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados do remédio.', campos });
  }

  let conexao;
  try {
    const dono = await donoDosRemedios(req);
    if (!dono) return res.status(404).json(SEM_DONO);

    conexao = await pool.getConnection();
    await conexao.beginTransaction();

    const [resultado] = await conexao.execute(
      'INSERT INTO medicamentos (usuario_id, nome, dosagem, dias_semana, data_fim) VALUES (?, ?, ?, ?, ?)',
      [dono.id, dados.nome, dados.dosagem, dados.diasSemana, dados.dataFim]
    );
    const medicamentoId = resultado.insertId;

    // Um "(?, ?)" por horário, tudo num INSERT só
    await conexao.execute(
      `INSERT INTO horarios_medicamento (medicamento_id, horario)
       VALUES ${dados.horarios.map(() => '(?, ?)').join(', ')}`,
      dados.horarios.flatMap((hora) => [medicamentoId, hora])
    );

    await conexao.commit();
    res.status(201).json({ id: medicamentoId });
  } catch (erro) {
    if (conexao) await conexao.rollback().catch(() => {});
    console.error('Erro ao cadastrar medicamento:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível salvar o remédio. Tente de novo.' });
  } finally {
    if (conexao) conexao.release();
  }
});

// GET /medicamentos/lista  (idoso ou familiar)
// TODOS os remédios cadastrados (não só os de hoje), um por remédio, para a tela de gerenciar:
//   { dono: { nome }, medicamentos: [{ id, nome, dose, horarios: ['08:00'], dias: null|[1,3], dataFim }] }
// Remédio com tratamento já acabado não aparece.
app.get('/medicamentos/lista', autenticar, async (req, res) => {
  try {
    const dono = await donoDosRemedios(req);
    if (!dono) return res.status(404).json(SEM_DONO);

    const [linhas] = await pool.execute(
      `SELECT m.id, m.nome, m.dosagem AS dose, m.dias_semana,
              DATE_FORMAT(m.data_fim, '%Y-%m-%d') AS dataFim,
              GROUP_CONCAT(TIME_FORMAT(h.horario, '%H:%i') ORDER BY h.horario) AS horarios
         FROM medicamentos m
         JOIN horarios_medicamento h ON h.medicamento_id = m.id
        WHERE m.usuario_id = ? AND m.ativo = 1
          AND (m.data_fim IS NULL OR m.data_fim >= CURDATE())
        GROUP BY m.id
        ORDER BY MIN(h.horario), m.nome`,
      [dono.id]
    );
    res.json({
      dono: { nome: dono.nome },
      medicamentos: linhas.map(({ dias_semana, horarios, ...m }) => ({
        ...m,
        horarios: listaDeHorarios(horarios),
        dias: listaDeDias(dias_semana),
      })),
    });
  } catch (erro) {
    console.error('Erro ao listar remédios:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar os remédios.' });
  }
});

// GET /medicamentos/:id  (idoso ou familiar) - os dados de um remédio, para abrir a edição
//   { medicamento: { id, nome, dose, horarios, dias, dataFim } }
app.get('/medicamentos/:id', autenticar, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'Remédio inválido.' });
  try {
    const dono = await donoDosRemedios(req);
    if (!dono) return res.status(404).json(SEM_DONO);

    const [linhas] = await pool.execute(
      `SELECT m.id, m.nome, m.dosagem AS dose, m.dias_semana,
              DATE_FORMAT(m.data_fim, '%Y-%m-%d') AS dataFim,
              GROUP_CONCAT(TIME_FORMAT(h.horario, '%H:%i') ORDER BY h.horario) AS horarios
         FROM medicamentos m
         JOIN horarios_medicamento h ON h.medicamento_id = m.id
        WHERE m.id = ? AND m.usuario_id = ? AND m.ativo = 1
        GROUP BY m.id`,
      [id, dono.id] // "AND usuario_id = dono": ninguém abre remédio de outra pessoa
    );
    const m = linhas[0];
    if (!m) return res.status(404).json({ erro: 'Remédio não encontrado.' });
    const { dias_semana, horarios, ...resto } = m;
    res.json({ medicamento: { ...resto, horarios: listaDeHorarios(horarios), dias: listaDeDias(dias_semana) } });
  } catch (erro) {
    console.error('Erro ao abrir remédio:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível abrir o remédio.' });
  }
});

// PUT /medicamentos/:id  (idoso ou familiar) - salva a edição. Mesmo corpo do cadastro.
// Os horários que continuam iguais são MANTIDOS (assim o "tomado" de hoje não se perde);
// só os que saíram são apagados e os novos são criados.
app.put('/medicamentos/:id', autenticar, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ erro: 'Remédio inválido.' });
  const { campos, dados } = validarMedicamento(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados do remédio.', campos });
  }

  let conexao;
  try {
    const dono = await donoDosRemedios(req);
    if (!dono) return res.status(404).json(SEM_DONO);

    conexao = await pool.getConnection();
    await conexao.beginTransaction();

    const [resultado] = await conexao.execute(
      `UPDATE medicamentos SET nome = ?, dosagem = ?, dias_semana = ?, data_fim = ?
        WHERE id = ? AND usuario_id = ? AND ativo = 1`,
      [dados.nome, dados.dosagem, dados.diasSemana, dados.dataFim, id, dono.id]
    );
    if (resultado.affectedRows === 0) {
      await conexao.rollback();
      return res.status(404).json({ erro: 'Remédio não encontrado.' });
    }

    const [atuais] = await conexao.execute(
      "SELECT id, TIME_FORMAT(horario, '%H:%i') AS hora FROM horarios_medicamento WHERE medicamento_id = ?",
      [id]
    );
    const sairam = atuais.filter((h) => !dados.horarios.includes(h.hora));
    const novos = dados.horarios.filter((hora) => !atuais.some((h) => h.hora === hora));

    if (sairam.length > 0) {
      await conexao.execute(
        `DELETE FROM horarios_medicamento WHERE id IN (${sairam.map(() => '?').join(', ')})`,
        sairam.map((h) => h.id)
      );
    }
    if (novos.length > 0) {
      await conexao.execute(
        `INSERT INTO horarios_medicamento (medicamento_id, horario) VALUES ${novos.map(() => '(?, ?)').join(', ')}`,
        novos.flatMap((hora) => [id, hora])
      );
    }

    await conexao.commit();
    res.json({ id });
  } catch (erro) {
    if (conexao) await conexao.rollback().catch(() => {});
    console.error('Erro ao editar remédio:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível salvar as alterações. Tente de novo.' });
  } finally {
    if (conexao) conexao.release();
  }
});

// Excluir e desfazer: o remédio não é apagado, só fica "desligado" (ativo = 0).
// Assim o "Desfazer" do app consegue trazer ele de volta, com os horários e o histórico de doses.
//   DELETE /medicamentos/:id            -> some das listas e para de lembrar
//   POST   /medicamentos/:id/restaurar  -> volta como estava
// Só mexe em remédio de quem está logado.
const ligarOuDesligar = (ativo, mensagemErro) => async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'Remédio inválido.' });
  }
  try {
    const [resultado] = await pool.execute(
      'UPDATE medicamentos SET ativo = ? WHERE id = ? AND usuario_id = ?',
      [ativo, id, req.usuario.id]
    );
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ erro: 'Remédio não encontrado.' });
    }
    res.json({ id, ativo: Boolean(ativo) });
  } catch (erro) {
    console.error('Erro ao mudar remédio:', erro.code ?? erro.message);
    res.status(500).json({ erro: mensagemErro });
  }
};
app.delete('/medicamentos/:id', autenticar, ligarOuDesligar(0, 'Não foi possível excluir o remédio.'));
app.post('/medicamentos/:id/restaurar', autenticar, ligarOuDesligar(1, 'Não foi possível desfazer.'));

// POST /medicamentos/doses/:horarioId/tomar   -> "Tomei"
// POST /medicamentos/doses/:horarioId/pular   -> "Pular esta dose"
// Registra a dose de hoje. Pode apertar duas vezes: vale a última escolha.
const registrarDose = (status, mensagemErro) => async (req, res) => {
  const horarioId = Number(req.params.horarioId);
  if (!Number.isInteger(horarioId) || horarioId <= 0) {
    return res.status(400).json({ erro: 'Dose inválida.' });
  }

  try {
    // Só deixa marcar um horário que pertence a quem está logado
    const [achados] = await pool.execute(
      `SELECT h.id
         FROM horarios_medicamento h
         JOIN medicamentos m ON m.id = h.medicamento_id
        WHERE h.id = ? AND m.usuario_id = ?`,
      [horarioId, req.usuario.id]
    );
    if (achados.length === 0) {
      return res.status(404).json({ erro: 'Dose não encontrada.' });
    }

    await pool.execute(
      `INSERT INTO registros_dose (horario_id, data, status)
       VALUES (?, CURDATE(), ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), registrado_em = CURRENT_TIMESTAMP`,
      [horarioId, status]
    );
    res.json({ id: horarioId, status });
  } catch (erro) {
    console.error('Erro ao registrar dose:', erro.code ?? erro.message);
    res.status(500).json({ erro: mensagemErro });
  }
};
app.post('/medicamentos/doses/:horarioId/tomar', autenticar, registrarDose('tomado', 'Não foi possível marcar como tomado.'));
app.post('/medicamentos/doses/:horarioId/pular', autenticar, registrarDose('pulado', 'Não foi possível pular a dose.'));

// ---------- Agenda ----------

// GET /agenda?de=AAAA-MM-DD  (rota protegida)
// Tudo o que a tela Agenda precisa para os 7 dias a partir de `de` (o "hoje" do celular):
//   medicamentos: [{ horarioId, hora, nome, dose, dias: null (todos os dias) ou [0..6],
//                    inicio: 'AAAA-MM-DD' (dia do cadastro), fim: 'AAAA-MM-DD' ou null (uso contínuo) }]
//                 -> o app espalha pelos dias
//   compromissos: [{ id, titulo, local, data: 'AAAA-MM-DD', hora }]            -> só os desses 7 dias
app.get('/agenda', autenticar, async (req, res) => {
  const de = req.query.de;
  if (!dataDaAgendaValida(de)) {
    return res.status(400).json({ erro: 'Data inválida.' });
  }

  try {
    const [remedios] = await pool.execute(
      `SELECT h.id AS horarioId, TIME_FORMAT(h.horario, '%H:%i') AS hora, m.nome, m.dosagem AS dose, m.dias_semana,
              DATE_FORMAT(m.criado_em, '%Y-%m-%d') AS inicio, DATE_FORMAT(m.data_fim, '%Y-%m-%d') AS fim
         FROM medicamentos m
         JOIN horarios_medicamento h ON h.medicamento_id = m.id
        WHERE m.usuario_id = ? AND m.ativo = 1`,
      [req.usuario.id]
    );
    // DATE_FORMAT: sem ele o mysql2 devolve um Date, que vira texto em UTC e pode mudar de dia
    const [compromissos] = await pool.execute(
      `SELECT id, titulo, local, DATE_FORMAT(data, '%Y-%m-%d') AS data, TIME_FORMAT(hora, '%H:%i') AS hora
         FROM compromissos
        WHERE usuario_id = ? AND data BETWEEN ? AND DATE_ADD(?, INTERVAL 6 DAY)
        ORDER BY data, hora`,
      [req.usuario.id, de, de]
    );

    res.json({
      medicamentos: remedios.map(({ dias_semana, ...r }) => ({
        ...r,
        dias: dias_semana === null ? null : dias_semana.split(',').map(Number),
      })),
      compromissos,
    });
  } catch (erro) {
    console.error('Erro na agenda:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar a agenda.' });
  }
});

// POST /compromissos  (rota protegida)
// Corpo: veja validarCompromisso (validacoes.js). Responde { id }.
app.post('/compromissos', autenticar, async (req, res) => {
  const { campos, dados } = validarCompromisso(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados do compromisso.', campos });
  }

  try {
    const [resultado] = await pool.execute(
      'INSERT INTO compromissos (usuario_id, titulo, local, data, hora) VALUES (?, ?, ?, ?, ?)',
      [req.usuario.id, dados.titulo, dados.local, dados.data, dados.hora]
    );
    res.status(201).json({ id: resultado.insertId });
  } catch (erro) {
    console.error('Erro ao salvar compromisso:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível salvar o compromisso. Tente de novo.' });
  }
});

// ---------- Exercícios (vídeos do YouTube) ----------
// A tabela `exercicios` guarda a lista que a equipe escolheu (nome, nível, ícone) e o vídeo de cada um.
// Os metadados (duração, canal, miniatura) vêm da YouTube Data API e ficam salvos no banco:
// assim a API só é chamada de vez em quando, e se ela falhar o app mostra o que já está salvo.
// A chave fica no .env (YOUTUBE_API_KEY) e NUNCA vai para o app.

const YOUTUBE_CHAVE = process.env.YOUTUBE_API_KEY;
if (!YOUTUBE_CHAVE) console.warn('Sem YOUTUBE_API_KEY no .env: os exercícios usam só o que já está no banco.');
const METADADOS_VALEM_MS = 7 * 24 * 60 * 60 * 1000; // busca de novo depois de 7 dias

async function youtube(recurso, parametros) {
  const url = `https://www.googleapis.com/youtube/v3/${recurso}?${new URLSearchParams({ ...parametros, key: YOUTUBE_CHAVE })}`;
  const resposta = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!resposta.ok) throw new Error(`YouTube respondeu ${resposta.status}`);
  return resposta.json();
}

// Duração no formato do YouTube -> segundos.  'PT4M13S' -> 253,  'PT1H2M' -> 3720
function segundosDaDuracao(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso ?? '');
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : null;
}

// Completa o que falta no banco com dados do YouTube.
// shortcut: se dois pedidos chegarem juntos, os dois chamam a API; ok para um servidor só (TCC).
async function atualizarExercicios() {
  if (!YOUTUBE_CHAVE) return;
  const [linhas] = await pool.query(
    'SELECT id, busca, youtube_id, atualizado_em FROM exercicios WHERE ativo = 1'
  );

  // 1) Exercício sem vídeo escolhido: procura um pela `busca` (só uma vez; depois fica salvo).
  //    A equipe pode trocar o youtube_id no phpMyAdmin por um vídeo que conferiu.
  for (const linha of linhas.filter((l) => !l.youtube_id && l.busca)) {
    const achados = await youtube('search', {
      part: 'id',
      q: linha.busca,
      type: 'video',
      maxResults: 1,
      safeSearch: 'strict',
      relevanceLanguage: 'pt',
      regionCode: 'BR',
      videoEmbeddable: 'true',
    });
    const videoId = achados.items?.[0]?.id?.videoId;
    if (!videoId) continue;
    await pool.execute('UPDATE exercicios SET youtube_id = ? WHERE id = ?', [videoId, linha.id]);
    Object.assign(linha, { youtube_id: videoId, atualizado_em: null });
  }

  // 2) Metadados que faltam ou estão velhos: um pedido só para todos os vídeos (até 50)
  const velhos = linhas.filter(
    (l) => l.youtube_id && (!l.atualizado_em || Date.now() - l.atualizado_em > METADADOS_VALEM_MS)
  );
  if (velhos.length === 0) return;
  const videos = await youtube('videos', {
    part: 'snippet,contentDetails',
    id: velhos.map((l) => l.youtube_id).join(','),
    maxResults: 50,
  });
  for (const v of videos.items ?? []) {
    const miniaturas = v.snippet.thumbnails ?? {};
    await pool.execute(
      `UPDATE exercicios
          SET titulo_video = ?, canal = ?, miniatura_url = ?, duracao_segundos = ?, atualizado_em = NOW()
        WHERE youtube_id = ?`,
      [
        v.snippet.title.slice(0, 200),
        v.snippet.channelTitle.slice(0, 100),
        (miniaturas.high ?? miniaturas.medium ?? miniaturas.default)?.url ?? null,
        segundosDaDuracao(v.contentDetails.duration),
        v.id,
      ]
    );
  }
}

// GET /exercicios  (rota protegida)
// { exercicios: [{ id, titulo, nivel, icone, youtubeId, duracaoSegundos, canal, tituloVideo, miniatura }] }
app.get('/exercicios', autenticar, async (req, res) => {
  try {
    await atualizarExercicios();
  } catch (erro) {
    console.error('YouTube indisponível, usando o que está salvo:', erro.message);
  }

  try {
    const [exercicios] = await pool.query(
      `SELECT id, titulo, nivel, icone,
              youtube_id AS youtubeId, duracao_segundos AS duracaoSegundos,
              canal, titulo_video AS tituloVideo, miniatura_url AS miniatura
         FROM exercicios
        WHERE ativo = 1
        ORDER BY ordem, id`
    );
    res.json({ exercicios });
  } catch (erro) {
    console.error('Erro nos exercícios:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar os exercícios.' });
  }
});

// ---------- Contatos de apoio ----------

// GET /contatos  (rota protegida) -> { contatos: [{ id, nome, telefone, relacao, emergencia }] }, em ordem de cadastro
// `emergencia`: é quem recebe o aviso do botão "Só avisar minha família" (no máximo um por pessoa)
app.get('/contatos', autenticar, async (req, res) => {
  try {
    const [contatos] = await pool.execute(
      'SELECT id, nome, telefone, relacao, emergencia FROM contatos WHERE usuario_id = ? ORDER BY id',
      [req.usuario.id]
    );
    res.json({ contatos: contatos.map((c) => ({ ...c, emergencia: Boolean(c.emergencia) })) });
  } catch (erro) {
    console.error('Erro nos contatos:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar os contatos.' });
  }
});

// POST /contatos  (rota protegida). Corpo: veja validarContato (validacoes.js). Responde { id }.
app.post('/contatos', autenticar, async (req, res) => {
  const { campos, dados } = validarContato(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados do contato.', campos });
  }
  let conexao;
  try {
    // Transação: desmarcar o contato de emergência antigo e gravar o novo acontecem juntos, ou nenhum
    conexao = await pool.getConnection();
    await conexao.beginTransaction();
    if (dados.emergencia) {
      await conexao.execute('UPDATE contatos SET emergencia = 0 WHERE usuario_id = ?', [req.usuario.id]);
    }
    const [resultado] = await conexao.execute(
      'INSERT INTO contatos (usuario_id, nome, telefone, relacao, emergencia) VALUES (?, ?, ?, ?, ?)',
      [req.usuario.id, dados.nome, dados.telefone, dados.relacao, dados.emergencia ? 1 : 0]
    );
    await conexao.commit();
    res.status(201).json({ id: resultado.insertId });
  } catch (erro) {
    if (conexao) await conexao.rollback().catch(() => {});
    console.error('Erro ao salvar contato:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível salvar o contato. Tente de novo.' });
  } finally {
    if (conexao) conexao.release(); // devolve a conexão ao pool, sempre
  }
});

// ---------- Perfis ----------
// Algumas rotas são só de um perfil. O perfil vem dentro do token (gerarToken),
// então não precisa ir ao banco para conferir. Use DEPOIS do `autenticar`.
const somentePerfil = (perfil, mensagem) => (req, res, next) =>
  req.usuario.perfil === perfil ? next() : res.status(403).json({ erro: mensagem });
const somenteUsuario = somentePerfil('usuario', 'Só a pessoa acompanhada pode fazer isso.');
const somenteFamilia = somentePerfil('familia', 'Só familiares podem ver esta tela.');

// ---------- Emergências ----------
// Cada vez que o idoso pede ajuda na tela de Emergência, gravamos uma linha aqui:
//   tipo 'samu'    - tocou em "Pedir ajuda" (abre a ligação para o SAMU)
//   tipo 'familia' - tocou em "Só avisar minha família" (abre o WhatsApp)
// ligacao_confirmada_em: quando ele tocou em "Liguei para o SAMU" na tela seguinte.
// O painel do familiar lê esta tabela para mostrar os pedidos de ajuda do dia.
await pool.execute(`
  CREATE TABLE IF NOT EXISTS emergencias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    tipo ENUM('samu', 'familia') NOT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ligacao_confirmada_em DATETIME NULL,
    KEY usuario_dia (usuario_id, criado_em),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
`).catch((erro) => console.error('Não foi possível criar a tabela emergencias:', erro.code ?? erro.message));

// POST /emergencias  { tipo: 'samu' | 'familia' }  (só o idoso)
app.post('/emergencias', autenticar, somenteUsuario, async (req, res) => {
  const tipo = req.body?.tipo;
  if (tipo !== 'samu' && tipo !== 'familia') {
    return res.status(400).json({ erro: 'Tipo de emergência inválido.' });
  }
  try {
    const [resultado] = await pool.execute(
      'INSERT INTO emergencias (usuario_id, tipo) VALUES (?, ?)',
      [req.usuario.id, tipo]
    );
    res.status(201).json({ id: resultado.insertId });
  } catch (erro) {
    console.error('Erro ao registrar emergência:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível registrar o pedido de ajuda.' });
  }
});

// POST /emergencias/ligou  (só o idoso)
// "Liguei para o SAMU": confirma o pedido de SAMU mais recente das últimas 2 horas.
// (Pega o mais recente em vez de receber o id, porque o app abre o telefone logo depois de
//  pedir ajuda e nem sempre dá tempo de receber a resposta com o id.)
app.post('/emergencias/ligou', autenticar, somenteUsuario, async (req, res) => {
  try {
    const [resultado] = await pool.execute(
      `UPDATE emergencias SET ligacao_confirmada_em = NOW()
        WHERE usuario_id = ? AND tipo = 'samu' AND ligacao_confirmada_em IS NULL
          AND criado_em >= NOW() - INTERVAL 2 HOUR
        ORDER BY criado_em DESC, id DESC LIMIT 1`,
      [req.usuario.id]
    );
    res.json({ confirmada: resultado.affectedRows > 0 });
  } catch (erro) {
    console.error('Erro ao confirmar ligação:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível confirmar a ligação.' });
  }
});

// ---------- Humor do dia ----------
// Resposta do idoso em "Como você está hoje?". Uma por dia: responder de novo troca a anterior.
const HUMORES = ['muito_bem', 'bem', 'mais_ou_menos', 'nao_estou_bem', 'preciso_ajuda'];
await pool.execute(`
  CREATE TABLE IF NOT EXISTS humores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    data DATE NOT NULL,
    valor VARCHAR(20) NOT NULL,
    respondido_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY um_por_dia (usuario_id, data),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
`).catch((erro) => console.error('Não foi possível criar a tabela humores:', erro.code ?? erro.message));

// POST /humor  { valor: 'bem' }  (só o idoso)
// Responde { familiares }: quantos familiares acompanham essa pessoa (0 = ninguém vai ver)
app.post('/humor', autenticar, somenteUsuario, async (req, res) => {
  const valor = req.body?.valor;
  if (!HUMORES.includes(valor)) return res.status(400).json({ erro: 'Resposta inválida.' });
  try {
    await pool.execute(
      `INSERT INTO humores (usuario_id, data, valor) VALUES (?, CURDATE(), ?)
       ON DUPLICATE KEY UPDATE valor = VALUES(valor), respondido_em = NOW()`,
      [req.usuario.id, valor]
    );
    const [[{ familiares }]] = await pool.execute(
      'SELECT COUNT(*) AS familiares FROM vinculos_familia WHERE acompanhado_id = ?',
      [req.usuario.id]
    );
    res.json({ familiares });
  } catch (erro) {
    console.error('Erro ao salvar humor:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível enviar sua resposta.' });
  }
});

// ---------- Painel do familiar ----------

// Depois de quantos minutos do horário uma dose não tomada conta como "atrasada"
const MINUTOS_TOLERANCIA_DOSE = 30;

// GET /familia/painel  (só familiar)
// Devolve a pessoa que o familiar acompanha (tabela vinculos_familia), os remédios dela
// de HOJE e os pedidos de ajuda de hoje:
//   { acompanhado: { nome, telefone },
//     doses: [{ id, hora, nome, dose, situacao: 'tomado'|'pulado'|'atrasado'|'pendente', tomadoAs }],
//     emergencias: [{ id, tipo, hora, ligacaoConfirmadaAs }],
//     humor: { valor, hora } ou null (ainda não respondeu hoje),
//     atualizadoAs: 'HH:MM' }
app.get('/familia/painel', autenticar, somenteFamilia, async (req, res) => {
  try {
    // 1) Quem esse familiar acompanha (se tiver mais de uma pessoa, a primeira vinculada)
    const [vinculos] = await pool.execute(
      `SELECT u.id, u.nome, u.telefone
         FROM vinculos_familia v
         JOIN usuarios u ON u.id = v.acompanhado_id
        WHERE v.familiar_id = ?
        ORDER BY v.id
        LIMIT 1`,
      [req.usuario.id]
    );
    const acompanhado = vinculos[0];
    if (!acompanhado) {
      return res.status(404).json({ erro: 'Você ainda não acompanha ninguém.' });
    }

    // 2) Remédios de hoje dele: a mesma regra do GET /medicamentos, só que para o acompanhado.
    //    A situação é calculada aqui com o relógio do banco (igual para todo mundo).
    const [doses] = await pool.execute(
      `SELECT h.id                              AS id,
              TIME_FORMAT(h.horario, '%H:%i')   AS hora,
              m.nome                            AS nome,
              m.dosagem                         AS dose,
              r.status                          AS status,
              DATE_FORMAT(r.registrado_em, '%H:%i') AS registradoAs,
              ADDTIME(h.horario, SEC_TO_TIME(? * 60)) < CURTIME() AS passouDoHorario
         FROM medicamentos m
         JOIN horarios_medicamento h ON h.medicamento_id = m.id
         LEFT JOIN registros_dose r ON r.horario_id = h.id AND r.data = CURDATE()
        WHERE m.usuario_id = ? AND m.ativo = 1
          AND (m.dias_semana IS NULL OR FIND_IN_SET(DAYOFWEEK(CURDATE()) - 1, m.dias_semana))
          AND (m.data_fim IS NULL OR m.data_fim >= CURDATE())
        ORDER BY h.horario, m.nome`,
      [MINUTOS_TOLERANCIA_DOSE, acompanhado.id]
    );

    // 3) Pedidos de ajuda de hoje, do mais recente para o mais antigo
    const [emergencias] = await pool.execute(
      `SELECT id, tipo,
              DATE_FORMAT(criado_em, '%H:%i')             AS hora,
              DATE_FORMAT(ligacao_confirmada_em, '%H:%i') AS ligacaoConfirmadaAs
         FROM emergencias
        WHERE usuario_id = ? AND criado_em >= CURDATE()
        ORDER BY criado_em DESC, id DESC`,
      [acompanhado.id]
    );

    // 4) Como a pessoa disse que está hoje
    const [humores] = await pool.execute(
      "SELECT valor, DATE_FORMAT(respondido_em, '%H:%i') AS hora FROM humores WHERE usuario_id = ? AND data = CURDATE()",
      [acompanhado.id]
    );

    const [[{ agora }]] = await pool.query("SELECT DATE_FORMAT(NOW(), '%H:%i') AS agora");

    res.json({
      acompanhado: { nome: acompanhado.nome, telefone: acompanhado.telefone },
      doses: doses.map((d) => ({
        id: d.id,
        hora: d.hora,
        nome: d.nome,
        dose: d.dose,
        situacao:
          d.status === 'tomado' ? 'tomado'
          : d.status === 'pulado' ? 'pulado'
          : d.passouDoHorario ? 'atrasado'
          : 'pendente',
        tomadoAs: d.status === 'tomado' ? d.registradoAs : null,
      })),
      emergencias,
      humor: humores[0] ?? null,
      atualizadoAs: agora,
    });
  } catch (erro) {
    console.error('Erro no painel da família:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar o painel.' });
  }
});

// ---------- Lembretes ("cutucar") ----------
// O familiar toca em "Enviar lembrete" no painel: gravamos aqui.
// O app do idoso pergunta a cada 30 s se tem lembrete novo (GET /lembretes) e,
// se tiver, mostra uma notificação no celular: "Joao te cutucou".
// entregue_em: quando o app do idoso recebeu (assim cada lembrete aparece uma vez só).
await pool.execute(`
  CREATE TABLE IF NOT EXISTS lembretes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    de_id INT NOT NULL,
    para_id INT NOT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    entregue_em DATETIME NULL,
    KEY pendentes (para_id, entregue_em),
    FOREIGN KEY (de_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (para_id) REFERENCES usuarios(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
`).catch((erro) => console.error('Não foi possível criar a tabela lembretes:', erro.code ?? erro.message));

const SEGUNDOS_ENTRE_LEMBRETES = 60; // evita o familiar mandar vários cutucões seguidos

// POST /familia/lembrete  (só familiar): cutuca a pessoa que ele acompanha
app.post('/familia/lembrete', autenticar, somenteFamilia, async (req, res) => {
  try {
    const [vinculos] = await pool.execute(
      `SELECT u.id, u.nome FROM vinculos_familia v JOIN usuarios u ON u.id = v.acompanhado_id
        WHERE v.familiar_id = ? ORDER BY v.id LIMIT 1`,
      [req.usuario.id]
    );
    const acompanhado = vinculos[0];
    if (!acompanhado) return res.status(404).json({ erro: 'Você ainda não acompanha ninguém.' });

    const [recentes] = await pool.execute(
      `SELECT TIMESTAMPDIFF(SECOND, criado_em, NOW()) AS passou FROM lembretes
        WHERE de_id = ? AND para_id = ? ORDER BY criado_em DESC LIMIT 1`,
      [req.usuario.id, acompanhado.id]
    );
    const passou = recentes[0]?.passou;
    if (passou !== undefined && passou < SEGUNDOS_ENTRE_LEMBRETES) {
      const falta = SEGUNDOS_ENTRE_LEMBRETES - passou;
      return res.status(429).json({ erro: `Você acabou de enviar um lembrete. Espere ${falta} segundos.` });
    }

    await pool.execute('INSERT INTO lembretes (de_id, para_id) VALUES (?, ?)', [req.usuario.id, acompanhado.id]);
    res.status(201).json({ para: primeiroNome(acompanhado.nome) });
  } catch (erro) {
    console.error('Erro ao enviar lembrete:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível enviar o lembrete.' });
  }
});

// GET /lembretes  (só o idoso): lembretes que ainda não chegaram neste celular.
// Já marca como entregues, para não aparecerem de novo.
// Responde: { lembretes: [{ id, de: 'Joao', hora: '14:32' }] }
app.get('/lembretes', autenticar, somenteUsuario, async (req, res) => {
  try {
    const [pendentes] = await pool.execute(
      `SELECT l.id, u.nome AS de, DATE_FORMAT(l.criado_em, '%H:%i') AS hora
         FROM lembretes l JOIN usuarios u ON u.id = l.de_id
        WHERE l.para_id = ? AND l.entregue_em IS NULL
          AND l.criado_em >= NOW() - INTERVAL 1 DAY  -- lembrete velho não faz mais sentido
        ORDER BY l.criado_em`,
      [req.usuario.id]
    );
    if (pendentes.length > 0) {
      await pool.query('UPDATE lembretes SET entregue_em = NOW() WHERE id IN (?)', [pendentes.map((p) => p.id)]);
    }
    res.json({ lembretes: pendentes.map((p) => ({ ...p, de: primeiroNome(p.de) })) });
  } catch (erro) {
    console.error('Erro ao buscar lembretes:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível buscar os lembretes.' });
  }
});

// ---------- Histórico do familiar ----------

const DIAS_HISTORICO = 7; // hoje + os 6 dias anteriores ("dias completos")

// 'AAAA-MM-DD' menos n dias, e o dia da semana (0 = domingo). Conta em UTC só para não
// depender do fuso do computador: as datas aqui são só "dias", sem hora.
function diaAnterior(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  const data = new Date(Date.UTC(a, m - 1, d - n));
  return { iso: data.toISOString().slice(0, 10), semana: data.getUTCDay() };
}

// '09:00' + 30 min -> '09:30' (para saber se a dose de hoje já está atrasada)
function somarMinutos(hora, minutos) {
  const [h, m] = hora.split(':').map(Number);
  const total = h * 60 + m + minutos;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// GET /familia/historico  (só familiar)
// Os últimos 7 dias da pessoa acompanhada:
//   { dono: { nome }, hoje: 'AAAA-MM-DD',
//     dias: [{ data, semana, doses: [{ hora, nome, situacao }] }]       (do mais antigo para hoje)
//         situacao: 'tomado' | 'pulado' | 'esquecido' (dia que já passou)
//                 | 'atrasado' (hoje, passou do horário) | 'pendente' (hoje, ainda vai)
//     resumo: { tomadas, total },          (só os 6 dias completos, sem hoje)
//     porRemedio: [{ nome, tomadas, total }],
//     atencao: [{ tipo, data, hora, nome?, ligacaoConfirmada? }] }  (do mais recente para o mais antigo)
//         tipo: 'emergencia_samu' | 'emergencia_familia' | 'esquecido' | 'atrasado' | 'pulado'
// Observação: o cálculo usa os horários ATUAIS de cada remédio. Se um horário foi trocado
// na edição, os dias anteriores aparecem com o horário novo.
app.get('/familia/historico', autenticar, somenteFamilia, async (req, res) => {
  try {
    const dono = await donoDosRemedios(req);
    if (!dono) return res.status(404).json(SEM_DONO);

    const [[agora]] = await pool.query(
      "SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS hoje, TIME_FORMAT(CURTIME(), '%H:%i') AS hora"
    );
    const dias = Array.from({ length: DIAS_HISTORICO }, (_, i) => diaAnterior(agora.hoje, DIAS_HISTORICO - 1 - i));
    const primeiroDia = dias[0].iso;

    // Remédios ativos e seus horários (cada linha = um horário)
    const [horarios] = await pool.execute(
      `SELECT h.id AS horarioId, TIME_FORMAT(h.horario, '%H:%i') AS hora, m.nome, m.dias_semana,
              DATE_FORMAT(m.criado_em, '%Y-%m-%d') AS inicio, DATE_FORMAT(m.data_fim, '%Y-%m-%d') AS fim
         FROM medicamentos m
         JOIN horarios_medicamento h ON h.medicamento_id = m.id
        WHERE m.usuario_id = ? AND m.ativo = 1`,
      [dono.id]
    );

    // O que foi registrado (tomado/pulado) nesses 7 dias: 'horarioId|data' -> status
    const [registros] = await pool.execute(
      `SELECT r.horario_id, DATE_FORMAT(r.data, '%Y-%m-%d') AS data, r.status
         FROM registros_dose r
         JOIN horarios_medicamento h ON h.id = r.horario_id
         JOIN medicamentos m ON m.id = h.medicamento_id
        WHERE m.usuario_id = ? AND r.data >= ?`,
      [dono.id, primeiroDia]
    );
    const registrado = new Map(registros.map((r) => [`${r.horario_id}|${r.data}`, r.status]));

    const limiteHoje = (hora) => somarMinutos(hora, MINUTOS_TOLERANCIA_DOSE) < agora.hora;

    // Monta cada dia: as doses que valiam naquele dia e o que aconteceu com cada uma
    const resultadoDias = dias.map(({ iso, semana }) => {
      const doses = horarios
        .filter((h) => {
          if (h.inicio > iso) return false;               // remédio ainda não existia
          if (h.fim !== null && h.fim < iso) return false; // tratamento já tinha acabado
          if (h.dias_semana !== null && !h.dias_semana.split(',').map(Number).includes(semana)) return false;
          return true;
        })
        .map((h) => {
          const status = registrado.get(`${h.horarioId}|${iso}`);
          let situacao;
          if (status === 'tomado') situacao = 'tomado';
          else if (status === 'pulado') situacao = 'pulado';
          else if (iso < agora.hoje) situacao = 'esquecido';
          else situacao = limiteHoje(h.hora) ? 'atrasado' : 'pendente';
          return { hora: h.hora, nome: h.nome, situacao };
        })
        .sort((a, b) => a.hora.localeCompare(b.hora) || a.nome.localeCompare(b.nome));
      return { data: iso, semana, doses };
    });

    // Resumo e "por remédio": só os dias completos (sem hoje, que ainda não acabou)
    const completos = resultadoDias.filter((d) => d.data < agora.hoje);
    const resumo = { tomadas: 0, total: 0 };
    const contagem = new Map();
    for (const dia of completos) {
      for (const dose of dia.doses) {
        resumo.total++;
        if (dose.situacao === 'tomado') resumo.tomadas++;
        const c = contagem.get(dose.nome) ?? { nome: dose.nome, tomadas: 0, total: 0 };
        c.total++;
        if (dose.situacao === 'tomado') c.tomadas++;
        contagem.set(dose.nome, c);
      }
    }
    // Quem mais falha aparece primeiro
    const porRemedio = [...contagem.values()].sort(
      (a, b) => a.tomadas / a.total - b.tomadas / b.total || a.nome.localeCompare(b.nome)
    );

    // "Precisa de atenção": emergências + doses esquecidas, atrasadas e puladas
    const [emergencias] = await pool.execute(
      `SELECT tipo, DATE_FORMAT(criado_em, '%Y-%m-%d') AS data, DATE_FORMAT(criado_em, '%H:%i') AS hora,
              ligacao_confirmada_em IS NOT NULL AS ligacaoConfirmada
         FROM emergencias
        WHERE usuario_id = ? AND criado_em >= ?`,
      [dono.id, primeiroDia]
    );
    const atencao = [
      ...emergencias.map((e) => ({
        tipo: e.tipo === 'samu' ? 'emergencia_samu' : 'emergencia_familia',
        data: e.data,
        hora: e.hora,
        ligacaoConfirmada: Boolean(e.ligacaoConfirmada),
      })),
      ...resultadoDias.flatMap((dia) =>
        dia.doses
          .filter((d) => d.situacao === 'esquecido' || d.situacao === 'atrasado' || d.situacao === 'pulado')
          .map((d) => ({ tipo: d.situacao, data: dia.data, hora: d.hora, nome: d.nome }))
      ),
    ].sort((a, b) => `${b.data} ${b.hora}`.localeCompare(`${a.data} ${a.hora}`));

    res.json({ dono: { nome: dono.nome }, hoje: agora.hoje, dias: resultadoDias, resumo, porRemedio, atencao });
  } catch (erro) {
    console.error('Erro no histórico:', erro.code ?? erro.message);
    res.status(500).json({ erro: 'Não foi possível carregar o histórico.' });
  }
});

// ---------- Ficha médica (rotas no arquivo rotasFichaMedica.js) ----------
app.use(rotasFichaMedica(autenticar, somenteUsuario));

// JSON mal formado no pedido
app.use((erro, req, res, next) => {
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'Pedido inválido.' });
  }
  next(erro);
});

const PORTA = Number(process.env.PORTA ?? 3000); // o .env já é lido pelo db.js
app.listen(PORTA, () => console.log(`API rodando em http://localhost:${PORTA}`));
