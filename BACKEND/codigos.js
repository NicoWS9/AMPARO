// Códigos de 6 números enviados por SMS. Usado em dois lugares:
//   - cadastro do familiar (o código vai para o celular do idoso)      -> tabela codigos_vinculo
//   - "esqueci minha senha" (o código vai para o celular da própria pessoa) -> tabela codigos_senha
// As regras são as mesmas nos dois, por isso ficam juntas aqui.
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { pool } from './db.js';

export const MINUTOS_VALIDADE_CODIGO = 10;
const SEGUNDOS_PARA_REENVIAR = 60; // evita mandar vários SMS seguidos (cada SMS custa)
const MAXIMO_TENTATIVAS = 5;       // depois disso o código não vale mais (evita "chutar")

// Cria uma "caixa de códigos": uma tabela + as colunas (telefones) que identificam cada pedido.
//   tabela    - nome da tabela (só nomes fixos do código, nunca algo vindo do app)
//   colunas   - ex.: ['telefone'] ou ['telefone_acompanhado', 'telefone_familiar']
//   dicaErro  - complemento da mensagem de código errado (ex.: 'Confira o SMS')
// Uma linha por pedido: pedir um código novo substitui o anterior.
export function caixaDeCodigos({ tabela, colunas, dicaErro }) {
  const onde = colunas.map((c) => `${c} = ?`).join(' AND ');

  // Cria a tabela se ainda não existir (assim funciona em qualquer computador sem rodar SQL na mão)
  pool
    .execute(
      `CREATE TABLE IF NOT EXISTS ${tabela} (
        id INT AUTO_INCREMENT PRIMARY KEY,
        ${colunas.map((c) => `${c} VARCHAR(11) NOT NULL,`).join('\n')}
        codigo_hash VARCHAR(255) NOT NULL,
        tentativas TINYINT NOT NULL DEFAULT 0,
        enviado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        expira_em DATETIME NOT NULL,
        UNIQUE KEY pedido (${colunas.join(', ')})
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    )
    .catch((erro) => console.error(`Não foi possível criar a tabela ${tabela}:`, erro.code ?? erro.message));

  return {
    // Quantos segundos ainda faltam para poder mandar outro SMS (0 = pode mandar)
    async segundosParaEsperar(valores) {
      const [linhas] = await pool.execute(
        `SELECT TIMESTAMPDIFF(SECOND, enviado_em, NOW()) AS passou FROM ${tabela} WHERE ${onde}`,
        valores
      );
      const passou = linhas[0]?.passou;
      return passou === undefined ? 0 : Math.max(0, SEGUNDOS_PARA_REENVIAR - passou);
    },

    // Sorteia um código novo, guarda o hash e devolve o código (para ir no SMS)
    async gerar(valores) {
      // randomInt é o sorteio "seguro" do Node (não dá para adivinhar como o Math.random)
      const codigo = String(randomInt(0, 1000000)).padStart(6, '0');
      // Guardado como hash (igual à senha): quem olhar o banco não vê o número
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

    // Apaga o pedido (código usado, ou SMS que não chegou). `conexao` permite apagar dentro de uma transação.
    apagar(valores, conexao = pool) {
      return conexao.execute(`DELETE FROM ${tabela} WHERE ${onde}`, valores);
    },
  };
}
