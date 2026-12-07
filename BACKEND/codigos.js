// Códigos de 6 números enviados por SMS. Usado em dois lugares (cadastro do familiar e esqueci minha senha)
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { pool } from './db.js';

export const MINUTOS_VALIDADE_CODIGO = 10;
const SEGUNDOS_PARA_REENVIAR = 60; // evita mandar vários SMS seguidos
const MAXIMO_TENTATIVAS = 5;       // depois disso o código não vale mais 

export function caixaDeCodigos({ tabela, colunas, dicaErro }) {
  const onde = colunas.map((c) => `${c} = ?`).join(' AND ');

  return {
    // Quantos segundos ainda faltam para poder mandar outro SMS 
    async segundosParaEsperar(valores) {
      const [linhas] = await pool.execute(
        `SELECT TIMESTAMPDIFF(SECOND, enviado_em, NOW()) AS passou FROM ${tabela} WHERE ${onde}`,
        valores
      );
      const passou = linhas[0]?.passou;
      return passou === undefined ? 0 : Math.max(0, SEGUNDOS_PARA_REENVIAR - passou);
    },

    // Sorteia um código novo
    async gerar(valores) {
      // randomInt é o sorteio "seguro" do Node
      const codigo = String(randomInt(0, 1000000)).padStart(6, '0');
      // Guardado como hash
      const codigoHash = await bcrypt.hash(codigo, 10);
      await pool.execute(
        `INSERT INTO ${tabela} (${colunas.join(', ')}, codigo_hash, tentativas, enviado_em, expira_em)
         VALUES (${colunas.map(() => '?').join(', ')}, ?, 0, NOW(), NOW() + INTERVAL ${MINUTOS_VALIDADE_CODIGO} MINUTE)
         ON DUPLICATE KEY UPDATE codigo_hash = VALUES(codigo_hash), tentativas = 0,
           enviado_em = VALUES(enviado_em), expira_em = VALUES(expira_em)`,
        [...valores, codigoHash]
      );
      return codigo;
    },

    // Confere o código digitado. Devolve null se estiver certo, ou a mensagem de erro.
    async conferir(valores, codigo) {
      if (String(codigo ?? '').length !== 6) return 'Digite os 6 números do código.';

      const [linhas] = await pool.execute(
        `SELECT id, codigo_hash, tentativas FROM ${tabela} WHERE ${onde} AND expira_em > NOW()`,
        valores
      );
      const pedido = linhas[0];
      if (!pedido || pedido.tentativas >= MAXIMO_TENTATIVAS) {
        return 'Esse código venceu. Toque em "Enviar outro código".';
      }

      if (!(await bcrypt.compare(codigo, pedido.codigo_hash))) {
        await pool.execute(`UPDATE ${tabela} SET tentativas = tentativas + 1 WHERE id = ?`, [pedido.id]);
        const restam = MAXIMO_TENTATIVAS - pedido.tentativas - 1;
        return restam > 0
          ? `Código errado. ${dicaErro} (${restam} ${restam === 1 ? 'tentativa' : 'tentativas'}).`
          : 'Código errado. Toque em "Enviar outro código".';
      }
      return null;
    },

    // Apaga o pedido (código usado, ou SMS que não chegou). 
    apagar(valores, conexao = pool) {
      return conexao.execute(`DELETE FROM ${tabela} WHERE ${onde}`, valores);
    },
  };
}
