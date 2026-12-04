// Servidor do Amparo: CADASTRO, LOGIN (com token JWT), MEDICAMENTOS, AGENDA, EXERCÍCIOS e CONTATOS.
// Como rodar:  npm install  e depois  npm start
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js'; // o db.js também carrega o .env
import {
  validarCadastro,
  validarLogin,
  validarMedicamento,
  validarCompromisso,
  dataDaAgendaValida,
  validarContato,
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

// POST /cadastro
// O app manda, em JSON:
//   usuário:  { perfil: 'usuario', nome, telefone, email, senha, dataNascimento: 'AAAA-MM-DD' }
//   familiar: { perfil: 'familia', nome, telefone, email, senha,
//               parentesco, telefoneAcompanhado, recebeAlertas }
app.post('/cadastro', async (req, res) => {
  // 1) Conferir os dados (o servidor nunca confia só no app)
  const { campos, dados } = validarCadastro(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados informados.', campos });
  }

  let conexao;
  try {
    // 2) Guardar só o "hash" da senha, nunca a senha em si
    const senhaHash = await bcrypt.hash(dados.senha, 10);

    // 3) Tudo abaixo é uma transação: ou grava tudo, ou não grava nada
    conexao = await pool.getConnection();
    await conexao.beginTransaction();

    // Familiar: primeiro acha a pessoa que ele vai acompanhar (tem que ser do perfil 'usuario')
    let idPessoaAcompanhada = null;
    if (dados.perfil === 'familia') {
      const [achados] = await conexao.execute(
        "SELECT id FROM usuarios WHERE telefone = ? AND perfil = 'usuario'",
        [dados.telefoneAcompanhado]
      );
      if (achados.length === 0) {
        await conexao.rollback();
        return res.status(404).json({
          erro: 'Não encontramos ninguém com esse telefone. A pessoa precisa se cadastrar primeiro.',
          campos: { telefoneAcompanhado: 'Ninguém cadastrado com esse telefone.' },
        });
      }
      idPessoaAcompanhada = achados[0].id;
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

// POST /medicamentos  (rota protegida)
// Cadastra um remédio de quem está logado. Corpo: veja validarMedicamento (validacoes.js).
// Grava o remédio e os horários numa transação: ou grava tudo, ou nada.
app.post('/medicamentos', autenticar, async (req, res) => {
  const { campos, dados } = validarMedicamento(req.body);
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os dados do remédio.', campos });
  }

  let conexao;
  try {
    conexao = await pool.getConnection();
    await conexao.beginTransaction();

    const [resultado] = await conexao.execute(
      'INSERT INTO medicamentos (usuario_id, nome, dosagem, dias_semana, data_fim) VALUES (?, ?, ?, ?, ?)',
      [req.usuario.id, dados.nome, dados.dosagem, dados.diasSemana, dados.dataFim]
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

// JSON mal formado no pedido
app.use((erro, req, res, next) => {
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'Pedido inválido.' });
  }
  next(erro);
});

const PORTA = Number(process.env.PORTA ?? 3000); // o .env já é lido pelo db.js
app.listen(PORTA, () => console.log(`API rodando em http://localhost:${PORTA}`));