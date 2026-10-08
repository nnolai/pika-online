-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- 主機： localhost
-- 產生時間： 2026 年 06 月 19 日 19:21
-- 伺服器版本： 10.7.3-MariaDB
-- PHP 版本： 7.3.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- 資料庫： `molai_game`
--

-- --------------------------------------------------------

--
-- 資料表結構 `Player_Inventory`
--

CREATE TABLE `Player_Inventory` (
  `instance_id` int(11) NOT NULL,
  `username` varchar(255) DEFAULT NULL,
  `item_id` int(11) NOT NULL,
  `slot_id` int(11) DEFAULT NULL,
  `quantity` int(11) DEFAULT 1,
  `current_dur` int(11) DEFAULT 100,
  `max_dur` int(11) DEFAULT 100,
  `atk` int(11) DEFAULT 0,
  `def` int(11) DEFAULT 0,
  `ext_vit` int(11) DEFAULT 0,
  `ext_str` int(11) DEFAULT 0,
  `ext_tgh` int(11) DEFAULT 0,
  `ext_agi` int(11) DEFAULT 0,
  `ext_mag` int(11) DEFAULT 0,
  `creator_name` varchar(255) DEFAULT 'System',
  `acc_quality` tinyint(4) DEFAULT 0,
  `acc_level` tinyint(4) DEFAULT 1,
  `crit_rate` int(11) DEFAULT 0,
  `crit_dmg` int(11) DEFAULT 0,
  `hit_rate` int(11) DEFAULT 0,
  `evade_rate` int(11) DEFAULT 0,
  `ctr_rate` int(11) DEFAULT 0,
  `hp_regen` int(11) DEFAULT 0,
  `bon_vit` int(11) DEFAULT 0,
  `bon_str` int(11) DEFAULT 0,
  `bon_tgh` int(11) DEFAULT 0,
  `bon_agi` int(11) DEFAULT 0,
  `bon_mag` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- 傾印資料表的資料 `Player_Inventory`
--

INSERT INTO `Player_Inventory` (`instance_id`, `username`, `item_id`, `slot_id`, `quantity`, `current_dur`, `max_dur`, `atk`, `def`, `ext_vit`, `ext_str`, `ext_tgh`, `ext_agi`, `ext_mag`, `creator_name`) VALUES
(2, 'momo', 401, 4, 98, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System'),
(3, 'momo', 0, 2, 13, 1, 1, 0, 0, 0, 0, 0, 0, 0, 'System'),
(5, '989898', 201, 0, 16, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System'),
(6, 'James', 201, 0, 12, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System'),
(7, 'momo', 2, 22, 1, 120, 120, 0, 0, 0, 0, 0, 0, 0, 'System'),
(10, 'ooiop7890', 201, 0, 4, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System'),
(12, 'momo', 201, 0, 22, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System'),
(14, 'Laikachun', 201, 0, 3, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System'),
(15, 'pk123', 201, 0, 3, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System');

-- --------------------------------------------------------

--
-- 資料表結構 `Player_Pets`
--

CREATE TABLE `Player_Pets` (
  `pet_id` int(11) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `monster_id` varchar(50) NOT NULL,
  `pet_name` varchar(255) NOT NULL,
  `creator_name` varchar(255) DEFAULT NULL,
  `level` int(11) NOT NULL DEFAULT 1,
  `hp` int(11) DEFAULT NULL,
  `mp` int(11) DEFAULT NULL,
  `max_hp` int(11) DEFAULT NULL,
  `max_mp` int(11) DEFAULT NULL,
  `exp` int(11) DEFAULT 0,
  `bp` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 0,
  `ai_commands` text DEFAULT NULL,
  `scale` decimal(3,2) NOT NULL DEFAULT 1.00,
  `skin` varchar(64) DEFAULT NULL,
  `monster_attrs_json` text DEFAULT NULL,
  `skills_json` text DEFAULT NULL,
  `captured_level` int(11) NOT NULL DEFAULT 1,
  `captured_hp` int(11) DEFAULT NULL,
  `captured_mp` int(11) DEFAULT NULL,
  `captured_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- 傾印資料表的資料 `Player_Pets`
--

INSERT INTO `Player_Pets` (`pet_id`, `owner_id`, `monster_id`, `pet_name`, `creator_name`, `level`, `hp`, `mp`, `exp`, `bp`, `is_active`, `ai_commands`) VALUES
(1, 1, 'monster_002', '妖嫰曼陀羅', 'momo', 1, 185, 396, 0, '{\"vit\":23,\"str\":8,\"tgh\":16,\"agi\":13,\"mag\":42}', 0, '[\"force_attack\",\"standby\",\"defense\",\"force_standby\",\"force_defense\",\"force_attack\",\"defense\",\"attack\",\"attack\",\"attack\",\"standby\",\"attack\",\"attack\",\"attack\",\"defense\",\"force_standby\",\"attack\",\"defense\",\"force_defense\",\"attack\"]'),
(2, 1, 'monster_041', '地穴幼龍', 'momo', 5, 257, 242, 175, '{\"vit\":37,\"str\":34,\"tgh\":32,\"agi\":11,\"mag\":12}', 1, '[\"force_attack\",\"attack\",\"force_defense\",\"force_standby\",\"force_attack\",\"attack\",\"defense\",\"defense\",\"attack\",\"attack\",\"attack\",\"attack\",\"force_defense\",\"defense\",\"attack\",\"attack\",\"defense\",\"force_standby\",\"standby\",\"standby\"]'),
(3, 1, 'monster_046', '翡翠幼龍', 'momo', 1, 208, 191, 0, '{\"vit\":33,\"str\":29,\"tgh\":28,\"agi\":20,\"mag\":16}', 0, '[\"standby\",\"force_defense\",\"defense\",\"attack\",\"force_defense\",\"defense\",\"defense\",\"defense\",\"attack\",\"standby\",\"attack\",\"force_standby\",\"force_attack\",\"attack\",\"attack\",\"attack\",\"force_standby\",\"attack\",\"attack\",\"force_attack\"]'),
(4, 1, 'monster_051', 'Pkpl', 'momo', 1, 191, 398, 0, '{\"vit\":24,\"str\":8,\"tgh\":15,\"agi\":11,\"mag\":41}', 0, '[\"force_attack\",\"standby\",\"defense\",\"force_defense\",\"defense\",\"attack\",\"defense\",\"force_standby\",\"attack\",\"attack\",\"standby\",\"attack\",\"attack\",\"force_defense\",\"attack\",\"attack\",\"defense\",\"attack\",\"force_attack\",\"force_standby\"]'),
(6, 12, 'monster_045', '鋼鐵機械龍', 'pk123', 1, 113, 124, 0, '{\"vit\":37,\"str\":37,\"tgh\":40,\"agi\":5,\"mag\":0}', 0, '[\"standby\",\"attack\",\"defense\",\"standby\",\"force_standby\",\"attack\",\"force_defense\",\"force_defense\",\"attack\",\"attack\",\"defense\",\"force_standby\",\"force_attack\",\"attack\",\"defense\",\"attack\",\"attack\",\"attack\",\"force_attack\",\"defense\"]'),
(7, 12, 'monster_052', '幻影狼', 'pk123', 2, 113, 124, 5, '{\"vit\":15,\"str\":30,\"tgh\":7,\"agi\":38,\"mag\":0}', 1, '[\"attack\",\"force_defense\",\"force_standby\",\"attack\",\"defense\",\"force_attack\",\"defense\",\"attack\",\"attack\",\"attack\",\"force_attack\",\"force_standby\",\"attack\",\"attack\",\"attack\",\"defense\",\"defense\",\"standby\",\"standby\",\"force_defense\"]'),
(11, 12, 'monster_016', '寒冰苔蘚', 'pk123', 1, 113, 124, 0, '{\"vit\":33,\"str\":7,\"tgh\":30,\"agi\":3,\"mag\":12}', 0, '[\"attack\",\"force_standby\",\"force_defense\",\"force_attack\",\"attack\",\"defense\",\"attack\",\"attack\",\"attack\",\"force_standby\",\"defense\",\"force_attack\",\"standby\",\"attack\",\"standby\",\"attack\",\"defense\",\"defense\",\"attack\",\"force_defense\"]'),
(12, 12, 'monster_038', '潮汐海豹', 'pk123', 1, 113, 124, 0, '{\"vit\":40,\"str\":10,\"tgh\":20,\"agi\":5,\"mag\":10}', 0, '[\"force_attack\",\"force_standby\",\"defense\",\"force_defense\",\"attack\",\"defense\",\"defense\",\"standby\",\"attack\",\"attack\",\"attack\",\"attack\",\"force_defense\",\"standby\",\"defense\",\"attack\",\"attack\",\"force_attack\",\"force_standby\",\"attack\"]'),
(15, 15, 'monster_010', '吟遊詩人', '989898', 3, 232, 331, 24, '{\"vit\":20,\"str\":10,\"tgh\":15,\"agi\":20,\"mag\":20}', 0, '[\"attack\",\"force_attack\",\"force_defense\",\"standby\",\"attack\",\"attack\",\"force_defense\",\"defense\",\"force_standby\",\"attack\",\"defense\",\"attack\",\"defense\",\"defense\",\"attack\",\"standby\",\"force_standby\",\"force_attack\",\"attack\",\"attack\"]'),
(16, 15, 'monster_016', '寒冰苔蘚', '989898', 1, 248, 201, 0, '{\"vit\":33,\"str\":7,\"tgh\":30,\"agi\":3,\"mag\":12}', 0, '[\"force_standby\",\"attack\",\"force_attack\",\"attack\",\"attack\",\"defense\",\"defense\",\"defense\",\"force_attack\",\"force_standby\",\"force_defense\",\"attack\",\"defense\",\"attack\",\"attack\",\"standby\",\"force_defense\",\"attack\",\"standby\",\"attack\"]'),
(17, 15, 'monster_029', '潛水龍蝨', '989898', 4, 275, 188, 2, '{\"vit\":23,\"str\":20,\"tgh\":20,\"agi\":17,\"mag\":5}', 0, '[\"defense\",\"standby\",\"force_standby\",\"defense\",\"attack\",\"attack\",\"force_standby\",\"defense\",\"force_attack\",\"attack\",\"standby\",\"force_defense\",\"force_attack\",\"defense\",\"attack\",\"attack\",\"attack\",\"attack\",\"attack\",\"force_defense\"]'),
(21, 17, 'monster_027', '劇毒蠍子', 'Griselda', 1, 224, 100, 0, '{\"vit\":25,\"str\":28,\"tgh\":25,\"agi\":7,\"mag\":0}', 0, '[\"attack\",\"attack\",\"attack\",\"defense\",\"force_defense\",\"force_attack\",\"defense\",\"force_standby\",\"force_defense\",\"attack\",\"force_standby\",\"attack\",\"defense\",\"standby\",\"standby\",\"attack\",\"attack\",\"force_attack\",\"defense\",\"attack\"]'),
(22, 17, 'monster_029', '潛水龍蝨', 'Griselda', 1, 214, 142, 0, '{\"vit\":23,\"str\":20,\"tgh\":20,\"agi\":17,\"mag\":5}', 0, '[\"force_standby\",\"force_defense\",\"defense\",\"attack\",\"force_attack\",\"attack\",\"standby\",\"force_defense\",\"attack\",\"force_attack\",\"defense\",\"attack\",\"attack\",\"defense\",\"standby\",\"force_standby\",\"attack\",\"attack\",\"attack\",\"defense\"]'),
(23, 17, 'monster_001', '國度哥布林', 'Griselda', 2, 219, 205, 4, '{\"vit\":20,\"str\":25,\"tgh\":15,\"agi\":15,\"mag\":10}', 1, '[\"attack\",\"defense\",\"defense\",\"force_attack\",\"force_attack\",\"force_defense\",\"attack\",\"attack\",\"force_standby\",\"attack\",\"defense\",\"force_standby\",\"attack\",\"standby\",\"force_defense\",\"standby\",\"defense\",\"attack\",\"attack\",\"attack\"]'),
(26, 15, 'monster_027', '劇毒蠍子', '989898', 3, 267, 119, 13, '{\"vit\":25,\"str\":28,\"tgh\":25,\"agi\":7,\"mag\":0}', 0, '[\"force_attack\",\"defense\",\"force_standby\",\"force_attack\",\"standby\",\"force_defense\",\"defense\",\"attack\",\"attack\",\"attack\",\"attack\",\"attack\",\"standby\",\"force_defense\",\"attack\",\"attack\",\"defense\",\"force_standby\",\"defense\",\"attack\"]'),
(27, 1, 'monster_034', '劍齒虎', 'momo', 5, 303, 140, 133, '{\"vit\":25,\"str\":40,\"tgh\":13,\"agi\":12,\"mag\":0}', 0, '[\"standby\",\"force_attack\",\"attack\",\"defense\",\"force_defense\",\"force_standby\",\"attack\",\"attack\",\"attack\",\"standby\",\"defense\",\"force_defense\",\"attack\",\"attack\",\"attack\",\"defense\",\"force_standby\",\"attack\",\"defense\",\"force_attack\"]'),
(28, 22, 'monster_032', '疾風之狼', 'Kai19968', 2, 102, 124, 14, '{\"vit\":20,\"str\":27,\"tgh\":10,\"agi\":33,\"mag\":0}', 1, '[\"force_standby\",\"force_defense\",\"defense\",\"defense\",\"force_standby\",\"attack\",\"force_attack\",\"attack\",\"attack\",\"attack\",\"defense\",\"attack\",\"attack\",\"standby\",\"attack\",\"standby\",\"force_attack\",\"attack\",\"force_defense\",\"defense\"]'),
(29, 22, 'monster_027', '劇毒蠍子', 'Kai19968', 1, 113, 124, 0, '{\"vit\":25,\"str\":28,\"tgh\":25,\"agi\":7,\"mag\":0}', 0, '[\"defense\",\"force_defense\",\"defense\",\"attack\",\"attack\",\"standby\",\"attack\",\"attack\",\"attack\",\"force_standby\",\"attack\",\"force_standby\",\"defense\",\"standby\",\"attack\",\"force_defense\",\"force_attack\",\"attack\",\"force_attack\",\"defense\"]'),
(30, 22, 'monster_018', '迷幻大王花', 'Kai19968', 1, 113, 124, 0, '{\"vit\":23,\"str\":3,\"tgh\":13,\"agi\":7,\"mag\":39}', 0, '[\"force_standby\",\"force_standby\",\"attack\",\"defense\",\"defense\",\"attack\",\"force_defense\",\"attack\",\"attack\",\"standby\",\"force_attack\",\"standby\",\"force_attack\",\"defense\",\"attack\",\"attack\",\"attack\",\"defense\",\"attack\",\"force_defense\"]'),
(31, 22, 'monster_026', '幻紫蝴蝶', 'Kai19968', 1, 113, 124, 0, '{\"vit\":10,\"str\":0,\"tgh\":5,\"agi\":25,\"mag\":45}', 0, '[\"attack\",\"force_standby\",\"force_defense\",\"attack\",\"standby\",\"attack\",\"standby\",\"force_attack\",\"defense\",\"defense\",\"force_attack\",\"attack\",\"attack\",\"attack\",\"attack\",\"attack\",\"force_defense\",\"force_standby\",\"defense\",\"defense\"]'),
(32, 22, 'monster_038', '潮汐海豹', 'Kai19968', 1, 113, 124, 0, '{\"vit\":40,\"str\":10,\"tgh\":20,\"agi\":5,\"mag\":10}', 0, '[\"force_defense\",\"defense\",\"defense\",\"attack\",\"defense\",\"defense\",\"standby\",\"attack\",\"attack\",\"attack\",\"force_attack\",\"attack\",\"force_standby\",\"attack\",\"standby\",\"attack\",\"force_defense\",\"force_attack\",\"force_standby\",\"attack\"]'),
(33, 22, 'monster_039', '雷鳴金剛', 'Kai19968', 1, 113, 124, 0, '{\"vit\":30,\"str\":35,\"tgh\":15,\"agi\":10,\"mag\":0}', 0, '[\"force_defense\",\"attack\",\"attack\",\"force_standby\",\"attack\",\"standby\",\"standby\",\"force_attack\",\"attack\",\"attack\",\"force_defense\",\"force_standby\",\"attack\",\"defense\",\"defense\",\"defense\",\"attack\",\"defense\",\"attack\",\"force_attack\"]'),
(34, 23, 'monster_050', '混沌龍', 'Rouge', 3, 103, 124, 3, '{\"vit\":35,\"str\":35,\"tgh\":35,\"agi\":5,\"mag\":5}', 0, '[\"defense\",\"force_attack\",\"attack\",\"defense\",\"attack\",\"attack\",\"attack\",\"force_standby\",\"attack\",\"force_defense\",\"force_attack\",\"attack\",\"force_defense\",\"defense\",\"force_standby\",\"attack\",\"defense\",\"standby\",\"attack\",\"standby\"]'),
(35, 23, 'monster_021', '虎紋大黃蜂', 'Rouge', 1, 113, 124, 0, '{\"vit\":10,\"str\":30,\"tgh\":5,\"agi\":40,\"mag\":0}', 0, '[\"force_standby\",\"attack\",\"force_defense\",\"standby\",\"force_defense\",\"attack\",\"defense\",\"defense\",\"force_attack\",\"attack\",\"attack\",\"attack\",\"defense\",\"force_standby\",\"defense\",\"force_attack\",\"standby\",\"attack\",\"attack\",\"attack\"]'),
(38, 23, 'monster_036', '幻影豹', 'Rouge', 1, 113, 124, 0, '{\"vit\":15,\"str\":30,\"tgh\":7,\"agi\":38,\"mag\":0}', 0, '[\"standby\",\"defense\",\"force_attack\",\"force_defense\",\"defense\",\"attack\",\"attack\",\"attack\",\"standby\",\"attack\",\"defense\",\"force_defense\",\"defense\",\"attack\",\"attack\",\"force_standby\",\"attack\",\"force_attack\",\"force_standby\",\"attack\"]'),
(43, 23, 'monster_047', '烈陽龍', 'Rouge', 1, 113, 124, 0, '{\"vit\":30,\"str\":40,\"tgh\":15,\"agi\":15,\"mag\":15}', 1, '[\"attack\",\"attack\",\"force_standby\",\"attack\",\"force_standby\",\"standby\",\"attack\",\"defense\",\"defense\",\"attack\",\"force_attack\",\"defense\",\"force_attack\",\"attack\",\"force_defense\",\"standby\",\"attack\",\"attack\",\"force_defense\",\"defense\"]'),
(45, 10, 'monster_052', '幻影狼', 'James', 1, 183, 100, 0, '{\"vit\":15,\"str\":30,\"tgh\":7,\"agi\":38,\"mag\":0}', 0, '[\"attack\",\"standby\",\"force_defense\",\"force_attack\",\"defense\",\"force_attack\",\"attack\",\"force_defense\",\"standby\",\"attack\",\"attack\",\"attack\",\"attack\",\"defense\",\"defense\",\"attack\",\"force_standby\",\"force_standby\",\"defense\",\"attack\"]'),
(47, 10, 'monster_044', '雲端神龍 Ja', 'James', 1, 190, 220, 0, '{\"vit\":25,\"str\":20,\"tgh\":20,\"agi\":35,\"mag\":20}', 0, '[\"standby\",\"defense\",\"force_standby\",\"defense\",\"attack\",\"attack\",\"attack\",\"attack\",\"attack\",\"defense\",\"force_defense\",\"force_defense\",\"force_standby\",\"force_attack\",\"attack\",\"attack\",\"defense\",\"standby\",\"attack\",\"force_attack\"]'),
(49, 10, 'monster_054', '黃金飛龍', 'James', 1, 190, 199, 0, '{\"vit\":30,\"str\":35,\"tgh\":30,\"agi\":30,\"mag\":20}', 0, '[\"standby\",\"attack\",\"attack\",\"attack\",\"force_standby\",\"force_standby\",\"defense\",\"force_defense\",\"force_attack\",\"attack\",\"defense\",\"standby\",\"defense\",\"attack\",\"attack\",\"defense\",\"attack\",\"force_defense\",\"attack\",\"force_attack\"]'),
(55, 10, 'monster_021', '虎紋大黃蜂', 'James', 1, 167, 100, 0, '{\"vit\":10,\"str\":30,\"tgh\":5,\"agi\":40,\"mag\":0}', 1, '[\"force_standby\",\"attack\",\"attack\",\"attack\",\"defense\",\"force_attack\",\"defense\",\"defense\",\"attack\",\"attack\",\"standby\",\"force_standby\",\"defense\",\"force_attack\",\"standby\",\"force_defense\",\"attack\",\"attack\",\"attack\",\"force_defense\"]'),
(63, 10, 'monster_018', '迷幻大王花', 'James', 1, 186, 244, 0, '{\"vit\":23,\"str\":3,\"tgh\":13,\"agi\":7,\"mag\":39}', 0, '[\"attack\",\"force_attack\",\"force_standby\",\"attack\",\"force_defense\",\"attack\",\"attack\",\"defense\",\"standby\",\"force_attack\",\"attack\",\"attack\",\"defense\",\"defense\",\"force_defense\",\"attack\",\"standby\",\"defense\",\"attack\",\"force_standby\"]'),
(64, 10, 'monster_013', '烈焰食人花', 'James', 1, 186, 244, 0, '{\"vit\":25,\"str\":30,\"tgh\":10,\"agi\":15,\"mag\":5}', 0, '[\"defense\",\"force_defense\",\"force_standby\",\"attack\",\"attack\",\"attack\",\"force_standby\",\"force_attack\",\"attack\",\"defense\",\"attack\",\"standby\",\"attack\",\"force_attack\",\"force_defense\",\"defense\",\"attack\",\"defense\",\"standby\",\"attack\"]'),
(68, 25, 'monster_055', '機械飛龍', 'ooiop7890', 1, 186, 244, 0, '{\"vit\":35,\"str\":35,\"tgh\":35,\"agi\":35,\"mag\":35}', 0, '[\"attack\",\"attack\",\"force_defense\",\"standby\",\"attack\",\"force_standby\",\"defense\",\"force_attack\",\"standby\",\"attack\",\"attack\",\"attack\",\"defense\",\"defense\",\"force_attack\",\"force_standby\",\"attack\",\"defense\",\"attack\",\"force_defense\"]'),
(69, 25, 'monster_052', '幻影狼', 'ooiop7890', 1, 183, 100, 0, '{\"vit\":15,\"str\":30,\"tgh\":7,\"agi\":38,\"mag\":0}', 0, '[\"force_standby\",\"standby\",\"force_standby\",\"force_attack\",\"standby\",\"force_defense\",\"attack\",\"attack\",\"attack\",\"attack\",\"defense\",\"defense\",\"defense\",\"attack\",\"attack\",\"defense\",\"attack\",\"force_attack\",\"attack\",\"force_defense\"]'),
(70, 25, 'monster_027', '劇毒蠍子', 'ooiop7890', 1, 224, 100, 0, '{\"vit\":25,\"str\":28,\"tgh\":25,\"agi\":7,\"mag\":0}', 0, '[\"force_standby\",\"force_standby\",\"standby\",\"defense\",\"defense\",\"defense\",\"attack\",\"force_attack\",\"attack\",\"attack\",\"force_defense\",\"defense\",\"standby\",\"attack\",\"attack\",\"force_defense\",\"attack\",\"attack\",\"force_attack\",\"attack\"]'),
(75, 25, 'monster_048', '冰霜之翼', 'ooiop7890', 1, 192, 268, 0, '{\"vit\":27,\"str\":25,\"tgh\":20,\"agi\":20,\"mag\":28}', 0, '[\"defense\",\"defense\",\"attack\",\"attack\",\"force_standby\",\"attack\",\"force_defense\",\"attack\",\"force_defense\",\"attack\",\"defense\",\"standby\",\"attack\",\"force_standby\",\"attack\",\"attack\",\"force_attack\",\"defense\",\"standby\",\"force_attack\"]'),
(76, 25, 'monster_021', '啜我啲蜂蜜', 'ooiop7890', 3, 173, 110, 10, '{\"vit\":10,\"str\":30,\"tgh\":5,\"agi\":40,\"mag\":0}', 1, '[\"force_attack\",\"force_defense\",\"attack\",\"attack\",\"defense\",\"standby\",\"force_standby\",\"attack\",\"standby\",\"attack\",\"defense\",\"defense\",\"force_standby\",\"force_attack\",\"defense\",\"attack\",\"attack\",\"force_defense\",\"attack\",\"attack\"]'),
(77, 26, 'monster_009', '蠻族鬥士', 'Laikachun', 1, 261, 99, 0, '{\"vit\":35,\"str\":35,\"tgh\":10,\"agi\":5,\"mag\":0}', 0, '[\"force_standby\",\"force_attack\",\"defense\",\"attack\",\"attack\",\"attack\",\"standby\",\"force_defense\",\"defense\",\"standby\",\"attack\",\"attack\",\"force_standby\",\"defense\",\"defense\",\"force_defense\",\"force_attack\",\"attack\",\"attack\",\"attack\"]'),
(78, 26, 'monster_051', '賴尿俊', 'Laikachun', 2, 0, 420, 5, '{\"vit\":20,\"str\":5,\"tgh\":15,\"agi\":10,\"mag\":40}', 0, '[\"attack\",\"defense\",\"force_attack\",\"attack\",\"defense\",\"defense\",\"defense\",\"attack\",\"force_attack\",\"attack\",\"force_standby\",\"force_standby\",\"attack\",\"force_defense\",\"attack\",\"attack\",\"force_defense\",\"standby\",\"standby\",\"attack\"]'),
(79, 26, 'monster_039', '賴尿蝦', 'Laikachun', 1, 236, 100, 0, '{\"vit\":30,\"str\":35,\"tgh\":15,\"agi\":10,\"mag\":0}', 0, '[\"attack\",\"attack\",\"force_attack\",\"force_attack\",\"standby\",\"defense\",\"attack\",\"standby\",\"force_defense\",\"force_standby\",\"attack\",\"attack\",\"attack\",\"defense\",\"defense\",\"force_standby\",\"attack\",\"defense\",\"force_defense\",\"attack\"]'),
(80, 26, 'monster_030', '金屬甲蟲', 'Laikachun', 1, 226, 100, 0, '{\"vit\":27,\"str\":27,\"tgh\":30,\"agi\":6,\"mag\":0}', 0, '[\"attack\",\"defense\",\"attack\",\"attack\",\"force_attack\",\"defense\",\"attack\",\"force_attack\",\"attack\",\"force_defense\",\"standby\",\"force_defense\",\"defense\",\"attack\",\"force_standby\",\"standby\",\"attack\",\"attack\",\"force_standby\",\"defense\"]');

-- --------------------------------------------------------

--
-- 資料表結構 `Player_Skills`
--

CREATE TABLE `Player_Skills` (
  `player_skill_id` int(10) UNSIGNED NOT NULL,
  `char_id` int(11) NOT NULL COMMENT '對應 users.id',
  `skill_id` int(10) UNSIGNED NOT NULL,
  `level` tinyint(3) UNSIGNED NOT NULL DEFAULT 1,
  `exp` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `hotbar_slot` tinyint(3) UNSIGNED DEFAULT NULL COMMENT '戰鬥快捷欄 1-10，NULL=未裝',
  `learned_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- 資料表結構 `Skill_Definitions`
--

CREATE TABLE `Skill_Definitions` (
  `skill_id` int(10) UNSIGNED NOT NULL,
  `skill_key` varchar(64) NOT NULL COMMENT '程式用 key，如 ml_arrow_volley',
  `name` varchar(64) NOT NULL COMMENT '顯示名，如 亂射',
  `category` enum('battle','life') NOT NULL COMMENT 'battle=戰鬥, life=生活/生產',
  `sub_category` varchar(32) DEFAULT NULL COMMENT 'physical/magic/earth/mining 等',
  `max_level` tinyint(3) UNSIGNED NOT NULL DEFAULT 10,
  `base_mp_cost` smallint(5) UNSIGNED NOT NULL DEFAULT 0,
  `effect_id` varchar(64) DEFAULT NULL COMMENT '對應 skill_particle_effects.js 特效 id',
  `description` varchar(255) DEFAULT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- 資料表結構 `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `char_name` varchar(255) DEFAULT NULL,
  `skin_id` int(11) DEFAULT 0,
  `level` int(11) DEFAULT 1,
  `hp` int(11) DEFAULT 100,
  `mp` int(11) DEFAULT 50,
  `exp` int(11) DEFAULT 0,
  `bp_points` int(11) NOT NULL DEFAULT 0,
  `bp_data` text DEFAULT NULL,
  `ele_data` text DEFAULT NULL,
  `last_login` varchar(100) DEFAULT NULL,
  `last_ip` varchar(45) DEFAULT NULL,
  `max_hp` int(11) DEFAULT 100,
  `max_mp` int(11) DEFAULT 50,
  `gold` int(11) DEFAULT 0,
  `reputation` int(11) DEFAULT 0,
  `adv_rank` int(11) DEFAULT 1,
  `is_adventurer` tinyint(1) NOT NULL DEFAULT 0,
  `show_adv_title` tinyint(1) NOT NULL DEFAULT 1,
  `battle_pos` int(11) DEFAULT 1,
  `skill_slot_max` tinyint(3) UNSIGNED NOT NULL DEFAULT 10 COMMENT '可學技能上限，預設10，將來可擴至30'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- 傾印資料表的資料 `users`
--

INSERT INTO `users` (`id`, `username`, `password`, `char_name`, `skin_id`, `level`, `hp`, `mp`, `exp`, `bp_points`, `bp_data`, `ele_data`, `last_login`, `max_hp`, `max_mp`, `gold`, `reputation`, `adv_rank`, `battle_pos`, `skill_slot_max`) VALUES
(1, 'momo', 'timtim', '賴家俊', 2, 6, 140, 150, 815, 0, '{\"vit\":5,\"str\":45,\"tgh\":0,\"agi\":15,\"mag\":0}', '{\"earth\":0,\"water\":0,\"fire\":0,\"wind\":10}', '2026-05-12 14:48:50', 220, 150, 580, 0, 1, 1, 10),
(2, '333333', '333333333333', '多啦A美', 0, 1, 100, 50, 0, 0, '{\"vit\":5,\"str\":5,\"tgh\":5,\"agi\":5,\"mag\":20}', '{\"earth\":5,\"water\":5,\"fire\":0,\"wind\":0}', '2026-05-12 21:53:09', 100, 50, 0, 0, 1, 1, 10),
(3, 'hayjai', 'Heiyan100423', 'Hay', 0, 1, 100, 50, 0, 0, '{\"vit\":10,\"str\":10,\"tgh\":10,\"agi\":5,\"mag\":5}', '{\"earth\":0,\"water\":2,\"fire\":8,\"wind\":0}', '2026-05-12 13:12:35', 100, 50, 0, 0, 1, 1, 10),
(4, 'Bbqq', '123123', 'Bbqq', 0, 1, 100, 50, 0, 0, '{\"vit\":0,\"str\":30,\"tgh\":0,\"agi\":10,\"mag\":0}', '{\"earth\":0,\"water\":0,\"fire\":0,\"wind\":10}', '2026-05-10 03:38:07', 100, 50, 0, 0, 1, 1, 10),
(5, 'wedwed', 'timtim', 'Wedwed', 0, 1, 100, 50, 0, 0, '{\"vit\":0,\"str\":20,\"tgh\":5,\"agi\":15,\"mag\":0}', '{\"earth\":0,\"water\":10,\"fire\":0,\"wind\":0}', '2026-05-10 02:41:45', 100, 50, 0, 0, 1, 1, 10),
(6, 'pklai4', 'timtim', 'pklai4', 0, 1, 100, 50, 0, 0, NULL, NULL, '2026-05-09 18:47:34', 100, 50, 0, 0, 1, 1, 10),
(7, 'lalala', 'timtim', 'Lalala', 0, 1, 100, 50, 0, 0, '{\"vit\":0,\"str\":15,\"tgh\":17,\"agi\":8,\"mag\":0}', '{\"earth\":10,\"water\":0,\"fire\":0,\"wind\":0}', '2026-05-08 14:28:51', 100, 50, 0, 0, 1, 1, 10),
(8, 'ooiop789', 'ooiop789', 'ooiop789', 0, 1, 100, 50, 0, 0, NULL, NULL, '2026-05-08 11:41:23', 100, 50, 0, 0, 1, 1, 10),
(9, 'james11', '123456', 'ecurb', 0, 1, 100, 50, 0, 0, '{\"vit\":10,\"str\":10,\"tgh\":7,\"agi\":8,\"mag\":5}', '{\"earth\":0,\"water\":0,\"fire\":5,\"wind\":5}', '2026-05-06 16:05:23', 100, 50, 0, 0, 1, 1, 10),
(10, 'James', '123123', 'James', 0, 3, 192, 228, 60, 0, '{\"vit\":6,\"str\":10,\"tgh\":13,\"agi\":15,\"mag\":6}', '{\"earth\":5,\"water\":5,\"fire\":0,\"wind\":0}', '2026-05-06 08:42:55', 192, 228, 0, 0, 1, 3, 10),
(11, 'Bruce', '123456', 'Bruce', 0, 1, 100, 50, 0, 0, '{\"vit\":5,\"str\":10,\"tgh\":11,\"agi\":8,\"mag\":6}', '{\"earth\":0,\"water\":0,\"fire\":5,\"wind\":5}', '2026-05-04 16:09:20', 100, 50, 0, 0, 1, 1, 10),
(12, 'pk123', 'timtim', '踩', 0, 2, 78, 130, 11, 0, '{\"vit\":0,\"str\":45,\"tgh\":0,\"agi\":10,\"mag\":0}', '{\"earth\":0,\"water\":0,\"fire\":0,\"wind\":10}', '2026-05-12 23:25:32', 160, 130, 0, 0, 1, 1, 10),
(13, 'pkpk', 'timtim', 'bot00', 0, 1, 100, 50, 0, 0, '{\"vit\":40,\"str\":0,\"tgh\":0,\"agi\":0,\"mag\":0}', '{\"earth\":0,\"water\":10,\"fire\":0,\"wind\":0}', '2026-05-04 07:38:14', 100, 50, 0, 0, 1, 1, 10),
(14, 'qqqq', 'timtim', 'Bbq', 0, 1, 100, 50, 0, 0, '{\"vit\":2,\"str\":25,\"tgh\":0,\"agi\":13,\"mag\":0}', '{\"earth\":0,\"water\":10,\"fire\":0,\"wind\":0}', '2026-05-04 04:09:00', 100, 50, 0, 0, 1, 1, 10),
(15, '989898', 'timtim', '989898', 4, 3, 230, 120, 68, 0, '{\"vit\":10,\"str\":35,\"tgh\":0,\"agi\":5,\"mag\":0}', '{\"earth\":0,\"water\":10,\"fire\":0,\"wind\":0}', NULL, 230, 120, 0, 0, 1, 1, 10),
(16, '878787', 'timtim', NULL, 0, 1, 100, 50, 0, 0, NULL, NULL, NULL, 100, 50, 0, 0, 1, 1, 10),
(17, 'Griselda', 'Qwer1234', 'Da', 1, 1, 100, 50, 0, 0, '{\"vit\":10,\"str\":10,\"tgh\":5,\"agi\":10,\"mag\":5}', '{\"earth\":6,\"water\":4,\"fire\":0,\"wind\":0}', NULL, 100, 50, 0, 0, 1, 1, 10),
(18, 'boyboy33', '202419', 'Boy', 0, 1, 100, 50, 0, 0, '{\"vit\":5,\"str\":20,\"tgh\":10,\"agi\":5,\"mag\":0}', '{\"earth\":0,\"water\":0,\"fire\":10,\"wind\":0}', NULL, 100, 50, 0, 0, 1, 1, 10),
(19, 'Ting', 'Lam1995lky', 'Ting', 5, 1, 100, 50, 0, 0, '{\"vit\":2,\"str\":2,\"tgh\":7,\"agi\":2,\"mag\":27}', '{\"earth\":5,\"water\":5,\"fire\":0,\"wind\":0}', NULL, 100, 50, 0, 0, 1, 1, 10),
(20, 'Moses', 'Moses1016', '22465', 6, 1, 100, 50, 0, 0, '{\"vit\":10,\"str\":0,\"tgh\":30,\"agi\":0,\"mag\":0}', '{\"earth\":10,\"water\":0,\"fire\":0,\"wind\":0}', NULL, 100, 50, 0, 0, 1, 1, 10),
(21, '898989', 'timtim', 'Mpmpmp', 5, 1, 90, 820, 0, 0, '{\"vit\":0,\"str\":0,\"tgh\":0,\"agi\":0,\"mag\":40}', '{\"earth\":0,\"water\":10,\"fire\":0,\"wind\":0}', NULL, 90, 820, 0, 0, 1, 1, 10),
(22, 'Kai19968', 'kai19968', 'Kai', 3, 3, 100, 50, 3, 5, '{\"vit\":5,\"str\":35,\"tgh\":5,\"agi\":0,\"mag\":0}', '{\"earth\":0,\"water\":0,\"fire\":10,\"wind\":0}', NULL, 140, 65, 0, 0, 1, 1, 10),
(23, 'Rouge', 'gundam08', 'Rouge', 4, 1, 100, 50, 0, 0, '{\"vit\":5,\"str\":5,\"tgh\":0,\"agi\":30,\"mag\":0}', '{\"earth\":0,\"water\":0,\"fire\":0,\"wind\":10}', NULL, 100, 50, 0, 0, 1, 1, 10),
(24, '炸醬五小辣', 'clover', '炸醬五小辣', 3, 1, 100, 50, 0, 0, '{\"vit\":10,\"str\":10,\"tgh\":10,\"agi\":5,\"mag\":5}', '{\"earth\":5,\"water\":5,\"fire\":0,\"wind\":0}', NULL, 100, 50, 0, 0, 1, 1, 10),
(25, 'ooiop7890', 'Aa@852963963741', '淫邪哥布林', 8, 3, 130, 110, 20, 0, '{\"vit\":0,\"str\":20,\"tgh\":0,\"agi\":30,\"mag\":0}', '{\"earth\":0,\"water\":0,\"fire\":0,\"wind\":10}', NULL, 150, 120, 20, 0, 1, 1, 10),
(26, 'Laikachun', '90373512', '賴家醜', 7, 3, 0, 110, 20, 0, '{\"vit\":6,\"str\":44,\"tgh\":0,\"agi\":0,\"mag\":0}', '{\"earth\":0,\"water\":0,\"fire\":6,\"wind\":4}', NULL, 198, 120, 20, 0, 1, 1, 10);

--
-- 已傾印資料表的索引
--

--
-- 資料表索引 `Player_Inventory`
--
ALTER TABLE `Player_Inventory`
  ADD PRIMARY KEY (`instance_id`);

--
-- 資料表索引 `Player_Pets`
--
ALTER TABLE `Player_Pets`
  ADD PRIMARY KEY (`pet_id`),
  ADD KEY `fk_pets_owner` (`owner_id`);

--
-- 資料表索引 `Player_Skills`
--
ALTER TABLE `Player_Skills`
  ADD PRIMARY KEY (`player_skill_id`),
  ADD UNIQUE KEY `uq_char_skill` (`char_id`,`skill_id`),
  ADD UNIQUE KEY `uq_char_hotbar` (`char_id`,`hotbar_slot`),
  ADD KEY `idx_char_category` (`char_id`),
  ADD KEY `fk_ps_skill` (`skill_id`);

--
-- 資料表索引 `Skill_Definitions`
--
ALTER TABLE `Skill_Definitions`
  ADD PRIMARY KEY (`skill_id`),
  ADD UNIQUE KEY `uq_skill_key` (`skill_key`);

--
-- 資料表索引 `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_username` (`username`),
  ADD UNIQUE KEY `uq_char_name` (`char_name`);

--
-- 在傾印的資料表使用自動遞增(AUTO_INCREMENT)
--

--
-- 使用資料表自動遞增(AUTO_INCREMENT) `Player_Inventory`
--
ALTER TABLE `Player_Inventory`
  MODIFY `instance_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- 使用資料表自動遞增(AUTO_INCREMENT) `Player_Pets`
--
ALTER TABLE `Player_Pets`
  MODIFY `pet_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=81;

--
-- 使用資料表自動遞增(AUTO_INCREMENT) `Player_Skills`
--
ALTER TABLE `Player_Skills`
  MODIFY `player_skill_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- 使用資料表自動遞增(AUTO_INCREMENT) `Skill_Definitions`
--
ALTER TABLE `Skill_Definitions`
  MODIFY `skill_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- 使用資料表自動遞增(AUTO_INCREMENT) `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=27;

--
-- 已傾印資料表的限制式
--

--
-- 資料表的限制式 `Player_Pets`
--
ALTER TABLE `Player_Pets`
  ADD CONSTRAINT `fk_pets_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- 資料表的限制式 `Player_Skills`
--
ALTER TABLE `Player_Skills`
  ADD CONSTRAINT `fk_ps_char` FOREIGN KEY (`char_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_ps_skill` FOREIGN KEY (`skill_id`) REFERENCES `Skill_Definitions` (`skill_id`);
-- --------------------------------------------------------
--
-- 亡靈系統欄位 (Ghost Mode)
--
ALTER TABLE `users` ADD COLUMN `is_ghost` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否為亡靈';
ALTER TABLE `users` ADD COLUMN `ghost_floor` INT NOT NULL DEFAULT 0 COMMENT '亡靈所在層數 (map004)';
ALTER TABLE `users` ADD COLUMN `ghost_expire_at` DATETIME DEFAULT NULL COMMENT '亡靈狀態到期時間';
ALTER TABLE `users` ADD COLUMN `ghost_ai_enabled` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '亡靈AI托管是否啟用';

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
