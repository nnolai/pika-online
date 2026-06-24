-- 好友系統資料表（molai_game）
-- 在 phpMyAdmin 選 molai_game 後執行

CREATE TABLE IF NOT EXISTS `Player_Friends` (
  `friendship_id` int(11) NOT NULL AUTO_INCREMENT,
  `char_id` int(11) NOT NULL,
  `friend_char_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`friendship_id`),
  UNIQUE KEY `uq_friend_pair` (`char_id`,`friend_char_id`),
  KEY `idx_char_id` (`char_id`),
  KEY `idx_friend_char_id` (`friend_char_id`),
  CONSTRAINT `fk_pf_char` FOREIGN KEY (`char_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pf_friend` FOREIGN KEY (`friend_char_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `Player_Friend_Messages` (
  `message_id` int(11) NOT NULL AUTO_INCREMENT,
  `from_char_id` int(11) NOT NULL,
  `to_char_id` int(11) NOT NULL,
  `body` varchar(200) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`message_id`),
  KEY `idx_msg_pair` (`from_char_id`,`to_char_id`),
  KEY `idx_msg_to` (`to_char_id`,`is_read`),
  CONSTRAINT `fk_pfm_from` FOREIGN KEY (`from_char_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pfm_to` FOREIGN KEY (`to_char_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
