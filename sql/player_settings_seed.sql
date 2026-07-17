-- 玩家系統設定（molai_game）
-- 在 phpMyAdmin 選 molai_game 後執行

CREATE TABLE IF NOT EXISTS `Player_Settings` (
  `char_id` int(11) NOT NULL,
  `bgm_volume` tinyint(3) UNSIGNED NOT NULL DEFAULT 5,
  `sfx_volume` tinyint(3) UNSIGNED NOT NULL DEFAULT 5,
  `party_invite` varchar(16) NOT NULL DEFAULT 'always',
  `trade_invite` varchar(16) NOT NULL DEFAULT 'always',
  `pvp_invite` varchar(16) NOT NULL DEFAULT 'ask',
  `friend_invite` varchar(16) NOT NULL DEFAULT 'always',
  `opening_camera` varchar(16) NOT NULL DEFAULT 'default',
  `enemy_select_camera` varchar(8) NOT NULL DEFAULT 'on',
  `battle_camera` varchar(16) NOT NULL DEFAULT 'default',
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`char_id`),
  CONSTRAINT `fk_ps_char` FOREIGN KEY (`char_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
