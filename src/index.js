import 'dotenv/config';
import { Client, GatewayIntentBits, Partials, Events, ActivityType } from 'discord.js';
import { pool } from './database/pool.js';
import { handleSlash } from './handlers/slashHandler.js';
import { handlePrefix } from './handlers/prefixHandler.js';
import { onMessageCreate } from './handlers/passiveHandler.js';

// Effet de bord : enregistre toutes les commandes
import './commands/owner/index.js';
import './commands/admin/index.js';
import './commands/economy/index.js';
import './commands/games/index.js';
import './commands/shop/index.js';
import './commands/slash/index.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers, // utile pour l'attribution de rôles à l'achat
  ],
  partials: [Partials.Channel],
});

client.once(Events.ClientReady, (c) => {
  console.log(`✅ Zebry Game connecté : ${c.user.tag}`);

  // RÈGLE COMMUNE : statut Streaming "Zebry Dev 1.0"
  c.user.setPresence({
    activities: [{
      name: 'Zebry Dev 1.0',
      type: ActivityType.Streaming,
      url: 'https://twitch.tv/zebry', // URL obligatoire pour le type Streaming
    }],
    status: 'online',
  });
  console.log('📡 Statut : Streaming — Zebry Dev 1.0');
});

client.on(Events.InteractionCreate, (i) => {
  if (i.isChatInputCommand()) handleSlash(i);
});

client.on(Events.MessageCreate, (m) => {
  handlePrefix(m, client);   // gère le ping + les commandes préfixées
  onMessageCreate(m);        // gains passifs (ignore les MP)
});

// Enregistre le serveur à l'arrivée
client.on(Events.GuildCreate, async (g) => {
  await pool.query(
    `INSERT INTO guilds (guild_id, prefix) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [g.id, process.env.DEFAULT_PREFIX ?? '*']
  );
});

process.on('SIGINT', async () => {
  await pool.end();
  process.exit(0);
});
process.on('unhandledRejection', (e) => console.error('[unhandledRejection]', e));

client.login(process.env.DISCORD_TOKEN);
