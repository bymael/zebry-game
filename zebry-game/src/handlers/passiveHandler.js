import { pool } from '../database/pool.js';
import { getSetting } from '../core/settings.js';
import { ensureWallet, credit } from '../core/wallet.js';

const cooldown = new Map(); // `${userId}:${guildId}` -> timestamp

export async function onMessageCreate(message) {
  if (message.author.bot || !message.guild) return;
  if (message.content.trim().length < 5) return;

  const money = await getSetting(message.guild.id, 'money.msg.money');
  if (money <= 0) return;
  const cd = await getSetting(message.guild.id, 'money.msg.cooldown_sec');

  const key = `${message.author.id}:${message.guild.id}`;
  const last = cooldown.get(key) ?? 0;
  if (Date.now() - last < cd * 1000) return;
  cooldown.set(key, Date.now());

  await ensureWallet(message.author.id, message.guild.id);
  await credit(message.author.id, message.guild.id, money, 'msg_reward');
}