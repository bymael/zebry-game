import {
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

import { RULES, GAME_KEYS, getRules } from '../../games/rules.js';
import { loadSlash } from '../../handlers/slashHandler.js';
import { pool } from '../../database/pool.js';
import { setSetting, getSetting } from '../../core/settings.js';
import {
  credit,
  debit,
  ensureStartingBalance,
  ensureWallet,
  getBalance,
} from '../../core/wallet.js';
import { ok, err, info, embed } from '../../core/embeds.js';

import * as Roulette from '../../games/roulette.js';
import * as BJ from '../../games/blackjack.js';
import * as SM from '../../games/slotmachine.js';
import * as DM from '../../games/demineur.js';
import * as CF from '../../games/coinflip.js';
import * as FA from '../../games/fourAlign.js';
import * as PK from '../../games/poker.js';

/* ============================================================
 * HELPERS
 * ============================================================ */

function isAdmin(i) {
  return i.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
}

/**
 * Débite la mise AVANT de jouer.
 * Renvoie { amount } ou null si échec (déjà répondu à l'utilisateur).
 */
async function stake(i, bet) {
  const amount = Number(bet);
  if (!Number.isFinite(amount) || amount <= 0) {
    await i.reply({ embeds: [err('Mise invalide.')], ephemeral: true });
    return null;
  }
  await ensureStartingBalance(i.user.id, i.guildId);
  if (!(await debit(i.user.id, i.guildId, amount, 'game_stake'))) {
    await i.reply({ embeds: [err('Solde insuffisant.')], ephemeral: true });
    return null;
  }
  return { amount };
}

/**
 * Crédite le gain total (mise × multiplicateur) et affiche le résultat.
 * multiplier = 0 → perdu, 1 → push (remboursé), 2 → x2, etc.
 */
async function settle(i, title, amount, multiplier, detail) {
  if (multiplier > 0) {
    await credit(i.user.id, i.guildId, amount * multiplier, 'game_win');
    const net = amount * multiplier - amount;
    const sign = net >= 0 ? '+' : '';
    return i.reply({
      embeds: [embed(title, `${detail}\n\n✅ **Gain net : ${sign}${net}**`, '#00cc66')],
    });
  }
  return i.reply({
    embeds: [embed(title, `${detail}\n\n❌ **Perdu : -${amount}**`, '#cc3333')],
  });
}

/* ============================================================
 * COMMANDES PUBLIQUES — BASE
 * ============================================================ */

loadSlash('ping', async i => {
  await i.reply('Pong 🏓');
});

loadSlash('regles', async i => {
  const key = i.options.getString('jeu');

  // Sans argument → liste tous les jeux
  if (!key) {
    const lines = GAME_KEYS.map(k => {
      const r = RULES[k];
      return `${r.emoji} **${r.name}** — ${r.short}\n   ↳ \`/regles jeu:${k}\``;
    });
    return i.reply({
      embeds: [embed(
        '📖 Règles des jeux',
        `${lines.join('\n\n')}\n\n💡 Utilise \`/regles jeu:<nom>\` pour le détail d'un jeu.`,
        '#0099ff'
      )],
    });
  }

  // Avec argument → règles détaillées
  const r = getRules(key);
  if (!r) {
    return i.reply({ embeds: [err(`Jeu \`${key}\` introuvable.`)], ephemeral: true });
  }

  const payouts = r.payouts.map(p => `• ${p}`).join('\n');
  await i.reply({
    embeds: [
      embed(
        `${r.emoji} Règles — ${r.name}`,
        `${r.rules}\n\n**💰 Gains**\n${payouts}`,
        '#0099ff'
      ),
    ],
  });
});

loadSlash('bal', async i => {
  const target = i.options.getUser('membre')?.id ?? i.user.id;
  await ensureStartingBalance(target, i.guildId);
  const bal = await getBalance(target, i.guildId);
  const sym = await getSetting(i.guildId, 'money.symbol');
  await i.reply({
    embeds: [info(`💳 <@${target}> : **${bal.toLocaleString()} ${sym}**`)],
  });
});

loadSlash('leaderboard', async i => {
  const { rows } = await pool.query(
    'SELECT user_id, balance FROM wallets WHERE guild_id=$1 ORDER BY balance DESC LIMIT 10',
    [i.guildId]
  );
  if (!rows.length) return i.reply({ embeds: [info('Aucun classement.')] });
  const sym = await getSetting(i.guildId, 'money.symbol');
  const desc = rows
    .map((r, k) => `**${k + 1}.** <@${r.user_id}> — ${Number(r.balance).toLocaleString()} ${sym}`)
    .join('\n');
  await i.reply({ embeds: [embed('🏆 Classement', desc, '#ffcc00')] });
});

loadSlash('free', async i => {
  await ensureStartingBalance(i.user.id, i.guildId);
  const cd = await getSetting(i.guildId, 'money.free.cooldown_sec');
  const { rows } = await pool.query(
    'SELECT last_free_at FROM wallets WHERE user_id=$1 AND guild_id=$2',
    [i.user.id, i.guildId]
  );
  const last = rows[0]?.last_free_at ? new Date(rows[0].last_free_at).getTime() : 0;
  if (Date.now() - last < cd * 1000) {
    const rem = Math.ceil((cd * 1000 - (Date.now() - last)) / 1000);
    return i.reply({ embeds: [err(`Attends encore **${rem}s**.`)] });
  }
  const min = await getSetting(i.guildId, 'money.free.min');
  const max = await getSetting(i.guildId, 'money.free.max');
  const amount = Math.floor(Math.random() * (max - min + 1)) + min;
  await credit(i.user.id, i.guildId, amount, 'free');
  await pool.query(
    'UPDATE wallets SET last_free_at=NOW() WHERE user_id=$1 AND guild_id=$2',
    [i.user.id, i.guildId]
  );
  await i.reply({ embeds: [ok(`🎁 Tu as reçu **${amount}**.`)] });
});

/* ============================================================
 * JEUX — ROULETTE / BLACKJACK / SLOT / COINFLIP
 * ============================================================ */

loadSlash('roulette', async i => {
  const s = await stake(i, i.options.getInteger('mise'));
  if (!s) return;
  const choice = i.options.getString('pari').toLowerCase();
  const result = Roulette.spin();
  const mult = Roulette.payout(choice, result);
  const color = result === 0 ? '🟢' : Roulette.isRed(result) ? '🔴' : '⚫';
  await settle(i, '🎡 Roulette', s.amount, mult, `${color} Résultat : **${result}**`);
  async function stake(i, bet) {
  const amount = Number(bet);
  if (!Number.isFinite(amount) || amount <= 0) {
    await i.reply({
      embeds: [err('Mise invalide. Utilise `/regles` pour voir comment jouer.')],
      ephemeral: true,
    });
    return null;
  }
  await ensureStartingBalance(i.user.id, i.guildId);
  if (!(await debit(i.user.id, i.guildId, amount, 'game_stake'))) {
    await i.reply({ embeds: [err('Solde insuffisant.')], ephemeral: true });
    return null;
  }
  return { amount };
}
});

loadSlash('blackjack', async i => {
  const s = await stake(i, i.options.getInteger('mise'));
  if (!s) return;
  const deck = BJ.newDeck();
  const player = [deck.pop(), deck.pop()];
  const dealer = [deck.pop(), deck.pop()];
  while (BJ.value(dealer) < 17) dealer.push(deck.pop());
  const pv = BJ.value(player);
  const dv = BJ.value(dealer);
  let mult = 0;
  if (pv > 21) mult = 0;
  else if (dv > 21) mult = 2;
  else if (pv > dv) mult = 2;
  else if (pv === dv) mult = 1;
  const detail = `🃏 Toi : ${BJ.fmt(player)} (**${pv}**)\n🎩 Croupier : ${BJ.fmt(dealer)} (**${dv}**)`;
  await settle(i, '🃏 Blackjack', s.amount, mult, detail);
  async function stake(i, bet) {
  const amount = Number(bet);
  if (!Number.isFinite(amount) || amount <= 0) {
    await i.reply({
      embeds: [err('Mise invalide. Utilise `/regles` pour voir comment jouer.')],
      ephemeral: true,
    });
    return null;
  }
  await ensureStartingBalance(i.user.id, i.guildId);
  if (!(await debit(i.user.id, i.guildId, amount, 'game_stake'))) {
    await i.reply({ embeds: [err('Solde insuffisant.')], ephemeral: true });
    return null;
  }
  return { amount };
}
});

loadSlash('slotmachine', async i => {
  const s = await stake(i, i.options.getInteger('mise'));
  if (!s) return;
  const pack = await getSetting(i.guildId, 'game.emoji_pack');
  const reel = SM.spin(pack);
  const win = SM.isWin(reel);
  const mult = win ? await getSetting(i.guildId, 'game.slotmachine.gain') : 0;
  await settle(i, '🎰 Slot Machine', s.amount, mult, reel.join(' | '));
  async function stake(i, bet) {
  const amount = Number(bet);
  if (!Number.isFinite(amount) || amount <= 0) {
    await i.reply({
      embeds: [err('Mise invalide. Utilise `/regles` pour voir comment jouer.')],
      ephemeral: true,
    });
    return null;
  }
  await ensureStartingBalance(i.user.id, i.guildId);
  if (!(await debit(i.user.id, i.guildId, amount, 'game_stake'))) {
    await i.reply({ embeds: [err('Solde insuffisant.')], ephemeral: true });
    return null;
  }
  return { amount };
}
});

loadSlash('coinflip', async i => {
  const s = await stake(i, i.options.getInteger('mise'));
  if (!s) return;
  const choice = i.options.getString('choix');
  const result = CF.flip();
  const mult = result === choice ? 2 : 0;
  await settle(i, '🪙 Pile ou Face', s.amount, mult, `Résultat : **${result}**`);
  async function stake(i, bet) {
  const amount = Number(bet);
  if (!Number.isFinite(amount) || amount <= 0) {
    await i.reply({
      embeds: [err('Mise invalide. Utilise `/regles` pour voir comment jouer.')],
      ephemeral: true,
    });
    return null;
  }
  await ensureStartingBalance(i.user.id, i.guildId);
  if (!(await debit(i.user.id, i.guildId, amount, 'game_stake'))) {
    await i.reply({ embeds: [err('Solde insuffisant.')], ephemeral: true });
    return null;
  }
  return { amount };
}
});

/* ============================================================
 * DÉMINEUR (interactif, boutons)
 * ============================================================ */

loadSlash('demineur', async i => {
  const s = await stake(i, i.options.getInteger('mise'));
  if (!s) return;

  const bombs = await getSetting(i.guildId, 'game.demineur.bombs');
  const grid = DM.generateGrid(5, bombs);

  const buildRows = () => {
    const rows = [];
    for (let r = 0; r < 5; r++) {
      const row = new ActionRowBuilder();
      for (let c = 0; c < 5; c++) {
        row.addComponents(
          new ButtonBuilder()
            .setCustomId(`dm:${r}:${c}`)
            .setLabel('❓')
            .setStyle(ButtonStyle.Secondary)
        );
      }
      rows.push(row);
    }
    return rows;
  };

  await i.reply({
    embeds: [info(`💣 Démineur — mise **${s.amount}**. Clique sur une case.`)],
    components: buildRows(),
  });

  const msg = await i.fetchReply();
  let exploded = false;
  const collector = msg.createMessageComponentCollector({ time: 60_000 });

  collector.on('collect', async c => {
    if (c.user.id !== i.user.id) {
      return c.reply({ content: 'Ce n\'est pas ta partie.', ephemeral: true });
    }
    const [, rr, cc] = c.customId.split(':');
    const isBomb = grid[Number(rr)][Number(cc)] === 1;
    if (isBomb) {
      exploded = true;
      await c.update({
        embeds: [err(`💥 Bombe ! Tu perds **${s.amount}**.`)],
        components: [],
      });
      collector.stop('boom');
    } else {
      await c.update({
        embeds: [info('✅ Case sûre. Continue...')],
        components: buildRows(),
      });
    }
  });

  collector.on('end', async (_, reason) => {
    if (reason === 'boom' || exploded) return;
    const mult = await getSetting(i.guildId, 'game.demineur.gain');
    await credit(i.user.id, i.guildId, s.amount * mult, 'game_demineur_win');
    await i
      .followUp({
        embeds: [ok(`🎉 Temps écoulé sans bombe : **+${s.amount * mult - s.amount}**`)],
      })
      .catch(() => {});
  });
});

/* ============================================================
 * 4ALIGN (vs bot, interactif)
 * ============================================================ */

loadSlash('4align', async i => {
  const s = await stake(i, i.options.getInteger('mise'));
  if (!s) return;

  const board = FA.newBoard();
  let turn = 1; // 1 = joueur, 2 = bot
  let ended = false;

  const buildRows = () => {
    const r1 = new ActionRowBuilder();
    const r2 = new ActionRowBuilder();
    for (let c = 0; c < 7; c++) {
      const btn = new ButtonBuilder()
        .setCustomId(`fa:${c}`)
        .setLabel(String(c + 1))
        .setStyle(ButtonStyle.Primary)
        .setDisabled(ended || board[0][c] !== 0);
      if (c < 4) r1.addComponents(btn);
      else r2.addComponents(btn);
    }
    return [r1, r2];
  };

  await i.reply({ content: FA.render(board), components: buildRows() });
  const msg = await i.fetchReply();
  const collector = msg.createMessageComponentCollector({ time: 180_000 });

  collector.on('collect', async btn => {
    if (btn.user.id !== i.user.id) {
      return btn.reply({ content: 'Ce n\'est pas ta partie.', ephemeral: true });
    }
    if (ended || turn !== 1) return btn.deferUpdate();

    const col = Number(btn.customId.split(':')[1]);
    if (FA.drop(board, col, 1) === -1) return btn.deferUpdate();

    if (FA.checkWin(board, 1)) {
      ended = true;
      const mult = await getSetting(i.guildId, 'game.fouralign.gain');
      await credit(i.user.id, i.guildId, s.amount * mult, 'game_4align_win');
      await btn.update({
        content: `${FA.render(board)}\n\n🏆 **Tu gagnes ! +${s.amount * mult - s.amount}**`,
        components: [],
      });
      return collector.stop();
    }

    if (FA.isFull(board)) {
      ended = true;
      await credit(i.user.id, i.guildId, s.amount, 'game_4align_push');
      await btn.update({
        content: `${FA.render(board)}\n\n🤝 Match nul. Mise remboursée.`,
        components: [],
      });
      return collector.stop();
    }

    // Tour du bot
    turn = 2;
    const botCol = FA.botMove(board);
    FA.drop(board, botCol, 2);

    if (FA.checkWin(board, 2)) {
      ended = true;
      await btn.update({
        content: `${FA.render(board)}\n\n🤖 **Le bot gagne. -${s.amount}**`,
        components: [],
      });
      return collector.stop();
    }

    if (FA.isFull(board)) {
      ended = true;
      await credit(i.user.id, i.guildId, s.amount, 'game_4align_push');
      await btn.update({
        content: `${FA.render(board)}\n\n🤝 Match nul. Mise remboursée.`,
        components: [],
      });
      return collector.stop();
    }

    turn = 1;
    await btn.update({ content: FA.render(board), components: buildRows() });
  });

  collector.on('end', async () => {
    if (!ended) {
      await i.followUp({ content: '⏳ Partie expirée.', ephemeral: true }).catch(() => {});
    }
  });
});

/* ============================================================
 * POKER (vs bot, une seule main)
 * ============================================================ */

loadSlash('poker', async i => {
  const s = await stake(i, i.options.getInteger('mise'));
  if (!s) return;

  const deck = PK.newDeck();
  const player = [deck.pop(), deck.pop()];
  const bot = [deck.pop(), deck.pop()];
  const community = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()];

  const pBest = PK.best5([...player, ...community]);
  const bBest = PK.best5([...bot, ...community]);
  const cmp = PK.compare(pBest.score, bBest.score);

  let mult = 0;
  if (cmp > 0) mult = 2;
  else if (cmp === 0) mult = 1;

  const fmt = cs => cs.map(c => c.r + c.s).join(' ');
  const detail = [
    `🃏 **Toi** : ${fmt(player)} → **${PK.handName(pBest.score)}** (${fmt(pBest.hand)})`,
    `🤖 **Bot** : ${fmt(bot)} → **${PK.handName(bBest.score)}** (${fmt(bBest.hand)})`,
    `🟢 **Table** : ${fmt(community)}`,
  ].join('\n');

  if (mult > 0) {
    await credit(i.user.id, i.guildId, s.amount * mult, 'game_poker_win');
    const net = s.amount * mult - s.amount;
    const sign = net >= 0 ? '+' : '';
    const color = cmp > 0 ? '#00cc66' : '#ffcc00';
    const outcome = cmp > 0 ? '🏆 **Tu gagnes !**' : '🤝 **Égalité, mise remboursée.**';
    await i.reply({
      embeds: [embed('🃏 Poker', `${detail}\n\n${outcome}\nGain net : **${sign}${net}**`, color)],
    });
  } else {
    await i.reply({
      embeds: [embed('🃏 Poker', `${detail}\n\n❌ **Le bot gagne. -${s.amount}**`, '#cc3333')],
    });
  }
});

