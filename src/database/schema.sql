-- ==========================================================
-- ZEBRY GAME — Schéma de base de données complet
-- ==========================================================

-- ----------------------------------------------------------
-- 1. PROPRIÉTAIRES DU BOT (super-admin)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS bot_owners (
  user_id BIGINT PRIMARY KEY,
  added_at TIMESTAMPTZ DEFAULT NOW()
);

-- ----------------------------------------------------------
-- 2. SERVEURS (Guildes)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS guilds (
  guild_id BIGINT PRIMARY KEY,
  prefix TEXT DEFAULT '*',
  balance BIGINT DEFAULT 0 CHECK (balance >= 0), -- Fortune du serveur (pour le shop serveur)
  joined_at TIMESTAMPTZ DEFAULT NOW()
);

-- ----------------------------------------------------------
-- 3. PARAMÈTRES PAR SERVEUR (clé/valeur JSON)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS guild_settings (
  guild_id BIGINT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  PRIMARY KEY (guild_id, key)
);

-- ----------------------------------------------------------
-- 4. PORTEFEUILLES (Économie des utilisateurs)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS wallets (
  user_id BIGINT NOT NULL,
  guild_id BIGINT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,
  balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
  last_free_at TIMESTAMPTZ,
  last_msg_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, guild_id)
);
CREATE INDEX IF NOT EXISTS idx_wallets_lb ON wallets(guild_id, balance DESC);

-- ----------------------------------------------------------
-- 5. ITEMS & BOUTIQUE
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS items (
  item_id BIGSERIAL PRIMARY KEY,
  guild_id BIGINT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  price BIGINT NOT NULL CHECK (price >= 0),
  role_id BIGINT, -- Rôle Discord donné à l'achat (optionnel)
  target TEXT DEFAULT 'user' CHECK (target IN ('user', 'server')), -- Cible : utilisateur ou serveur
  UNIQUE (guild_id, name)
);

-- ----------------------------------------------------------
-- 6. INVENTAIRES
-- ----------------------------------------------------------
-- Inventaire des utilisateurs
CREATE TABLE IF NOT EXISTS inventories (
  user_id BIGINT NOT NULL,
  item_id BIGINT NOT NULL REFERENCES items(item_id) ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 1,
  is_equipped BOOLEAN DEFAULT FALSE,
  acquired_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, item_id)
);

-- Inventaire des serveurs (pour les items achetés par le serveur)
CREATE TABLE IF NOT EXISTS server_inventories (
  guild_id BIGINT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,
  item_id BIGINT NOT NULL REFERENCES items(item_id) ON DELETE CASCADE,
  is_equipped BOOLEAN DEFAULT FALSE,
  acquired_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (guild_id, item_id)
);

-- ----------------------------------------------------------
-- 7. RESTRICTIONS DE SALONS (Jeux autorisés/interdits)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS game_channels (
  guild_id BIGINT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,
  channel_id BIGINT NOT NULL,
  status TEXT CHECK (status IN ('allow', 'deny')),
  PRIMARY KEY (guild_id, channel_id)
);

-- ----------------------------------------------------------
-- 8. LOGS D'ARGENT (Traçabilité)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS money_logs (
  log_id BIGSERIAL PRIMARY KEY,
  guild_id BIGINT REFERENCES guilds(guild_id) ON DELETE CASCADE,
  user_id BIGINT,
  delta BIGINT NOT NULL,
  reason TEXT NOT NULL,
  meta JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_money_logs_guild ON money_logs(guild_id, created_at DESC);

-- ----------------------------------------------------------
-- 9. PARTIES ACTIVES (Anti-rejeu, optionnel mais recommandé)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS active_games (
  game_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  guild_id BIGINT NOT NULL REFERENCES guilds(guild_id) ON DELETE CASCADE,
  channel_id BIGINT NOT NULL,
  kind TEXT NOT NULL,
  state JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, guild_id, kind)
);
