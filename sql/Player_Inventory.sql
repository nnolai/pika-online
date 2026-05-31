
-- SQLite compatible version of Player_Inventory.sql

-- Drop the table if it exists to ensure a clean setup
DROP TABLE IF EXISTS `Player_Inventory`;

-- Create the table with SQLite-compatible syntax
CREATE TABLE `Player_Inventory` (
  `instance_id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `username` TEXT,
  `item_id` INTEGER NOT NULL,
  `slot_id` INTEGER,
  `quantity` INTEGER DEFAULT 1,
  `current_dur` INTEGER DEFAULT 100,
  `max_dur` INTEGER DEFAULT 100,
  `atk` INTEGER DEFAULT 0,
  `def` INTEGER DEFAULT 0,
  `ext_vit` INTEGER DEFAULT 0,
  `ext_str` INTEGER DEFAULT 0,
  `ext_tgh` INTEGER DEFAULT 0,
  `ext_agi` INTEGER DEFAULT 0,
  `ext_mag` INTEGER DEFAULT 0,
  `creator_name` TEXT DEFAULT 'System'
);

-- Insert data
INSERT INTO `Player_Inventory` (`instance_id`, `username`, `item_id`, `slot_id`, `quantity`, `current_dur`, `max_dur`, `atk`, `def`, `ext_vit`, `ext_str`, `ext_tgh`, `ext_agi`, `ext_mag`, `creator_name`) VALUES
(1, 'momo', 201, 3, 1, 100, 100, 20, 0, 0, 0, 0, 0, 0, 'System'),
(2, 'momo', 401, 1, 99, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System'),
(3, 'momo', 0, 2, 15, 100, 100, 0, 0, 0, 0, 0, 0, 0, 'System');

