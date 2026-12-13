import { Collection } from 'discord.js';
import { pool } from '../database/pool.js';
import { isBotOwner } from '../core/permissions.js';

export const prefixCommands = new Collection();
const MAX_WORDS = 4;

export function loadPrefix(name, def) {
  prefixCommands.set(name.toLowerCase(), def);
  for (const a of def.aliases ?? []) prefixCommands.set(a.toLowerCase(), def);
}

/** Récupère le préfixe du serveur, ou le préfixe global en MP. */
async function getPrefix(message) {
  let prefix = process.env.DEFAULT_PREFIX ?? '*';
  if (message.guild) {
    const { rows } = await pool.query(
      'SELECT prefix FROM guilds WHERE guild_id=$1',
      [message.guild.id]
    );
    if (rows[0]?.prefix) prefix = rows[0].prefix;
  }
  return prefix;
}

export async function handlePrefix(message, client) {
  if (message.author.bot) return;

  const prefix = await getPrefix(message);
  const hasMention = message.mentions.has(client.user);

  // Nettoyer la mention du contenu pour le parsing
  let content = message.content;
  if (hasMention) {
    content = content
      .replace(new RegExp(`<@!?${client.user.id}>`, 'g'), '')
      .trim();
  }

  // RÈGLE COMMUNE : ping — mention seule ou avec "help"/"aide"
  if (hasMention) {
    const lower = content.toLowerCase();
    if (lower === '' || lower === 'help' || lower === 'aide') {
      return message.reply({
        embeds: [{
          title: '🦓 Zebry Game',
          description:
            `Mon préfixe sur ce serveur est : **\`${prefix}\`**\n\n` +
            `Tape **\`${prefix}help\`** ou **\`${prefix}regles\`** pour découvrir les jeux.\n` +
            `Ou utilise les slash commands : **\`/regles\`**, **\`/bal\`**, **\`/shop\`**...`,
          color: 0x0099ff,
        }],
      }).catch(() => {});
    }
  }

  if (!content.startsWith(prefix)) return;

  const raw = content.slice(prefix.length).trim();
  if (!raw) return;

  const tokens = raw.split(/\s+/);
  let cmd = null;
  let args = [];

  for (let n = Math.min(MAX_WORDS, tokens.length); n >= 1; n--) {
    const candidate = tokens.slice(0, n).join(' ').toLowerCase();
    if (prefixCommands.has(candidate)) {
      cmd = prefixCommands.get(candidate);
      args = tokens.slice(n);
      break;
    }
  }
  if (!cmd) return;

  if (cmd.ownerOnly) {
    if (!(await isBotOwner(message.author.id))) return;
  } else {
    if (!message.guild) return;
  }

  try {
    await cmd.execute(message, args, client, { prefix });
  } catch (e) {
    console.error(`[prefix:${raw.slice(0, 30)}]`, e);
    message.reply('❌ Une erreur est survenue.').catch(() => {});
  }
}