/* ============================================================
 * SHOP
 * ============================================================ */

loadSlash('shop', async i => {
  const { rows } = await pool.query(
    'SELECT name, price FROM items WHERE guild_id=$1 ORDER BY price',
    [i.guildId]
  );
  const sym = await getSetting(i.guildId, 'money.symbol');
  const desc =
    rows.map(r => `• **${r.name}** — ${r.price} ${sym}`).join('\n') || 'Boutique vide.';
  await i.reply({ embeds: [embed('🛒 Boutique', desc, '#0099ff')] });
});

loadSlash('buy', async i => {
  const name = i.options.getString('item');
  const { rows } = await pool.query(
    'SELECT * FROM items WHERE guild_id=$1 AND name=$2',
    [i.guildId, name]
  );
  if (!rows.length) return i.reply({ embeds: [err('Item introuvable.')], ephemeral: true });

  const it = rows[0];
  await ensureStartingBalance(i.user.id, i.guildId);
  if (!(await debit(i.user.id, i.guildId, it.price, 'buy_item'))) {
    return i.reply({ embeds: [err('Solde insuffisant.')], ephemeral: true });
  }

  await pool.query(
    `INSERT INTO inventories (user_id,item_id) VALUES ($1,$2)
     ON CONFLICT (user_id,item_id) DO UPDATE SET quantity = inventories.quantity + 1`,
    [i.user.id, it.item_id]
  );

  if (it.role_id) {
    const role = i.guild.roles.cache.get(String(it.role_id));
    if (role) await i.member.roles.add(role).catch(() => {});
  }

  await i.reply({ embeds: [ok(`Acheté **${it.name}**.`)] });
});

