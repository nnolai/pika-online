DROP TABLE IF EXISTS `Player_Pets`;

CREATE TABLE `Player_Pets` (
    `pet_id` INTEGER PRIMARY KEY AUTOINCREMENT,
    `owner_id` INTEGER NOT NULL,
    `monster_id` TEXT NOT NULL,
    `nickname` TEXT,
    `level` INTEGER DEFAULT 1,
    `exp` INTEGER DEFAULT 0,
    `is_active` INTEGER DEFAULT 0, -- Boolean (0 for false, 1 for true)
    `bp_vit` INTEGER DEFAULT 0,
    `bp_str` INTEGER DEFAULT 0,
    `bp_tgh` INTEGER DEFAULT 0,
    `bp_agi` INTEGER DEFAULT 0,
    `bp_mag` INTEGER DEFAULT 0,
    `command_deck` TEXT,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`)
);
