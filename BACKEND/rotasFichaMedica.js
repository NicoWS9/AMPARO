// Rotas da ficha médica (só o idoso).
import { Router } from 'express';
import { pool } from './db.js';

const TIPOS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Recebe do server.js os "porteiros" que já existem lá
export default function rotasFichaMedica(autenticar, somenteUsuario) {
  const rotas = Router();
  rotas.use('/ficha-medica', autenticar, somenteUsuario);

  rotas.get('/ficha-medica', async (req, res) => {
    try {
      const [linhas] = await pool.query(
        'SELECT alergias, tipo_sanguineo, condicoes, plano FROM ficha_medica WHERE usuario_id = ?',
        [req.usuario.id]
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

  rotas.put('/ficha-medica', async (req, res) => {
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
        [req.usuario.id, alergias.trim(), tipoSanguineo || null, condicoes.trim(), plano.trim()]
      );
      res.json({ mensagem: 'Ficha médica salva.' });
    } catch (erro) {
      console.error('Erro ao salvar ficha médica:', erro);
      res.status(500).json({ erro: 'Não foi possível salvar a ficha médica.' });
    }
  });

  return rotas;
}
