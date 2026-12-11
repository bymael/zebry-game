-- Zebry Game — schéma v1
CREATE TABLE IF NOT EXISTS bot_owners (
  user_id BIGINT PRIMARY KEY,
  added_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guilds (
  guild_id BIGINT PRIMARY KEY,
  prefix TEXT DEFAULT '*',
  joined_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guild_settings (
  guild_id BIGINT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  PRIMARY KEY (guild_id, key)
);

CREATE TABLE IF NOT EXISTS wallets (
  user_id BIGINT NOT NULL,
  guild_id BIGINT NOT NULL,
  balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
  last_free_at TIMESTAMPTZ,
  last_msg_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, guild_id)
);
CREATE INDEX IF NOT EXISTS idx_wallets_lb ON wallets(guild_id, balance DESC);

CREATE TABLE IF NOT EXISTS items (
  item_id BIGSERIAL PRIMARY KEY,
  guild_id BIGINT NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  price BIGINT NOT NULL CHECK (price >= 0),
  role_id BIGINT,
  UNIQUE (guild_id, name)
);

CREATE TABLE IF NOT EXISTS inventories (
  user_id BIGINT NOT NULL,
  item_id BIGINT NOT NULL REFERENCES items(item_id) ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 1,
  is_equipped BOOLEAN DEFAULT FALSE,
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE IF NOT EXISTS money_logs (
  log_id BIGSERIAL PRIMARY KEY,
  guild_id BIGINT,
  user_id BIGINT,
  delta BIGINT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_logs_guild ON money_logs(guild_id, created_at DESC);

-- Anti-rejeu pour les parties en cours (démineur, blackjack interactif)
CREATE TABLE IF NOT EXISTS active_games (
  game_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  guild_id BIGINT NOT NULL,
  channel_id BIGINT NOT NULL,
  kind TEXT NOT NULL,
  state JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, guild_id, kind)
);