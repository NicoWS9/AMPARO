-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Tempo de geração: 17/11/2026 às 03:05
-- Versão do servidor: 10.4.32-MariaDB
-- Versão do PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Banco de dados: `amparo`
--

-- --------------------------------------------------------

--
-- Estrutura para tabela `usuarios`
--

CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL,
  `nome` varchar(150) DEFAULT NULL,
  `telefone` varchar(11) DEFAULT NULL,
  `email` varchar(320) DEFAULT NULL,
  `senha_hash` varchar(255) DEFAULT NULL,
  `perfil` enum('usuario','familia') NOT NULL,
  `data_nascimento` date DEFAULT NULL,
  `criado_em` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `usuarios`
--

INSERT INTO `usuarios` (`id`, `nome`, `telefone`, `email`, `senha_hash`, `perfil`, `data_nascimento`, `criado_em`) VALUES
(1, 'Maria Eduarda', '11911111111', NULL, '$2b$10$M7uRlUpl/g8bSFRW.0SvMeoEkgZ7GeeOyyQtlv.xGB4zs6zRWfaAm', 'usuario', '1988-05-02', '2026-11-16 22:43:52'),
(2, 'Carlos Jose', '11911111121', NULL, '$2b$10$V.Ww5MTtNRZOry3PPlzBOO3del6IKooWlV7ekuXEM1Qq6dcwPNj9e', 'familia', NULL, '2026-11-16 22:44:44');

-- --------------------------------------------------------

--
-- Estrutura para tabela `vinculos_familia`
--

CREATE TABLE `vinculos_familia` (
  `id` int(11) NOT NULL,
  `acompanhado_id` int(11) NOT NULL,
  `familiar_id` int(11) NOT NULL,
  `parentesco` varchar(50) DEFAULT NULL,
  `recebe_alertas` tinyint(1) NOT NULL DEFAULT 1,
  `criado_em` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `vinculos_familia`
--

INSERT INTO `vinculos_familia` (`id`, `acompanhado_id`, `familiar_id`, `parentesco`, `recebe_alertas`, `criado_em`) VALUES
(1, 1, 2, 'Filho(a)', 1, '2026-11-16 22:44:44');

--
-- Índices para tabelas despejadas
--

--
-- Índices de tabela `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id`);

--
-- Índices de tabela `vinculos_familia`
--
ALTER TABLE `vinculos_familia`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_vinculo` (`acompanhado_id`,`familiar_id`),
  ADD KEY `familiar_id` (`familiar_id`);

--
-- AUTO_INCREMENT para tabelas despejadas
--

--
-- AUTO_INCREMENT de tabela `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de tabela `vinculos_familia`
--
ALTER TABLE `vinculos_familia`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Restrições para tabelas despejadas
--

--
-- Restrições para tabelas `vinculos_familia`
--
ALTER TABLE `vinculos_familia`
  ADD CONSTRAINT `vinculos_familia_ibfk_1` FOREIGN KEY (`acompanhado_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `vinculos_familia_ibfk_2` FOREIGN KEY (`familiar_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
