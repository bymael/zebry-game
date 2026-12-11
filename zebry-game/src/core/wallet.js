import { pool, tx } from '../database/pool.js';
import { getSetting } from './settings.js';

export async function ensureWallet(userId, guildId) {
  await pool.query(
    `INSERT INTO wallets (user_id,guild_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
    [userId, guildId]
  );
}

export async function getBalance(userId, guildId) {
  const { rows } = await pool.query(
    'SELECT balance FROM wallets WHERE user_id=$1 AND guild_id=$2',
    [userId, guildId]
  );
  return rows[0]?.balance ?? 0;
}

export async function credit(userId, guildId, amount, reason) {
  if (amount <= 0) return;
  await tx(async (c) => {
    await c.query(`INSERT INTO wallets (user_id,guild_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [userId, guildId]);
    await c.query(`UPDATE wallets SET balance = balance + $3 WHERE user_id=$1 AND guild_id=$2`, [userId, guildId, amount]);
    await c.query(`INSERT INTO money_logs (guild_id,user_id,delta,reason) VALUES ($1,$2,$3,$4)`, [guildId, userId, amount, reason]);
  });
}

export async function debit(userId, guildId, amount, reason) {
  if (amount <= 0) return true;
  return tx(async (c) => {
    const { rowCount } = await c.query(
      `UPDATE wallets SET balance = balance - $3
       WHERE user_id=$1 AND guild_id=$2 AND balance >= $3`,
      [userId, guildId, amount]
    );
    if (rowCount === 0) return false;
    await c.query(`INSERT INTO money_logs (guild_id,user_id,delta,reason) VALUES ($1,$2,$3,$4)`, [guildId, userId, -amount, reason]);
    return true;
  });
}

/** Donne la mise de départ si le wallet vient d'être créé. */
export async function ensureStartingBalance(userId, guildId) {
  await ensureWallet(userId, guildId);
  const bal = await getBalance(userId, guildId);
  const { rows } = await pool.query(
    'SELECT COUNT(*)::int AS n FROM money_logs WHERE user_id=$1 AND guild_id=$2',
    [userId, guildId]
  );
  if (rows[0].n === 0) {
    const start = await getSetting(guildId, 'money.first_balance');
    await credit(userId, guildId, start, 'first_balance');
  }
  return getBalance(userId, guildId);
}