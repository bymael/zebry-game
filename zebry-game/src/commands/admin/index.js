import { loadPrefix } from '../../handlers/prefixHandler.js';
import { setSetting, getSetting } from '../../core/settings.js';
import { ok, err } from '../../core/embeds.js';
import { isBotOwner } from '../../core/permissions.js';

async function guard(m) {
  if (!m.guild) { await m.reply({ embeds: [err('Serveur uniquement.')] }); return false; }
  if (!m.member.permissions.has('ManageGuild') && !(await isBotOwner(m.author.id))) {
    await m.reply({ embeds: [err('Permission `Gérer le serveur` requise.')] });
    return false;
  }
  return true;
}

loadPrefix('set money symbol', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    await setSetting(m.guild.id, 'money.symbol', args[0] ?? '🦓');
    m.reply({ embeds: [ok('Symbole mis à jour.')] });
  },
});
loadPrefix('set first balance', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    const v = Number(args[0]);
    if (!Number.isFinite(v) || v < 0) return m.reply({ embeds: [err('Nombre invalide.')] });
    await setSetting(m.guild.id, 'money.first_balance', v);
    m.reply({ embeds: [ok('Mise de départ mise à jour.')] });
  },
});
loadPrefix('set free', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    const v = Number(args[0]);
    if (!Number.isFinite(v) || v < 0) return m.reply({ embeds: [err('Nombre invalide.')] });
    await setSetting(m.guild.id, 'money.free.min', v);
    await setSetting(m.guild.id, 'money.free.max', v * 4);
    m.reply({ embeds: [ok('Récompense free mise à jour.')] });
  },
});
loadPrefix('set free cooldown', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    await setSetting(m.guild.id, 'money.free.cooldown_sec', Number(args[0]));
    m.reply({ embeds: [ok('Cooldown free mis à jour.')] });
  },
});
loadPrefix('set msg money', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    await setSetting(m.guild.id, 'money.msg.money', Number(args[0]));
    m.reply({ embeds: [ok('Argent par message mis à jour.')] });
  },
});
loadPrefix('set msg cooldown', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    await setSetting(m.guild.id, 'money.msg.cooldown_sec', Number(args[0]));
    m.reply({ embeds: [ok('Cooldown message mis à jour.')] });
  },
});
loadPrefix('set game', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    const [game, field, val] = args;
    if (!game || !field) return m.reply({ embeds: [err('Usage : `*set game <jeu> <gain|winrate|bombs> <valeur>`')] });
    if (field === 'gain') await setSetting(m.guild.id, `game.${game}.gain`, Number(val));
    else if (field === 'winrate') await setSetting(m.guild.id, `game.${game}.winrate`, Number(val) / 100);
    else if (field === 'bombs') await setSetting(m.guild.id, `game.${game}.bombs`, Number(val));
    else return m.reply({ embeds: [err('Champ inconnu.')] });
    m.reply({ embeds: [ok('Paramètre mis à jour.')] });
  },
});
loadPrefix('add money', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    const target = args[0]?.replace(/[<@!>]/g, '');
    const amount = Number(args[1]);
    if (!target || !Number.isFinite(amount) || amount <= 0) return m.reply({ embeds: [err('Usage : `*add money <@membre> <somme>`')] });
    const { credit, ensureWallet } = await import('../../core/wallet.js');
    await ensureWallet(target, m.guild.id);
    await credit(target, m.guild.id, amount, 'admin_add');
    m.reply({ embeds: [ok(`+${amount} pour <@${target}>.`)] });
  },
});
loadPrefix('remove money', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    const target = args[0]?.replace(/[<@!>]/g, '');
    const amount = Number(args[1]);
    const { debit } = await import('../../core/wallet.js');
    const okd = await debit(target, m.guild.id, amount, 'admin_remove');
    m.reply({ embeds: [okd ? ok('Argent retiré.') : err('Solde insuffisant.')] });
  },
});
loadPrefix('settings', {
  execute: async (m) => {
    if (!(await guard(m))) return;
    const keys = ['money.symbol','money.first_balance','money.free.min','money.free.max','money.free.cooldown_sec','money.msg.money','money.msg.cooldown_sec'];
    const lines = [];
    for (const k of keys) lines.push(`**${k}** = \`${JSON.stringify(await getSetting(m.guild.id, k))}\``);
    m.reply(lines.join('\n'));
  },
});