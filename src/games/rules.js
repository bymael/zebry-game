/**
 * Règles de tous les jeux Zebry Game.
 * Chaque entrée : { name, emoji, short, rules, payouts }
 * - short : résumé 1 ligne (utilisé dans /regles sans argument)
 * - rules : explication complète (markdown Discord)
 * - payouts : tableau des gains (affiché en embed)
 */

export const RULES = {
  roulette: {
    name: 'Roulette',
    emoji: '🎡',
    short: 'Parie sur une couleur, une parité, une douzaine ou un numéro.',
    rules: [
      'La roulette comporte **37 cases** : les numéros **1 à 36** (rouge ou noir) et le **0** (vert).',
      'Tu choisis un pari et une mise. Un numéro est tiré au hasard.',
      '',
      '**Paris possibles :**',
      '• `rouge` ou `noir` — la couleur du numéro',
      '• `pair` ou `impair` — la parité (le 0 fait perdre les deux)',
      '• `1st` (1-12), `2nd` (13-24), `3rd` (25-36) — la douzaine',
      '• un **numéro entre 1 et 36** — le numéro exact',
      '',
      '**Exemple :** `/roulette mise:100 pari:rouge`',
    ].join('\n'),
    payouts: [
      'Couleur (rouge/noir) → **x2**',
      'Parité (pair/impair) → **x2**',
      'Douzaine (1st/2nd/3rd) → **x3**',
      'Numéro exact → **x36**',
      'Le 0 fait perdre tous les paris sauf le numéro 0.',
    ],
  },

  blackjack: {
    name: 'Blackjack',
    emoji: '🃏',
    short: 'Approche-toi de 21 sans dépasser, plus que le croupier.',
    rules: [
      'Tu reçois **2 cartes**, le croupier aussi. Le but est de s\'approcher de **21** sans dépasser.',
      '',
      '**Valeurs des cartes :**',
      '• 2 à 10 → leur valeur',
      '• Valet, Dame, Roi → **10**',
      '• As → **1 ou 11** (le bot choisit la valeur qui aide le plus)',
      '',
      '**Déroulement :**',
      '1. Le croupier tire des cartes tant que son total est **inférieur à 17**.',
      '2. Si ton total dépasse 21 → tu perds immédiatement (**bust**).',
      '3. Si le croupier dépasse 21 → tu gagnes.',
      '4. Sinon, le plus proche de 21 gagne.',
      '5. Égalité → mise remboursée.',
      '',
      '**Exemple :** `/blackjack mise:100`',
    ].join('\n'),
    payouts: [
      'Tu gagnes → **x2**',
      'Égalité → **x1** (mise remboursée)',
      'Tu perds ou bust → **x0**',
    ],
  },

  slotmachine: {
    name: 'Machine à sous',
    emoji: '🎰',
    short: 'Aligne 3 émojis identiques pour décrocher le jackpot.',
    rules: [
      'Trois rouleaux tournent et affichent chacun un émoji tiré au hasard.',
      'Tu gagnes **uniquement si les 3 émojis sont identiques**.',
      '',
      'Les émojis utilisés sont définis par le serveur (par défaut : 🍒 🍋 🍇 ⭐ 💎).',
      '',
      '**Exemple :** `/slotmachine mise:50`',
    ].join('\n'),
    payouts: [
      '3 émojis identiques → **x3**',
      'Sinon → **x0**',
    ],
  },

  coinflip: {
    name: 'Pile ou Face',
    emoji: '🪙',
    short: 'Parie sur pile ou face, 50/50.',
    rules: [
      'Une pièce est lancée. Tu paries sur **pile** ou **face**.',
      'Tu as **50 % de chances** de gagner.',
      '',
      '**Exemple :** `/coinflip mise:100 choix:pile`',
    ].join('\n'),
    payouts: [
      'Bon choix → **x2**',
      'Mauvais choix → **x0**',
    ],
  },

  demineur: {
    name: 'Démineur',
    emoji: '💣',
    short: 'Clique sur des cases sans tomber sur une bombe.',
    rules: [
      'Une grille de **5×5** contient **5 bombes** cachées (configurable par l\'admin).',
      'Tu as **60 secondes** pour cliquer sur un maximum de cases **sans bombe**.',
      '',
      '**Déroulement :**',
      '1. Clique sur une case pour la révéler.',
      '2. Si c\'est une case sûre, tu continues.',
      '3. Si c\'est une bombe → tu perds immédiatement ta mise.',
      '4. Si tu survis jusqu\'au bout des 60 secondes → tu gagnes.',
      '',
      '**Exemple :** `/demineur mise:100`',
    ].join('\n'),
    payouts: [
      'Survie jusqu\'à la fin du timer → **x2**',
      'Bombe touchée → **x0**',
      'Temps écoulé sans clic → **x0** (la mise est perdue)',
    ],
  },

  '4align': {
    name: '4align',
    emoji: '🔴',
    short: 'Aligne 4 jetons avant le bot sur une grille 6×7.',
    rules: [
      'Grille de **6 lignes × 7 colonnes**. Tu joues **🔴**, le bot joue **🟡**.',
      'Chacun joue à tour de rôle. Les jetons tombent au plus bas de la colonne choisie.',
      '',
      '**But :** aligner **4 jetons de ta couleur** horizontalement, verticalement ou en diagonale.',
      '',
      '**Déroulement :**',
      '1. Clique sur le bouton d\'une colonne (1 à 7).',
      '2. Ton jeton tombe dans cette colonne.',
      '3. Le bot joue automatiquement (il essaie de gagner, sinon de bloquer, sinon il joue au centre).',
      '4. Premier à aligner 4 → gagne.',
      '',
      '**Exemple :** `/4align mise:100`',
    ].join('\n'),
    payouts: [
      'Tu alignes 4 → **x2**',
      'Match nul (grille pleine) → **x1** (remboursé)',
      'Le bot aligne 4 → **x0**',
    ],
  },

  poker: {
    name: 'Poker',
    emoji: '🃏',
    short: 'Une main de Texas Hold\'em contre le bot, meilleure combinaison gagne.',
    rules: [
      'Tu joues **une seule main** contre le bot. Vous recevez chacun 2 cartes privées, et 5 cartes communes sont posées sur la table.',
      'La **meilleure combinaison de 5 cartes** (parmi tes 2 + les 5 communes) gagne.',
      '',
      '**Ordre des combinaisons (du plus fort au plus faible) :**',
      '1. Quinte flush (5 cartes consécutives même couleur)',
      '2. Carré (4 cartes identiques)',
      '3. Full (3 + 2 cartes identiques)',
      '4. Couleur (5 cartes de la même couleur)',
      '5. Quinte (5 cartes consécutives)',
      '6. Brelan (3 cartes identiques)',
      '7. Deux paires',
      '8. Une paire',
      '9. Hauteur (carte la plus haute)',
      '',
      '**Exemple :** `/poker mise:100`',
    ].join('\n'),
    payouts: [
      'Ta main est meilleure → **x2**',
      'Égalité → **x1** (mise remboursée)',
      'Le bot gagne → **x0**',
    ],
  },
};

export const GAME_KEYS = Object.keys(RULES);

/** Renvoie les règles d'un jeu par sa clé, ou null. */
export function getRules(key) {
  return RULES[key.toLowerCase()] ?? null;
}