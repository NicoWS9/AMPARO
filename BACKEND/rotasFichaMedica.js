// Rotas da ficha médica. Coloque este arquivo na pasta do backend (C:\dev\BACKEND).
// GET /ficha-medica  -> devolve a ficha de quem está logado
// PUT /ficha-medica  -> cria ou atualiza a ficha de quem está logado
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';

const rotas = Router();
const TIPOS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Confere o token enviado pelo app e descobre quem é o usuário.
// Se o seu server.js já tiver uma função assim (por exemplo "autenticar"),
// pode usar a sua no lugar desta.
function exigirLogin(req, res, next) {
  const cabecalho = req.headers.authorization ?? '';
  const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : null;
  if (!token) return res.status(401).json({ erro: 'Faça login para continuar.' });
  try {
    // Troque JWT_SECRET pelo nome que você usa no seu .env
    const dados = jwt.verify(token, process.env.JWT_SECRET);
    req.usuarioId = dados.id ?? dados.sub ?? dados.usuarioId;
    if (!req.usuarioId) throw new Error('Token sem id');
    next();
  } catch {
    return res.status(401).json({ erro: 'Sessão expirada. Entre de novo.' });
  }
}

rotas.get('/ficha-medica', exigirLogin, async (req, res) => {
  try {
    const [linhas] = await pool.query(
      'SELECT alergias, tipo_sanguineo, condicoes, plano FROM ficha_medica WHERE usuario_id = ?',
      [req.usuarioId]
    );
    const f = linhas[0];
    res.json({
      ficha: {
        alergias: f?.alergias ?? '',
        tipoSanguineo: f?.tipo_sanguineo ?? '',
        condicoes: f?.condicoes ?? '',
        plano: f?.plano ?? '',
      },
    });
  } catch (erro) {
    console.error('Erro ao buscar ficha médica:', erro);
    res.status(500).json({ erro: 'Não foi possível buscar a ficha médica.' });
  }
});

rotas.put('/ficha-medica', exigirLogin, async (req, res) => {
  const { alergias = '', tipoSanguineo = '', condicoes = '', plano = '' } = req.body ?? {};

  // Validação simples
  const campos = {};
  if (typeof alergias !== 'string' || alergias.length > 1000) campos.alergias = 'Texto muito longo.';
  if (typeof condicoes !== 'string' || condicoes.length > 1000) campos.condicoes = 'Texto muito longo.';
  if (typeof plano !== 'string' || plano.length > 120) campos.plano = 'Nome muito longo.';
  if (tipoSanguineo && !TIPOS.includes(tipoSanguineo)) campos.tipoSanguineo = 'Tipo sanguíneo inválido.';
  if (Object.keys(campos).length > 0) {
    return res.status(400).json({ erro: 'Confira os campos da ficha.', campos });
  }

  try {
    await pool.query(
      `INSERT INTO ficha_medica (usuario_id, alergias, tipo_sanguineo, condicoes, plano)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         alergias = VALUES(alergias),
         tipo_sanguineo = VALUES(tipo_sanguineo),
         condicoes = VALUES(condicoes),
         plano = VALUES(plano)`,
      [req.usuarioId, alergias.trim(), tipoSanguineo || null, condicoes.trim(), plano.trim()]
    );
    res.json({ mensagem: 'Ficha médica salva.' });
  } catch (erro) {
    console.error('Erro ao salvar ficha médica:', erro);
    res.status(500).json({ erro: 'Não foi possível salvar a ficha médica.' });
  }
});

export default rotas;