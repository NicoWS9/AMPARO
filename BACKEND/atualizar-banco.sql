-- Deixa o banco "amparo" com tudo o que o projeto usa hoje.
-- Pode rodar nos dois notebooks e quantas vezes quiser: só cria o que falta,
-- não apaga nem troca nenhum dado.
-- Como usar: phpMyAdmin > clique no banco "amparo" > aba Importar > escolha este arquivo > Executar.
--
-- As tabelas codigos_senha, codigos_vinculo, emergencias, humores e lembretes não estão aqui
-- porque o próprio backend cria quando liga.

SET NAMES utf8mb4;

-- Duração do tratamento (vazio = uso contínuo)
ALTER TABLE medicamentos ADD COLUMN IF NOT EXISTS data_fim DATE NULL AFTER dias_semana;

-- Contatos de apoio
CREATE TABLE IF NOT EXISTS contatos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  nome VARCHAR(100) NOT NULL,
  telefone VARCHAR(11) NOT NULL,
  relacao VARCHAR(50) NULL,
  emergencia TINYINT(1) NOT NULL DEFAULT 0,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_usuario (usuario_id),
  CONSTRAINT contatos_ibfk_1 FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Exercícios (os dados do vídeo o backend busca no YouTube)
CREATE TABLE IF NOT EXISTS exercicios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(100) NOT NULL,
  nivel VARCHAR(20) NOT NULL DEFAULT 'Fácil',
  icone VARCHAR(50) NOT NULL,
  busca VARCHAR(150) NULL,
  youtube_id VARCHAR(20) NULL,
  titulo_video VARCHAR(200) NULL,
  canal VARCHAR(100) NULL,
  miniatura_url VARCHAR(255) NULL,
  duracao_segundos INT NULL,
  atualizado_em DATETIME NULL,
  ordem INT NOT NULL DEFAULT 0,
  ativo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- INSERT IGNORE: se o exercício com esse id já existe, deixa como está
INSERT IGNORE INTO exercicios (id, titulo, nivel, icone, busca, ordem) VALUES
  (1, 'Respiração profunda', 'Fácil', 'weather-windy', 'exercício de respiração profunda para idosos', 1),
  (2, 'Alongamento sentada', 'Fácil', 'human-handsup', 'alongamento sentado na cadeira para idosos', 2),
  (3, 'Caminhada leve', 'Fácil', 'walk', 'caminhada leve em casa para idosos', 3);

-- Ficha médica (uma por pessoa)
CREATE TABLE IF NOT EXISTS ficha_medica (
  usuario_id INT NOT NULL PRIMARY KEY,
  alergias TEXT NULL,
  tipo_sanguineo VARCHAR(3) NULL,
  condicoes TEXT NULL,
  plano VARCHAR(120) NULL,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Liga a ficha ao usuário: apagar a conta apaga a ficha junto
ALTER TABLE ficha_medica
  ADD CONSTRAINT ficha_medica_ibfk_1 FOREIGN KEY IF NOT EXISTS (usuario_id)
  REFERENCES usuarios (id) ON DELETE CASCADE;
