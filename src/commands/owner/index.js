import { loadPrefix } from '../../handlers/prefixHandler.js';
import { isBotOwner, addBotOwner, removeBotOwner, listBotOwners } from '../../core/permissions.js';
import { pool } from '../../database/pool.js';
import { ok, err, info } from '../../core/embeds.js';
import { ActivityType } from 'discord.js';

// Garde-fou : toutes les commandes de ce fichier sont ownerOnly.
loadPrefix('ping', { ownerOnly: false, execute: m => m.reply('Pong 🏓') });

loadPrefix('owner', {
  ownerOnly: true,
  execute: async (m, args) => {
    const id = args[0]?.replace(/[<@!>]/g, '');
    if (!id) return m.reply({ embeds: [err('Usage : `*owner <@membre|ID>`')] });
    await addBotOwner(id);
    m.reply({ embeds: [ok(`<@${id}> est owner du bot.`)] });
  },
});
loadPrefix('unowner', {
  ownerOnly: true,
  execute: async (m, args) => {
    const id = args[0]?.replace(/[<@!>]/g, '');
    await removeBotOwner(id);
    m.reply({ embeds: [ok(`<@${id}> n'est plus owner.`)] });
  },
});
loadPrefix('owners', {
  ownerOnly: true,
  execute: async (m) => {
    const list = await listBotOwners();
    m.reply({ embeds: [info(list.map(id => `<@${id}>`).join('\n') || 'Aucun owner.')] });
  },
});

loadPrefix('server list', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    const lines = client.guilds.cache.map(g => `• **${g.name}** — ${g.id} (${g.memberCount} membres)`);
    m.reply({ embeds: [info(lines.join('\n') || 'Aucun serveur.')] });
  },
});
loadPrefix('leave', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    const g = client.guilds.cache.get(args[0]);
    if (!g) return m.reply({ embeds: [err('Serveur introuvable.')] });
    await g.leave();
    m.reply({ embeds: [ok(`Quitté **${g.name}**.`)] });
  },
});
loadPrefix('inviteto', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    const g = client.guilds.cache.get(args[0]);
    if (!g) return m.reply({ embeds: [err('Serveur introuvable.')] });
    const ch = g.channels.cache.find(c => c.isTextBased() && c.permissionsFor(g.members.me)?.has('CreateInstantInvite'));
    if (!ch) return m.reply({ embeds: [err('Aucun salon utilisable.')] });
    const inv = await ch.createInvite({ maxAge: 3600 });
    m.reply(inv.url);
  },
});

loadPrefix('set name', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    await client.user.setUsername(args.join(' '));
    m.reply({ embeds: [ok('Nom mis à jour.')] });
  },
});
loadPrefix('set pic', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    await client.user.setAvatar(args[0]);
    m.reply({ embeds: [ok('Avatar mis à jour.')] });
  },
});
loadPrefix('set banner', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    await client.user.setBanner(args[0]);
    m.reply({ embeds: [ok('Bannière mise à jour.')] });
  },
});

// Activité
const ACT = {
  playto: ActivityType.Playing,
  watch: ActivityType.Watching,
  listen: ActivityType.Listening,
  compet: ActivityType.Competing,
};
for (const [name, type] of Object.entries(ACT)) {
  loadPrefix(name, {
    ownerOnly: true,
    execute: async (m, args, client) => {
      client.user.setActivity(args.join(' ') || 'Zebry Game', { type });
      m.reply({ embeds: [ok('Activité mise à jour.')] });
    },
  });
}
loadPrefix('stream', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    client.user.setActivity(args.join(' ') || 'Zebry Game', { type: ActivityType.Streaming, url: 'https://twitch.tv/zebry' });
    m.reply({ embeds: [ok('Activité stream mise à jour.')] });
  },
});
loadPrefix('remove activity', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    client.user.setActivity(null);
    m.reply({ embeds: [ok('Activité retirée.')] });
  },
});
loadPrefix('invisible', {
  ownerOnly: true,
  execute: async (m, args, client) => {
    client.user.setStatus('invisible');
    m.reply({ embeds: [ok('Bot invisible.')] });
  },
});

loadPrefix('mainprefix', {
  ownerOnly: true,
  execute: async (m, args) => {
    if (!args[0]) return m.reply({ embeds: [err('Usage : `*mainprefix <prefix>`')] });
    process.env.DEFAULT_PREFIX = args[0];
    m.reply({ embeds: [ok(`Préfixe par défaut : \`${args[0]}\``)] });
  },
});