loadSlash('inventory', async i => {
  const { rows } = await pool.query(
    `SELECT i.name, inv.quantity FROM inventories inv
     JOIN items i ON i.item_id=inv.item_id
     WHERE inv.user_id=$1 AND i.guild_id=$2`,
    [i.user.id, i.guildId]
  );
  await i.reply({
    embeds: [info(rows.map(r => `• ${r.name} ×${r.quantity}`).join('\n') || 'Inventaire vide.')],
  });
});

/* ============================================================
 * ADMIN SERVEUR (ManageGuild)
 * ============================================================ */

loadSlash('set-money-symbol', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  await setSetting(i.guildId, 'money.symbol', i.options.getString('symbole'));
  await i.reply({ embeds: [ok('Symbole mis à jour.')] });
});

loadSlash('set-first-balance', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  await setSetting(i.guildId, 'money.first_balance', i.options.getInteger('montant'));
  await i.reply({ embeds: [ok('Mise de départ mise à jour.')] });
});

loadSlash('set-free', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  await setSetting(i.guildId, 'money.free.min', i.options.getInteger('min'));
  await setSetting(i.guildId, 'money.free.max', i.options.getInteger('max'));
  await setSetting(i.guildId, 'money.free.cooldown_sec', i.options.getInteger('cooldown'));
  await i.reply({ embeds: [ok('Free configuré.')] });
});

