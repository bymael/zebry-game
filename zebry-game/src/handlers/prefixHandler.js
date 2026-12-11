import { Collection } from 'discord.js';
import { pool } from '../database/pool.js';
import { isBotOwner } from '../core/permissions.js';

export const prefixCommands = new Collection();
const MAX_WORDS = 4;

export function loadPrefix(name, def) {
  prefixCommands.set(name.toLowerCase(), def);
  for (const a of def.aliases ?? []) prefixCommands.set(a.toLowerCase(), def);
}

export async function handlePrefix(message, client) {
  if (message.author.bot || !message.guild) return;

  // Récupère le préfixe du serveur
  let prefix = process.env.DEFAULT_PREFIX ?? '*';
  const { rows } = await pool.query('SELECT prefix FROM guilds WHERE guild_id=$1', [message.guild.id]);
  if (rows[0]?.prefix) prefix = rows[0].prefix;

  if (!message.content.startsWith(prefix)) return;
  const raw = message.content.slice(prefix.length).trim();
  if (!raw) return;

  const tokens = raw.split(/\s+/);
  // On cherche la commande la plus longue qui matche (max 4 mots)
  let cmd = null, args = [];
  for (let n = Math.min(MAX_WORDS, tokens.length); n >= 1; n--) {
    const candidate = tokens.slice(0, n).join(' ').toLowerCase();
    if (prefixCommands.has(candidate)) {
      cmd = prefixCommands.get(candidate);
      args = tokens.slice(n);
      break;
    }
  }
  if (!cmd) return;

  if (cmd.ownerOnly && !(await isBotOwner(message.author.id))) return;

  try {
    await cmd.execute(message, args, client, { prefix });
  } catch (e) {
    console.error(`[prefix:${raw.slice(0,30)}]`, e);
    message.reply('❌ Une erreur est survenue.').catch(() => {});
  }
}