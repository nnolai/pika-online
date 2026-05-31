CREATE TABLE IF NOT EXISTS Player_Pets (
    pet_id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    monster_id TEXT NOT NULL,
    pet_name TEXT NOT NULL,
    creator_name TEXT,
    level INTEGER NOT NULL DEFAULT 1,
    hp INTEGER,
    mp INTEGER,
    exp INTEGER DEFAULT 0,
    bp TEXT, -- JSON object for growth rates
    is_active BOOLEAN NOT NULL DEFAULT 0,
    FOREIGN KEY (owner_id) REFERENCES users (id)
);