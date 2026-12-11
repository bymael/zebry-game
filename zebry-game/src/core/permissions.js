import { pool } from '../database/pool.js';
import 'dotenv/config';

const ENV_OWNERS = new Set((process.env.OWNER_IDS ?? '').split(',').map(s => s.trim()).filter(Boolean));

export async function isBotOwner(userId) {
  if (ENV_OWNERS.has(String(userId))) return true;
  const { rows } = await pool.query('SELECT 1 FROM bot_owners WHERE user_id=$1', [userId]);
  return rows.length > 0;
}

export async function addBotOwner(id) {
  await pool.query('INSERT INTO bot_owners (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [id]);
}
export async function removeBotOwner(id) {
  await pool.query('DELETE FROM bot_owners WHERE user_id=$1', [id]);
}
export async function listBotOwners() {
  const { rows } = await pool.query('SELECT user_id FROM bot_owners ORDER BY added_at');
  return rows.map(r => r.user_id);
}