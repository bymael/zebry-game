import { pool } from '../database/pool.js';

export const DEFAULTS = {
  'money.symbol': '🦓',
  'money.first_balance': 500,
  'money.free.min': 50,
  'money.free.max': 200,
  'money.free.cooldown_sec': 3600,
  'money.msg.money': 3,
  'money.msg.cooldown_sec': 60,
  'game.roulette.gain': 2,
  'game.blackjack.gain': 2,
  'game.slotmachine.gain': 3,
  'game.slotmachine.winrate': 0.15,
  'game.demineur.gain': 2,
  'game.demineur.bombs': 5,
  'game.coinflip.gain': 2,
  'game.emoji_pack': ['🍒','🍋','🍇','⭐','💎'],
};

const cache = new Map();
const TTL = 60_000;
const ts = new Map();

async function load(guildId) {
  const now = Date.now();
  if (cache.has(guildId) && now - (ts.get(guildId) ?? 0) < TTL) return cache.get(guildId);
  const { rows } = await pool.query('SELECT key,value FROM guild_settings WHERE guild_id=$1', [guildId]);
  const m = new Map(rows.map(r => [r.key, r.value]));
  cache.set(guildId, m);
  ts.set(guildId, now);
  return m;
}

export async function getSetting(guildId, key) {
  if (guildId == null) return DEFAULTS[key];
  const m = await load(guildId);
  return m.has(key) ? m.get(key) : DEFAULTS[key];
}

export async function setSetting(guildId, key, value) {
  await pool.query(
    `INSERT INTO guild_settings (guild_id,key,value) VALUES ($1,$2,$3)
     ON CONFLICT (guild_id,key) DO UPDATE SET value=EXCLUDED.value`,
    [guildId, key, JSON.stringify(value)]
  );
  cache.delete(guildId);
}