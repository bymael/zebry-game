import { Collection } from 'discord.js';
import { loadSlash as _load } from './_slashRegistry.js';

export const slashCommands = new Collection();
export function loadSlash(name, execute) { slashCommands.set(name, execute); }

export async function handleSlash(interaction) {
  const cmd = slashCommands.get(interaction.commandName);
  if (!cmd) return;
  try {
    await cmd(interaction);
  } catch (e) {
    console.error(`[slash:${interaction.commandName}]`, e);
    const payload = { content: '❌ Une erreur est survenue.', ephemeral: true };
    if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => {});
    else await interaction.reply(payload).catch(() => {});
  }
}