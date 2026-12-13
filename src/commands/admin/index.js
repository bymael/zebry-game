import { loadPrefix } from '../../handlers/prefixHandler.js';
import { setSetting, getSetting } from '../../core/settings.js';
import { pool } from '../../database/pool.js';
import { ok, err, embed } from '../../core/embeds.js';
import { isBotOwner } from '../../core/permissions.js';

async function guard(m) {
  if (!m.guild) { await m.reply({ embeds: [err('Serveur uniquement.')] }); return false; }
  if (!m.member.permissions.has('ManageGuild') && !(await isBotOwner(m.author.id))) {
    await m.reply({ embeds: [err('Permission `Gérer le serveur` requise.')] });
    return false;
  }
  return true;
}

// ---------- PRÉFIXE ----------
loadPrefix('prefix', {
  execute: async (m, args) => {
    if (!(await guard(m))) return;
    const { rows } = await pool.query('SELECT prefix FROM guilds WHERE guild_id=$1', [m.guild.id]);
    const current = rows[0]?.prefix ?? '*';
    const value = args[0];

    if (!value) {
      return m.reply({
        embeds: [err(
          `Usage : \`*prefix <nouveau>\`\nPréfixe actuel : **\`${current}\`**\n` +
          `\`*prefix reset\` pour remettre le défaut.`
        )],
      });
    }

    if (value === 'reset' || value === 'default') {
      const def = process.env.DEFAULT_PREFIX ?? '*';
      await pool.query('UPDATE guilds SET prefix=$1 WHERE guild_id=$2', [def, m.guild.id]);
      return m.reply({ embeds: [ok(`Préfixe remis à \`${def}\`.`)] });
    }

    if (value.length < 1 || value.length > 3 || /\s/.test(value)) {
      return m.reply({
        embeds: [err('Préfixe invalide. 1 à 3 caractères, sans espace.')],
      });
    }

    await pool.query('UPDATE guilds SET prefix=$1 WHERE guild_id=$2', [value, m.guild.id]);
    await m.reply({ embeds: [ok(`Préfixe changé en \`${value}\`. Nouveau : \`${value}help\`.`)] });
  },
});

// ---------- ÉCONOMIE ----------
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
    if (!target || !Number.isFinite(amount) || amount <= 0) {
      return m.reply({ embeds: [err('Usage : `*add money <@membre> <somme>`')] });
    }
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
    const { rows } = await pool.query('SELECT prefix FROM guilds WHERE guild_id=$1', [m.guild.id]);
    const currentPrefix = rows[0]?.prefix ?? '*';
    const keys = [
      'money.symbol', 'money.first_balance', 'money.free.min', 'money.free.max',
      'money.free.cooldown_sec', 'money.msg.money', 'money.msg.cooldown_sec',
    ];
    const lines = [`**Préfixe** = \`${currentPrefix}\``];
    for (const k of keys) lines.push(`**${k}** = \`${JSON.stringify(await getSetting(m.guild.id, k))}\``);
    m.reply({ embeds: [embed('⚙️ Paramètres du serveur', lines.join('\n'), '#0099ff')] });
  },
});
