import { loadPrefix } from '../../handlers/prefixHandler.js';
import { getBalance, credit, ensureStartingBalance } from '../../core/wallet.js';
import { getSetting } from '../../core/settings.js';
import { pool } from '../../database/pool.js';
import { ok, err, info, embed } from '../../core/embeds.js';

loadPrefix('bal', {
  execute: async (m, args) => {
    const target = args[0]?.replace(/[<@!>]/g, '') ?? m.author.id;
    await ensureStartingBalance(target, m.guild.id);
    const bal = await getBalance(target, m.guild.id);
    const sym = await getSetting(m.guild.id, 'money.symbol');
    m.reply({ embeds: [info(`💳 <@${target}> : **${bal.toLocaleString()} ${sym}**`)] });
  },
});

loadPrefix('free', {
  execute: async (m) => {
    await ensureStartingBalance(m.author.id, m.guild.id);
    const cd = await getSetting(m.guild.id, 'money.free.cooldown_sec');
    const { rows } = await pool.query('SELECT last_free_at FROM wallets WHERE user_id=$1 AND guild_id=$2', [m.author.id, m.guild.id]);
    const last = rows[0]?.last_free_at ? new Date(rows[0].last_free_at).getTime() : 0;
    if (Date.now() - last < cd * 1000) {
      const rem = Math.ceil((cd * 1000 - (Date.now() - last)) / 1000);
      return m.reply({ embeds: [err(`Attends encore **${rem}s**.`)] });
    }
    const min = await getSetting(m.guild.id, 'money.free.min');
    const max = await getSetting(m.guild.id, 'money.free.max');
    const amount = Math.floor(Math.random() * (max - min + 1)) + min;
    await credit(m.author.id, m.guild.id, amount, 'free');
    await pool.query('UPDATE wallets SET last_free_at=NOW() WHERE user_id=$1 AND guild_id=$2', [m.author.id, m.guild.id]);
    m.reply({ embeds: [ok(`🎁 Tu as reçu **${amount}**.`)] });
  },
});

loadPrefix('leaderboard', {
  execute: async (m) => {
    const { rows } = await pool.query(
      'SELECT user_id, balance FROM wallets WHERE guild_id=$1 ORDER BY balance DESC LIMIT 10',
      [m.guild.id]
    );
    if (!rows.length) return m.reply({ embeds: [info('Aucun classement.')] });
    const sym = await getSetting(m.guild.id, 'money.symbol');
    const desc = rows.map((r, i) => `**${i + 1}.** <@${r.user_id}> — ${Number(r.balance).toLocaleString()} ${sym}`).join('\n');
    m.reply({ embeds: [embed('🏆 Classement', desc, '#ffcc00')] });
  },
});

loadPrefix('give', {
  execute: async (m, args) => {
    const target = args[0]?.replace(/[<@!>]/g, '');
    const amount = Number(args[1]);
    if (!target || !Number.isFinite(amount) || amount <= 0) return m.reply({ embeds: [err('Usage : `*give <@membre> <somme>`')] });
    const { debit } = await import('../../core/wallet.js');
    if (!(await debit(m.author.id, m.guild.id, amount, 'give_out'))) return m.reply({ embeds: [err('Solde insuffisant.')] });
    await credit(target, m.guild.id, amount, 'give_in');
    m.reply({ embeds: [ok(`Donné **${amount}** à <@${target}>.`)] });
  },
});