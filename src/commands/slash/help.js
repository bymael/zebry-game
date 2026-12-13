import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { loadSlash } from '../../handlers/slashHandler.js';

const pages = [
  {
    title: 'Commandes publiques',
    description: [
      '**/bal [membre]**\nAffiche la fortune d\'un joueur.',
      '**/leaderboard**\nAffiche le classement des plus grandes fortunes.',
      '**/leaderboard serveur**\nAffiche le classement des meilleurs serveurs.',
      '**/free**\nRécupère une récompense gratuite.',
      '**/regles [jeu]**\nAffiche les règles des jeux.',
      '**/shop**\nAffiche le magasin.',
      '**/inventory**\nAffiche votre inventaire.',
      '**/buy <item>**\nAchète un item du magasin.',
      '**/equip <numéro>**\nÉquipe un item.',
      '**/unequip <numéro>**\nDéséquipe un item.'
    ].join('\n\n')
  },
  {
    title: 'Commandes de jeu',
    description: [
      '**/roulette <mise> <pari>**\nJoue à la roulette.',
      '**/blackjack <mise>**\nJoue au Blackjack.',
      '**/slotmachine <mise>**\nJoue à la Machine à Sous.',
      '**/coinflip <mise> <choix>**\nJoue à Pile ou Face.',
      '**/demineur <mise>**\nJoue au Démineur.',
      '**/4align <mise>**\nJoue au 4align contre le bot.',
      '**/poker <mise>**\nJoue au Poker contre le bot.',
      '**/reaction smash <mise>**\nJoue au Reaction Smash.',
      '**/clickmoji <mise>**\nJoue au Clickmoji.',
      '**/russian-roulette <mise>**\nJoue à la Roulette Russe.'
    ].join('\n\n')
  },
  {
    title: 'Commandes Admin (Serveur)',
    description: [
      '**/game allow/deny [salon]**\nAutorise/interdit les jeux dans un salon.',
      '**/set-prefix <prefix>**\nChange le préfixe du serveur.',
      '**/set-money-symbol <emoji>**\nChange le symbole monétaire.',
      '**/set-first-balance <montant>**\nChange la mise de départ.',
      '**/set-free <min> <max> <cooldown>**\nConfigure la commande free.',
      '**/set-msg <montant> <cooldown>**\nConfigure le gain par message.',
      '**/set-game <jeu> <champ> <valeur>**\nModifie les paramètres d\'un jeu.',
      '**/add-money <membre> <montant>**\nAjoute de l\'argent.',
      '**/remove-money <membre> <montant>**\nRetire de l\'argent.',
      '**/item create <nom>**\nCrée un item dans le shop.',
      '**/item view <nom>**\nAffiche les paramètres d\'un item.',
      '**/item edit <nom> <champ> <valeur>**\nModifie les paramètres d\'un item.',
      '**/item delete <nom>**\nSupprime un item du shop.',
      '**/server-shop**\nAffiche le magasin des serveurs.',
      '**/server-buy <item>**\nAchète un item du magasin des serveurs.',
      '**/server-inventory**\nAffiche l\'inventaire du serveur.',
      '**/server-equip <numéro>**\nÉquipe un item de serveur.',
      '**/server-unequip <numéro>**\nDéséquipe un item de serveur.'
    ].join('\n\n')
  }
];

function buildEmbed(pageIndex) {
  const page = pages[pageIndex];
  return new EmbedBuilder()
    .setTitle(page.title)
    .setDescription(page.description)
    .setColor('#2F3136') // Couleur sombre style Crow
    .setFooter({ text: '🦓 Zebry Game • Page ' + (pageIndex + 1) + '/' + pages.length });
}

function buildButtons(pageIndex) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('help_prev')
      .setLabel('◀')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(pageIndex === 0),
    new ButtonBuilder()
      .setCustomId('help_next')
      .setLabel('▶')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(pageIndex === pages.length - 1)
  );
}

loadSlash('help', async (i) => {
  let currentPage = 0;
  
  await i.reply({ 
    embeds: [buildEmbed(currentPage)], 
    components: [buildButtons(currentPage)] 
  });

  const msg = await i.fetchReply();
  const collector = msg.createMessageComponentCollector({ time: 120000 });

  collector.on('collect', async (btn) => {
    if (btn.user.id !== i.user.id) {
      return btn.reply({ content: 'Ce menu ne vous appartient pas.', ephemeral: true });
    }

    if (btn.customId === 'help_prev' && currentPage > 0) currentPage--;
    if (btn.customId === 'help_next' && currentPage < pages.length - 1) currentPage++;

    await btn.update({ 
      embeds: [buildEmbed(currentPage)], 
      components: [buildButtons(currentPage)] 
    });
  });
});
