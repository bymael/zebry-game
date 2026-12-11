import { loadPrefix } from '../../handlers/prefixHandler.js';
import { getSetting } from '../../core/settings.js';
import { ensureStartingBalance, debit, credit } from '../../core/wallet.js';
import { ok, err, info, embed } from '../../core/embeds.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import * as Roulette from '../../games/roulette.js';
import * as BJ from '../../games/blackjack.js';
import * as SM from '../../games/slotmachine.js';
import * as DM from '../../games/demineur.js';
import * as CF from '../../games/coinflip.js';

/**
 * Débite la mise, renvoie { amount } ou null si échec.
 * ⚠️ On débite AVANT de jouer. Le gain est crédité après, une seule fois.
 */
async function stake(m, bet) {
  const amount = Number(bet);
  if (!Number.isFinite(amount) || amount <= 0) {
    await m.reply({ embeds: [err('Mise invalide.')] });
    return null;
  }
  await ensureStartingBalance(m.author.id, m.guild.id);
  if (!(await debit(m.author.id, m.guild.id, amount, 'game_stake'))) {
    await m.reply({ embeds: [err('Solde insuffisant.')] });
    return null;
  }
  return { amount };
}

/** Crédite le gain total (mise × multiplicateur) et affiche le résultat. */
async function settle(m, title, amount, multiplier, detail) {
  if (multiplier > 0) {
    await credit(m.author.id, m.guild.id, amount * multiplier, 'game_win');
    const net = amount * multiplier - amount;
    return m.reply({ embeds: [embed(title, `${detail}\n\n✅ **Gain net : +${net}**`, '#00cc66')] });
  }
  return m.reply({ embeds: [embed(title, `${detail}\n\n❌ **Perdu : -${amount}**`, '#cc3333')] });
}

// ---------- ROULETTE ----------
loadPrefix('roulette', {
  execute: async (m, args) => {
    const s = await stake(m, args[0]);
    if (!s) return;
    const choice = (args[1] ?? '').toLowerCase();
    if (!choice) {
      await credit(m.author.id, m.guild.id, s.amount, 'refund');
      return m.reply({ embeds: [err('Usage : `*roulette <mise> <pari>`')] });
    }
    const result = Roulette.spin();
    const mult = Roulette.payout(choice, result);
    const color = result === 0 ? '🟢' : Roulette.isRed(result) ? '🔴' : '⚫';
    await settle(m, '🎡 Roulette', s.amount, mult, `${color} Résultat : **${result}**`);
  },
});

// ---------- BLACKJACK ----------
loadPrefix('blackjack', {
  execute: async (m, args) => {
    const s = await stake(m, args[0]);
    if (!s) return;
    const deck = BJ.newDeck();
    const player = [deck.pop(), deck.pop()];
    const dealer = [deck.pop(), deck.pop()];
    while (BJ.value(dealer) < 17) dealer.push(deck.pop());
    const pv = BJ.value(player), dv = BJ.value(dealer);
    let mult = 0;
    if (pv > 21) mult = 0;
    else if (dv > 21) mult = 2;
    else if (pv > dv) mult = 2;
    else if (pv === dv) mult = 1;
    const detail = `🃏 Toi : ${BJ.fmt(player)} (**${pv}**)\n🎩 Croupier : ${BJ.fmt(dealer)} (**${dv}**)`;
    await settle(m, '🃏 Blackjack', s.amount, mult, detail);
  },
});

// ---------- SLOT MACHINE ----------
loadPrefix('slotmachine', {
  execute: async (m, args) => {
    const s = await stake(m, args[0]);
    if (!s) return;
    const pack = await getSetting(m.guild.id, 'game.emoji_pack');
    const reel = SM.spin(pack);
    const win = SM.isWin(reel);
    const mult = win ? await getSetting(m.guild.id, 'game.slotmachine.gain') : 0;
    await settle(m, '🎰 Slot Machine', s.amount, mult, reel.join(' | '));
  },
});

// ---------- COINFLIP ----------
loadPrefix('coinflip', {
  execute: async (m, args) => {
    const s = await stake(m, args[0]);
    if (!s) return;
    const choice = (args[1] ?? '').toLowerCase();
    if (!['pile', 'face'].includes(choice)) {
      await credit(m.author.id, m.guild.id, s.amount, 'refund');
      return m.reply({ embeds: [err('Choix : `pile` ou `face`.')] });
    }
    const result = CF.flip();
    const mult = result === choice ? 2 : 0;
    await settle(m, '🪙 Pile ou Face', s.amount, mult, `Résultat : **${result}**`);
  },
});

// ---------- DÉMINEUR (corrigé : plus de crédit après explosion) ----------
loadPrefix('demineur', {
  execute: async (m, args) => {
    const s = await stake(m, args[0]);
    if (!s) return;
    const bombs = await getSetting(m.guild.id, 'game.demineur.bombs');
    const grid = DM.generateGrid(5, bombs);

    const rows = [];
    for (let r = 0; r < 5; r++) {
      const row = new ActionRowBuilder();
      for (let c = 0; c < 5; c++) {
        row.addComponents(new ButtonBuilder()
          .setCustomId(`dm:${r}:${c}`)
          .setLabel('❓')
          .setStyle(ButtonStyle.Secondary));
      }
      rows.push(row);
    }
    const msg = await m.reply({
      embeds: [info(`💣 Démineur — mise **${s.amount}**. Clique sur une case.`)],
      components: rows,
    });

    let exploded = false;
    const collector = msg.createMessageComponentCollector({ time: 60_000 });

    collector.on('collect', async (i) => {
      if (i.user.id !== m.author.id) {
        return i.reply({ content: 'Ce n\'est pas ta partie.', ephemeral: true });
      }
      const [, rr, cc] = i.customId.split(':');
      const isBomb = grid[Number(rr)][Number(cc)] === 1;
      if (isBomb) {
        exploded = true;
        await i.update({ embeds: [err(`💥 Bombe ! Tu perds **${s.amount}**.`)], components: [] });
        collector.stop('boom');
      } else {
        await i.update({ embeds: [info('✅ Case sûre. Continue...')], components: rows });
      }
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'boom' || exploded) return; // déjà géré
      const mult = await getSetting(m.guild.id, 'game.demineur.gain');
      await credit(m.author.id, m.guild.id, s.amount * mult, 'game_demineur_win');
      await m.channel.send({ embeds: [ok(`🎉 Temps écoulé sans bombe : **+${s.amount * mult - s.amount}**`)] });
    });
  },
});