loadSlash('set-msg', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  await setSetting(i.guildId, 'money.msg.money', i.options.getInteger('montant'));
  await setSetting(i.guildId, 'money.msg.cooldown_sec', i.options.getInteger('cooldown'));
  await i.reply({ embeds: [ok('Gain par message configuré.')] });
});

loadSlash('set-game', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  const game = i.options.getString('jeu');
  const field = i.options.getString('champ');
  const val = i.options.getNumber('valeur');
  if (field === 'gain') await setSetting(i.guildId, `game.${game}.gain`, val);
  else if (field === 'winrate') await setSetting(i.guildId, `game.${game}.winrate`, val / 100);
  else if (field === 'bombs') await setSetting(i.guildId, `game.${game}.bombs`, val);
  await i.reply({ embeds: [ok(`Paramètre \`${game}.${field}\` mis à jour.`)] });
});

loadSlash('add-money', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  const target = i.options.getUser('membre').id;
  const amount = i.options.getInteger('montant');
  await ensureWallet(target, i.guildId);
  await credit(target, i.guildId, amount, 'admin_add');
  await i.reply({ embeds: [ok(`+${amount} pour <@${target}>.`)] });
});

loadSlash('remove-money', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  const target = i.options.getUser('membre').id;
  const amount = i.options.getInteger('montant');
  const done = await debit(target, i.guildId, amount, 'admin_remove');
  await i.reply({ embeds: [done ? ok('Argent retiré.') : err('Solde insuffisant.')] });
});

