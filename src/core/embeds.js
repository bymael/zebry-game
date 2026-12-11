import { EmbedBuilder } from 'discord.js';

export function embed(title, description, color = '#0099ff') {
  return new EmbedBuilder().setTitle(title).setDescription(description).setColor(color);
}
export function ok(desc) { return embed('✅ Succès', desc, '#00cc66'); }
export function err(desc) { return embed('❌ Erreur', desc, '#cc3333'); }
export function info(desc) { return embed('ℹ️ Info', desc, '#0099ff'); }