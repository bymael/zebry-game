import 'dotenv/config';
import { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

const commands = [
  // ---------- PUBLIC ----------
  new SlashCommandBuilder().setName('ping').setDescription('Répond pong'),

  new SlashCommandBuilder().setName('regles').setDescription('Affiche les règles d\'un jeu')
    .addStringOption(o => o.setName('jeu').setDescription('Nom du jeu (vide = tous)').setRequired(false)
      .addChoices(
        { name: 'Roulette', value: 'roulette' },
        { name: 'Blackjack', value: 'blackjack' },
        { name: 'Machine à sous', value: 'slotmachine' },
        { name: 'Pile ou Face', value: 'coinflip' },
        { name: 'Démineur', value: 'demineur' },
        { name: '4align', value: '4align' },
        { name: 'Poker', value: 'poker' },
      )),

  new SlashCommandBuilder().setName('bal').setDescription('Affiche ton solde')
    .addUserOption(o => o.setName('membre').setDescription('Voir le solde d\'un membre').setRequired(false)),

  new SlashCommandBuilder().setName('leaderboard').setDescription('Top 10 des fortunes'),
  new SlashCommandBuilder().setName('free').setDescription('Récupère une récompense gratuite'),

  new SlashCommandBuilder().setName('roulette').setDescription('Joue à la roulette')
    .addIntegerOption(o => o.setName('mise').setDescription('Montant').setRequired(true).setMinValue(1))
    .addStringOption(o => o.setName('pari').setDescription('rouge/noir/pair/impair/1st/2nd/3rd/1-36').setRequired(true)),

  new SlashCommandBuilder().setName('blackjack').setDescription('Joue au blackjack')
    .addIntegerOption(o => o.setName('mise').setDescription('Montant').setRequired(true).setMinValue(1)),

  new SlashCommandBuilder().setName('slotmachine').setDescription('Joue à la machine à sous')
    .addIntegerOption(o => o.setName('mise').setDescription('Montant').setRequired(true).setMinValue(1)),

  new SlashCommandBuilder().setName('coinflip').setDescription('Pile ou face')
    .addIntegerOption(o => o.setName('mise').setDescription('Montant').setRequired(true).setMinValue(1))
    .addStringOption(o => o.setName('choix').setDescription('pile ou face').setRequired(true)
      .addChoices({ name: 'Pile', value: 'pile' }, { name: 'Face', value: 'face' })),

  new SlashCommandBuilder().setName('demineur').setDescription('Joue au démineur')
    .addIntegerOption(o => o.setName('mise').setDescription('Montant').setRequired(true).setMinValue(1)),

  new SlashCommandBuilder().setName('4align').setDescription('Joue au 4align contre le bot')
    .addIntegerOption(o => o.setName('mise').setDescription('Montant').setRequired(true).setMinValue(1)),

  new SlashCommandBuilder().setName('poker').setDescription('Joue une main de poker contre le bot')
    .addIntegerOption(o => o.setName('mise').setDescription('Montant').setRequired(true).setMinValue(1)),

  new SlashCommandBuilder().setName('shop').setDescription('Affiche la boutique'),
  new SlashCommandBuilder().setName('buy').setDescription('Achète un item')
    .addStringOption(o => o.setName('item').setDescription('Nom de l\'item').setRequired(true)),
  new SlashCommandBuilder().setName('inventory').setDescription('Affiche ton inventaire'),

  // ---------- ADMIN SERVEUR ----------
  new SlashCommandBuilder().setName('set-prefix').setDescription('Change le préfixe des commandes du serveur')
    .addStringOption(o => o.setName('prefix').setDescription('1 à 3 caractères, ou "reset"').setRequired(true).setMaxLength(10))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('set-money-symbol').setDescription('Change le symbole monétaire')
    .addStringOption(o => o.setName('symbole').setDescription('Emoji ou texte').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('set-first-balance').setDescription('Change la mise de départ')
    .addIntegerOption(o => o.setName('montant').setDescription('Montant').setRequired(true).setMinValue(0))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('set-free').setDescription('Configure la récompense free')
    .addIntegerOption(o => o.setName('min').setDescription('Min').setRequired(true).setMinValue(0))
    .addIntegerOption(o => o.setName('max').setDescription('Max').setRequired(true).setMinValue(0))
    .addIntegerOption(o => o.setName('cooldown').setDescription('Cooldown en secondes').setRequired(true).setMinValue(1))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('set-msg').setDescription('Configure le gain par message')
    .addIntegerOption(o => o.setName('montant').setDescription('Montant par message').setRequired(true).setMinValue(0))
    .addIntegerOption(o => o.setName('cooldown').setDescription('Cooldown en secondes').setRequired(true).setMinValue(1))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('set-game').setDescription('Configure un jeu')
    .addStringOption(o => o.setName('jeu').setDescription('Jeu').setRequired(true)
      .addChoices(
        { name: 'roulette', value: 'roulette' },
        { name: 'blackjack', value: 'blackjack' },
        { name: 'slotmachine', value: 'slotmachine' },
        { name: 'demineur', value: 'demineur' },
        { name: 'coinflip', value: 'coinflip' },
        { name: '4align', value: 'fouralign' },
      ))
    .addStringOption(o => o.setName('champ').setDescription('Champ').setRequired(true)
      .addChoices({ name: 'gain', value: 'gain' }, { name: 'winrate', value: 'winrate' }, { name: 'bombs', value: 'bombs' }))
    .addNumberOption(o => o.setName('valeur').setDescription('Valeur (winrate en %)').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('add-money').setDescription('Ajoute de l\'argent à un membre')
    .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true))
    .addIntegerOption(o => o.setName('montant').setDescription('Montant').setRequired(true).setMinValue(1))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('remove-money').setDescription('Retire de l\'argent à un membre')
    .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true))
    .addIntegerOption(o => o.setName('montant').setDescription('Montant').setRequired(true).setMinValue(1))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('settings').setDescription('Affiche les paramètres du serveur')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('item-create').setDescription('Crée un item dans la boutique')
    .addStringOption(o => o.setName('nom').setDescription('Nom de l\'item').setRequired(true))
    .addIntegerOption(o => o.setName('prix').setDescription('Prix').setRequired(true).setMinValue(0))
    .addStringOption(o => o.setName('description').setDescription('Description').setRequired(false))
    .addRoleOption(o => o.setName('role').setDescription('Rôle donné à l\'achat').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder().setName('item-delete').setDescription('Supprime un item')
    .addStringOption(o => o.setName('nom').setDescription('Nom').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
].map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

const route = process.env.GUILD_ID
  ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
  : Routes.applicationCommands(process.env.CLIENT_ID);

try {
  const data = await rest.put(route, { body: commands });
  console.log(`✅ ${data.length} slash commands déployées ${process.env.GUILD_ID ? `sur la guilde ${process.env.GUILD_ID}` : 'globalement'}.`);
  console.log('⏳ Les commandes globales peuvent mettre jusqu\'à 1h à apparaître. Utilise GUILD_ID pour tester instantanément.');
} catch (e) {
  console.error('❌ Erreur de déploiement :', e);
  process.exit(1);
}
