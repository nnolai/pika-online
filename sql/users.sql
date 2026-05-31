
-- SQLite compatible version of users.sql

-- Drop the table if it exists to ensure a clean setup
DROP TABLE IF EXISTS `users`;

-- Create the table with SQLite-compatible syntax
CREATE TABLE `users` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `username` TEXT NOT NULL UNIQUE,
  `password` TEXT NOT NULL,
  `char_name` TEXT UNIQUE,
  `skin_id` INTEGER DEFAULT 0,
  `level` INTEGER DEFAULT 1,
  `hp` INTEGER DEFAULT 100,
  `mp` INTEGER DEFAULT 50,
  `exp` INTEGER DEFAULT 0,
  `bp_points` INTEGER NOT NULL DEFAULT 0,
  `bp_data` TEXT, -- JSON stored as TEXT
  `ele_data` TEXT, -- JSON stored as TEXT
  `last_login` TEXT, -- Using TEXT for datetime
  `max_hp` INTEGER DEFAULT 100,
  `max_mp` INTEGER DEFAULT 50,
  `gold` INTEGER DEFAULT 0,
  `reputation` INTEGER DEFAULT 0,
  `adv_rank` INTEGER DEFAULT 1
);

-- Insert data
INSERT INTO `users` (`id`, `username`, `password`, `char_name`, `skin_id`, `level`, `hp`, `mp`, `exp`, `bp_points`, `bp_data`, `ele_data`, `last_login`, `max_hp`, `max_mp`, `gold`, `reputation`, `adv_rank`) VALUES
(1, 'momo', 'timtim', '賴家俊', 2, 4, 120, 50, 68, 0, '{"vit":5,"str":35,"tgh":0,"agi":15,"mag":0}', '{"earth":0,"water":0,"fire":0,"wind":10}', '2026-05-12 14:48:50', 130, 60, 0, 0, 1),
(2, 'qqqq', 'timtim', 'Bbq', 1, 1, 100, 50, 0, 0, '{"vit":2,"str":25,"tgh":0,"agi":13,"mag":0}', '{"earth":0,"water":10,"fire":0,"wind":0}', '2026-05-04 04:09:00', 100, 50, 0, 0, 1),
(3, 'pkpk', 'timtim', 'bot00', 1, 1, 100, 50, 0, 0, '{"vit":40,"str":0,"tgh":0,"agi":0,"mag":0}', '{"earth":0,"water":10,"fire":0,"wind":0}', '2026-05-04 07:38:14', 100, 50, 0, 0, 1),
(4, 'pk123', 'timtim', '踩', 3, 3, 163, 50, 3, 0, '{"vit":0,"str":40,"tgh":0,"agi":10,"mag":0}', '{"earth":0,"water":0,"fire":0,"wind":10}', '2026-05-12 23:25:32', 100, 60, 0, 0, 1),
(5, 'Bruce', '123456', 'Bruce', 0, 1, 100, 50, 0, 0, '{"vit":5,"str":10,"tgh":11,"agi":8,"mag":6}', '{"earth":0,"water":0,"fire":5,"wind":5}', '2026-05-04 16:09:20', 100, 50, 0, 0, 1),
(6, 'James', '123123', 'James', 3, 1, 100, 50, 0, 0, '{"vit":6,"str":7,"tgh":6,"agi":15,"mag":6}', '{"earth":5,"water":5,"fire":0,"wind":0}', '2026-05-06 08:42:55', 100, 50, 0, 0, 1),
(7, 'james11', '123456', 'ecurb', 0, 1, 100, 50, 0, 0, '{"vit":10,"str":10,"tgh":7,"agi":8,"mag":5}', '{"earth":0,"water":0,"fire":5,"wind":5}', '2026-05-06 16:05:23', 100, 50, 0, 0, 1),
(8, 'ooiop789', 'ooiop789', NULL, 0, 1, 100, 50, 0, 0, NULL, NULL, '2026-05-08 11:41:23', 100, 50, 0, 0, 1),
(9, 'lalala', 'timtim', 'Lalala', 1, 1, 100, 50, 0, 0, '{"vit":0,"str":15,"tgh":17,"agi":8,"mag":0}', '{"earth":10,"water":0,"fire":0,"wind":0}', '2026-05-08 14:28:51', 100, 50, 0, 0, 1),
(10, 'pklai4', 'timtim', NULL, 0, 1, 100, 50, 0, 0, NULL, NULL, '2026-05-09 18:47:34', 100, 50, 0, 0, 1),
(11, 'wedwed', 'timtim', 'Wedwed', 0, 1, 100, 50, 0, 0, '{"vit":0,"str":20,"tgh":5,"agi":15,"mag":0}', '{"earth":0,"water":10,"fire":0,"wind":0}', '2026-05-10 02:41:45', 100, 50, 0, 0, 1),
(12, 'Bbqq', '123123', 'Bbqq', 3, 1, 100, 50, 0, 0, '{"vit":0,"str":30,"tgh":0,"agi":10,"mag":0}', '{"earth":0,"water":0,"fire":0,"wind":10}', '2026-05-10 03:38:07', 100, 50, 0, 0, 1),
(13, 'hayjai', 'Heiyan100423', 'Hay', 1, 1, 100, 50, 0, 0, '{"vit":10,"str":10,"tgh":10,"agi":5,"mag":5}', '{"earth":0,"water":2,"fire":8,"wind":0}', '2026-05-12 13:12:35', 100, 50, 0, 0, 1),
(14, '333333', '333333', '多啦A美', 2, 1, 100, 50, 0, 0, '{"vit":5,"str":5,"tgh":5,"agi":5,"mag":20}', '{"earth":5,"water":5,"fire":0,"wind":0}', '2026-05-12 21:53:09', 100, 50, 0, 0, 1);
COMMIT;