loadSlash('settings', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  const keys = [
    'money.symbol',
    'money.first_balance',
    'money.free.min',
    'money.free.max',
    'money.free.cooldown_sec',
    'money.msg.money',
    'money.msg.cooldown_sec',
    'game.roulette.gain',
    'game.blackjack.gain',
    'game.slotmachine.gain',
    'game.slotmachine.winrate',
    'game.demineur.gain',
    'game.demineur.bombs',
    'game.coinflip.gain',
    'game.fouralign.gain',
  ];
  const lines = [];
  for (const k of keys) lines.push(`**${k}** = \`${JSON.stringify(await getSetting(i.guildId, k))}\``);
  await i.reply({
    embeds: [embed('⚙️ Paramètres', lines.join('\n'), '#0099ff')],
    ephemeral: true,
  });
});

loadSlash('item-create', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  const name = i.options.getString('nom');
  const price = i.options.getInteger('prix');
  const desc = i.options.getString('description') ?? '';
  const role = i.options.getRole('role');
  try {
    await pool.query(
      `INSERT INTO items (guild_id,name,price,description,role_id) VALUES ($1,$2,$3,$4,$5)`,
      [i.guildId, name, price, desc, role?.id ?? null]
    );
    await i.reply({ embeds: [ok(`Item **${name}** créé.`)] });
  } catch {
    await i.reply({ embeds: [err('Cet item existe déjà.')], ephemeral: true });
  }
});

loadSlash('item-delete', async i => {
  if (!isAdmin(i)) return i.reply({ embeds: [err('Permission requise.')], ephemeral: true });
  await pool.query('DELETE FROM items WHERE guild_id=$1 AND name=$2', [
    i.guildId,
    i.options.getString('nom'),
  ]);
  await i.reply({ embeds: [ok('Item supprimé.')] });
});