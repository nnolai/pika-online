-- 守衛送水每日任務（每日早上 6 點重置，每位守衛各一次）
CREATE TABLE IF NOT EXISTS `Player_Daily_Quests` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `char_id` int(11) NOT NULL,
  `quest_key` varchar(64) NOT NULL,
  `period_key` varchar(16) NOT NULL COMMENT 'YYYY-MM-DD（以 UTC+8 每日 06:00 為界）',
  `completed_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_char_quest_period` (`char_id`, `quest_key`, `period_key`),
  KEY `idx_char_period` (`char_id`, `period_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
