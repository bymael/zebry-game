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

  // RÈGLE COMMUNE : quand le bot est mentionné, répondre avec le préfixe
  // et un rappel rapide pour l'aide.
  if (message.mentions.has(client.user)) {
    // On ne déclenche le ping que si la mention est "seule" ou suivie de "help"/"aide"
    const content = message.content
      .replace(new RegExp(`<@!?${client.user.id}>`, 'g'), '')
      .trim()
      .toLowerCase();

    if (content === '' || content === 'help' || content === 'aide') {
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

  // Les commandes préfixées ne sont cherchées que dans les serveurs (économie par serveur)
  // MAIS les commandes ownerOnly doivent fonctionner en MP.
  if (!message.content.startsWith(prefix)) return;

  const raw = message.content.slice(prefix.length).trim();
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

  // Si la commande est ownerOnly, vérifier l'owner AVANT tout (fonctionne en MP)
  if (cmd.ownerOnly) {
    if (!(await isBotOwner(message.author.id))) return;
  } else {
    // Les commandes non-owner nécessitent un serveur (économie par serveur)
    if (!message.guild) return;
  }

  try {
    await cmd.execute(message, args, client, { prefix });
  } catch (e) {
    console.error(`[prefix:${raw.slice(0, 30)}]`, e);
    message.reply('❌ Une erreur est survenue.').catch(() => {});
  }
}
