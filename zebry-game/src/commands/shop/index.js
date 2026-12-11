import { loadPrefix } from '../../handlers/prefixHandler.js';
import { pool } from '../../database/pool.js';
import { getSetting } from '../../core/settings.js';
import { ensureStartingBalance, debit, credit } from '../../core/wallet.js';
import { ok, err, info, embed } from '../../core/embeds.js';

loadPrefix('item create', {
  execute: async (m, args) => {
    if (!m.member.permissions.has('ManageGuild')) return m.reply({ embeds: [err('Permission `Gérer le serveur` requise.')] });
    const name = args.join(' ');
    if (!name) return m.reply({ embeds: [err('Usage : `*item create <nom>`')] });
    try {
      await pool.query('INSERT INTO items (guild_id,name,price) VALUES ($1,$2,$3)', [m.guild.id, name, 100]);
      m.reply({ embeds: [ok(`Item **${name}** créé (prix 100 par défaut).`)] });
    } catch {
      m.reply({ embeds: [err('Cet item existe déjà.')] });
    }
  },
});
loadPrefix('item delete', {
  execute: async (m, args) => {
    if (!m.member.permissions.has('ManageGuild')) return m.reply({ embeds: [err('Permission requise.')] });
    await pool.query('DELETE FROM items WHERE guild_id=$1 AND name=$2', [m.guild.id, args.join(' ')]);
    m.reply({ embeds: [ok('Item supprimé.')] });
  },
});
loadPrefix('item edit', {
  execute: async (m, args) => {
    if (!m.member.permissions.has('ManageGuild')) return m.reply({ embeds: [err('Permission requise.')] });
    const [name, field, ...rest] = args;
    const val = rest.join(' ');
    const col = { price: 'price', description: 'description', role: 'role_id' }[field];
    if (!col) return m.reply({ embeds: [err('Champ : `price`, `description`, `role`.')] });
    const parsed = col === 'price' || col === 'role_id' ? Number(val.replace(/[<@&>]/g, '')) : val;
    await pool.query(`UPDATE items SET ${col}=$1 WHERE guild_id=$2 AND name=$3`, [parsed, m.guild.id, name]);
    m.reply({ embeds: [ok('Item modifié.')] });
  },
});
loadPrefix('shop', {
  execute: async (m) => {
    const { rows } = await pool.query('SELECT name, price FROM items WHERE guild_id=$1 ORDER BY price', [m.guild.id]);
    const sym = await getSetting(m.guild.id, 'money.symbol');
    const desc = rows.map(r => `• **${r.name}** — ${r.price} ${sym}`).join('\n') || 'Boutique vide.';
    m.reply({ embeds: [embed('🛒 Boutique', desc, '#0099ff')] });
  },
});
loadPrefix('buy', {
  execute: async (m, args) => {
    const name = args.join(' ');
    const { rows } = await pool.query('SELECT * FROM items WHERE guild_id=$1 AND name=$2', [m.guild.id, name]);
    if (!rows.length) return m.reply({ embeds: [err('Item introuvable.')] });
    const it = rows[0];
    await ensureStartingBalance(m.author.id, m.guild.id);
    if (!(await debit(m.author.id, m.guild.id, it.price, 'buy_item'))) return m.reply({ embeds: [err('Solde insuffisant.')] });
    await pool.query(
      `INSERT INTO inventories (user_id,item_id) VALUES ($1,$2)
       ON CONFLICT (user_id,item_id) DO UPDATE SET quantity = inventories.quantity + 1`,
      [m.author.id, it.item_id]
    );
    if (it.role_id) {
      const role = m.guild.roles.cache.get(String(it.role_id));
      if (role) await m.member.roles.add(role).catch(() => {});
    }
    m.reply({ embeds: [ok(`Acheté **${it.name}**.`)] });
  },
});
loadPrefix('inventory', {
  execute: async (m) => {
    const { rows } = await pool.query(
      `SELECT i.name, inv.quantity FROM inventories inv
       JOIN items i ON i.item_id=inv.item_id WHERE inv.user_id=$1 AND i.guild_id=$2`,
      [m.author.id, m.guild.id]
    );
    m.reply({ embeds: [info(rows.map(r => `• ${r.name} ×${r.quantity}`).join('\n') || 'Inventaire vide.')] });
  },
});