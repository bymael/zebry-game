# 🦓 Zebry Game

Bot Discord d'économie et de mini-jeux, invitable sur n'importe quel serveur.
Chaque serveur possède sa propre économie, sa propre boutique, son propre préfixe et ses propres réglages.
7 jeux fonctionnels, un espace admin privé pour le propriétaire du bot, et un espace admin par serveur.

---

## 📋 Sommaire

- [Comportement du bot](#-comportement-du-bot)
- [Fonctionnalités](#-fonctionnalités)
- [Prérequis](#-prérequis)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Commandes](#-commandes)
- [Règles des jeux](#-règles-des-jeux)
- [Structure du projet](#-structure-du-projet)
- [Tests](#-tests)
- [Déploiement en production](#-déploiement-en-production)
- [Backup et restauration](#-backup-et-restauration)
- [Sécurité](#-sécurité)
- [Dépannage](#-dépannage)
- [Licence](#-licence)

---

## 🎭 Comportement du bot

- **Statut Discord** : Streaming **« Zebry Dev 1.0 »** en permanence.
- **Ping** : quand le bot est mentionné (`@Zebry Game`, `@Zebry Game help` ou `@Zebry Game aide`), il répond avec **le préfixe actuel du serveur** et un rappel rapide des commandes d'aide.
- **Préfixe par serveur** : chaque serveur choisit son préfixe (1 à 3 caractères) via `/set-prefix` ou `*prefix`. Par défaut : `*`.
- **Commandes owner en MP** : les commandes de l'espace admin privé (`*owner`, `*server list`, `*set name`...) fonctionnent en messages privés.
- **Commandes de jeu** : uniquement en serveur (l'économie est par serveur).
- **Slash commands** : toujours disponibles, en complément du préfixe.

---

## ✨ Fonctionnalités

### 🎮 7 jeux fonctionnels

| Jeu | Description | Multiplicateur max |
|---|---|---|
| 🎡 **Roulette** | Couleur, parité, douzaine ou numéro exact | x36 |
| 🃏 **Blackjack** | Approche-toi de 21 sans dépasser | x2 |
| 🎰 **Machine à sous** | Aligne 3 émojis identiques | x3 |
| 🪙 **Pile ou Face** | Parie sur pile ou face | x2 |
| 💣 **Démineur** | Grille 5×5, survis 60s sans bombe | x2 |
| 🔴 **4align** | Aligne 4 jetons avant le bot | x2 |
| 🃏 **Poker** | Une main de Texas Hold'em contre le bot | x2 |

### 💰 Économie complète

- **Mise de départ** automatique pour chaque nouveau joueur
- **Récompense `/free`** configurable (montant + cooldown)
- **Gain passif par message** (anti-spam intégré)
- **Classement** des fortunes par serveur
- **Transferts** entre joueurs (`*give`)
- **Symboles monétaires** personnalisables par serveur

### 🛒 Boutique et inventaire

- Chaque serveur crée **ses propres items** (`/item-create`)
- Les items peuvent donner des **rôles Discord** à l'achat
- Les membres ont un **inventaire personnel** par serveur

### 👑 Deux espaces admin

**Espace admin serveur** (`ManageGuild`) — slash commands visibles :
- `/set-prefix`, `/set-money-symbol`, `/set-first-balance`, `/set-free`, `/set-msg`, `/set-game`
- `/add-money`, `/remove-money`, `/settings`
- `/item-create`, `/item-delete`

**Espace admin privé** (toi, propriétaire du bot) — commandes préfixées invisibles, **fonctionnent en MP** :
- `*owners`, `*owner`, `*unowner` — gestion des owners du bot
- `*server list`, `*leave`, `*inviteto` — gestion des serveurs
- `*set name`, `*set pic`, `*set banner` — identité du bot
- `*playto`, `*watch`, `*listen`, `*stream`, `*compet` — activité
- `*mainprefix`, `*invisible`, `*remove activity`

### 🏗️ Architecture robuste

- **Transactions atomiques** (pas de double-dépense possible)
- **Anti-spam** sur les gains par message
- **Cooldowns** configurables par serveur
- **Logs d'argent** pour tracer tous les mouvements
- **Tests unitaires** sur les maths des jeux
- **Préfixe dynamique** par serveur avec cache PostgreSQL

---

## 📦 Prérequis

- **Node.js** 20 ou supérieur
- **PostgreSQL** 14 ou supérieur
- Un **token Discord** ([Discord Developer Portal](https://discord.com/developers/applications))

---

## 🚀 Installation

### 1. Cloner le projet

```bash
git clone https://github.com/bymael/zebry-game.git
cd zebry-game
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Créer la base de données

```bash
sudo -u postgres psql
```

```sql
CREATE USER zebry WITH PASSWORD 'motdepasse_fort';
CREATE DATABASE zebry OWNER zebry;
GRANT ALL PRIVILEGES ON DATABASE zebry TO zebry;
\q
```

### 4. Configurer le bot

```bash
cp .env.example .env
# Éditer .env avec tes valeurs
```

### 5. Créer les tables

```bash
npm run migrate
psql $DATABASE_URL -c "\dt"
```

### 6. Déployer les slash commands

```bash
npm run deploy
```

### 7. Lancer le bot

```bash
npm start
```

Tu dois voir :
```
✅ Zebry Game connecté : Zebry Game#XXXX
📡 Statut : Streaming — Zebry Dev 1.0
```

---

## ⚙️ Configuration

Fichier `.env` :

```env
DISCORD_TOKEN=ton_token_ici
CLIENT_ID=ton_client_id
GUILD_ID=
DATABASE_URL=postgresql://zebry:motdepasse_fort@localhost:5432/zebry
OWNER_IDS=123456789012345678
DEFAULT_PREFIX=*
NODE_ENV=production
```

### ⚠️ Points importants

- **`OWNER_IDS`** : ton ID Discord, sans guillemets, sans espaces.
- **`MESSAGE CONTENT INTENT`** : à activer dans le Developer Portal (Bot → Privileged Gateway Intents). Sans ça, `*ping` et la détection de mention ne fonctionnent pas.
- **`SERVER MEMBERS INTENT`** : à activer pour l'attribution de rôles à l'achat.
- **Ne jamais commiter `.env`** sur GitHub.

---

## 🎯 Commandes

### Commandes slash publiques

| Commande | Description |
|---|---|
| `/ping` | Vérifie que le bot répond |
| `/regles [jeu]` | Affiche les règles d'un jeu (ou tous les jeux) |
| `/bal [membre]` | Affiche ton solde (ou celui d'un membre) |
| `/leaderboard` | Top 10 des fortunes du serveur |
| `/free` | Récupère une récompense gratuite |
| `/roulette <mise> <pari>` | Joue à la roulette |
| `/blackjack <mise>` | Joue au blackjack |
| `/slotmachine <mise>` | Joue à la machine à sous |
| `/coinflip <mise> <choix>` | Joue à pile ou face |
| `/demineur <mise>` | Joue au démineur |
| `/4align <mise>` | Joue au 4align contre le bot |
| `/poker <mise>` | Joue une main de poker contre le bot |
| `/shop` | Affiche la boutique du serveur |
| `/buy <item>` | Achète un item |
| `/inventory` | Affiche ton inventaire |

### Commandes slash admin serveur (`ManageGuild`)

| Commande | Description |
|---|---|
| `/set-prefix <prefix>` | Change le préfixe du serveur (`reset` pour défaut) |
| `/set-money-symbol <symbole>` | Change le symbole monétaire |
| `/set-first-balance <montant>` | Change la mise de départ |
| `/set-free <min> <max> <cooldown>` | Configure le `/free` |
| `/set-msg <montant> <cooldown>` | Configure le gain par message |
| `/set-game <jeu> <champ> <valeur>` | Configure un jeu (gain, winrate, bombs) |
| `/add-money <membre> <montant>` | Ajoute de l'argent à un membre |
| `/remove-money <membre> <montant>` | Retire de l'argent à un membre |
| `/settings` | Affiche tous les paramètres du serveur |
| `/item-create <nom> <prix> [description] [role]` | Crée un item |
| `/item-delete <nom>` | Supprime un item |

### Commandes préfixées — joueurs

| Commande | Description |
|---|---|
| `*ping` | Ping |
| `*regles [jeu]` | Règles des jeux |
| `*bal [membre]` | Solde |
| `*leaderboard` | Classement |
| `*free` | Récompense gratuite |
| `*give <membre> <somme>` | Donne de l'argent |
| `*roulette`, `*blackjack`, `*slotmachine`, `*coinflip`, `*demineur`, `*4align`, `*poker` | Jeux |
| `*shop`, `*buy <item>`, `*inventory` | Boutique |

### Commandes préfixées — admin serveur (`ManageGuild`)

| Commande | Description |
|---|---|
| `*prefix <nouveau>` | Change le préfixe (`reset` pour défaut) |
| `*set money symbol <emoji>` | Symbole monétaire |
| `*set first balance <montant>` | Mise de départ |
| `*set free <montant>` | Récompense free (min, max = x4) |
| `*set free cooldown <sec>` | Cooldown free |
| `*set msg money <montant>` | Argent par message |
| `*set msg cooldown <sec>` | Cooldown message |
| `*set game <jeu> <champ> <valeur>` | Paramètres d'un jeu |
| `*add money <membre> <montant>` | Ajoute de l'argent |
| `*remove money <membre> <montant>` | Retire de l'argent |
| `*settings` | Paramètres du serveur |

### Commandes préfixées — espace admin privé (owner du bot, **fonctionne en MP**)

| Commande | Description |
|---|---|
| `*owner <@membre>` | Ajoute un owner du bot |
| `*unowner <@membre>` | Retire un owner |
| `*owners` | Liste les owners |
| `*server list` | Liste les serveurs du bot |
| `*leave <id>` | Fait quitter un serveur |
| `*inviteto <id>` | Génère une invitation pour un serveur |
| `*set name <nom>` | Change le nom du bot |
| `*set pic <url>` | Change l'avatar |
| `*set banner <url>` | Change la bannière |
| `*playto <texte>` | Activité « Joue à » |
| `*watch <texte>` | Activité « Regarde » |
| `*listen <texte>` | Activité « Écoute » |
| `*stream <texte>` | Activité « Stream » |
| `*compet <texte>` | Activité « Participe à » |
| `*remove activity` | Retire l'activité |
| `*invisible` | Passe le bot en invisible |
| `*mainprefix <prefix>` | Change le préfixe par défaut global |

---

## 📖 Règles des jeux

Consultables en jeu via `/regles` ou `*regles` (liste), et `/regles jeu:<nom>` (détail).

### 🎡 Roulette

37 cases : numéros **1 à 36** (rouge ou noir) et le **0** (vert).

- `rouge` / `noir` → **x2**
- `pair` / `impair` → **x2**
- `1st` (1-12), `2nd` (13-24), `3rd` (25-36) → **x3**
- Numéro exact (1-36) → **x36**

### 🃏 Blackjack

Le croupier joue jusqu'à 17. Tu gagnes si tu t'approches de 21 sans dépasser et que tu bats le croupier. Égalité → mise remboursée.

### 🎰 Machine à sous

3 émojis identiques → **x3**. Sinon → perdu.

### 🪙 Pile ou Face

50 % de chances de gagner → **x2**.

### 💣 Démineur

Grille 5×5 avec 5 bombes. 60 secondes pour cliquer sur des cases sûres. Bombe → perdu. Survie → **x2**.

### 🔴 4align

Grille 6×7. Tu joues 🔴, le bot joue 🟡. Aligne 4 jetons en premier. Victoire → **x2**, match nul → remboursé.

### 🃏 Poker

Une main de Texas Hold'em contre le bot. Meilleure combinaison de 5 cartes gagne. Victoire → **x2**, égalité → remboursé.

---

## 🗂️ Structure du projet

```
zebry-game/
├── .env
├── .env.example
├── .gitignore
├── package.json
├── ecosystem.config.js
├── README.md
├── src/
│   ├── index.js
│   ├── deploy-commands.js
│   ├── database/
│   │   ├── pool.js
│   │   └── schema.sql
│   ├── core/
│   │   ├── settings.js
│   │   ├── wallet.js
│   │   ├── permissions.js
│   │   └── embeds.js
│   ├── handlers/
│   │   ├── slashHandler.js
│   │   ├── prefixHandler.js
│   │   └── passiveHandler.js
│   ├── commands/
│   │   ├── owner/
│   │   ├── admin/
│   │   ├── economy/
│   │   ├── games/
│   │   ├── shop/
│   │   └── slash/
│   └── games/
│       ├── rules.js
│       ├── roulette.js
│       ├── blackjack.js
│       ├── slotmachine.js
│       ├── demineur.js
│       ├── coinflip.js
│       ├── fourAlign.js
│       └── poker.js
└── tests/
    ├── games.test.js
    ├── fourAlign.test.js
    └── poker.test.js
```

---

## 🧪 Tests

```bash
npm test
```

Vérifie : roulette, blackjack, coinflip, 4align, poker. Tous doivent passer avant déploiement.

---

## 🚢 Déploiement en production

### Avec PM2

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
pm2 status
pm2 logs zebry-game
```

### Mise à jour

```bash
cd /opt/zebry-game
git pull
npm install
npm run migrate
npm run deploy
pm2 restart zebry-game
```

---

## 💾 Backup et restauration

Script `/usr/local/bin/zebry-backup.sh` :

```bash
#!/usr/bin/env bash
set -euo pipefail
BACKUP_DIR=/var/backups/zebry
DB_NAME=zebry
KEEP_DAYS=14
STAMP=$(date +%Y%m%d_%H%M%S)
mkdir -p "$BACKUP_DIR"
sudo -u postgres pg_dump -Fc "$DB_NAME" > "$BACKUP_DIR/${DB_NAME}_${STAMP}.dump"
find "$BACKUP_DIR" -name "${DB_NAME}_*.dump" -mtime +"$KEEP_DAYS" -delete
echo "✅ Backup $DB_NAME → $BACKUP_DIR/${DB_NAME}_${STAMP}.dump"
```

Cron quotidien :

```cron
0 4 * * * /usr/local/bin/zebry-backup.sh >> /var/log/zebry/backup.log 2>&1
```

Restauration :

```bash
sudo -u postgres pg_restore -d zebry --clean --if-exists \
  /var/backups/zebry/zebry_20241209_040000.dump
```

---

## 🔒 Sécurité

- ✅ `.env` dans `.gitignore`
- ✅ Token Discord jamais partagé
- ✅ PostgreSQL avec utilisateur dédié
- ✅ `OWNER_IDS` contient uniquement ton ID
- ✅ Commandes `*owner`, `*unowner` inaccessibles aux non-owners
- ✅ Transactions SQL atomiques
- ✅ Anti-spam sur les gains par message
- ✅ Cooldowns configurables
- ✅ Backups quotidiens avec rotation 14 jours

### En cas de compromission du token

1. Discord Developer Portal → Bot → **Reset Token**
2. Mettre à jour le `.env` sur le serveur
3. `pm2 restart zebry-game`
4. Vérifier les logs d'argent (`money_logs`)

---

## 🔧 Dépannage

### Le bot ne répond pas aux commandes préfixées

- Vérifie que **MESSAGE CONTENT INTENT** est activé
- Vérifie que le bot a les permissions « Envoyer des messages » et « Lire l'historique »
- Vérifie le préfixe : `*settings` ou `/settings` l'affiche

### Les slash commands n'apparaissent pas

- Les commandes globales peuvent mettre jusqu'à **1 heure** à apparaître
- Pour tester instantanément, remplis `GUILD_ID` dans `.env` puis relance `npm run deploy`

### Le bot ne démarre pas (erreur d'import)

- Vérifie que `_slashRegistry.js` n'existe plus dans `src/handlers/` (bug corrigé)
- Vérifie que `src/games/rules.js` existe (nécessaire pour `/regles`)
- Vérifie que tous les fichiers de `src/commands/slash/` ont bien été sauvegardés

### `relation "wallets" does not exist`

- Lance `npm run migrate`

### Le statut Streaming ne s'affiche pas

- Le type Streaming **exige une URL Twitch ou YouTube valide** dans `setPresence`. Vérifie que l'URL `https://twitch.tv/zebry` est correcte (sinon Discord ignore silencieusement le statut).

### Les commandes owner ne répondent pas en MP

- Vérifie que ton ID est bien dans `OWNER_IDS` du `.env`
- Teste `*owners` pour vérifier qui est owner
- **Redémarre le bot** après modification du `.env` (`pm2 restart zebry-game`)

---

## 📝 Licence

MIT — Utilisation libre, modification libre, redistribution libre.

---

## 🙏 Crédits

Inspiré de [Crow Games](https://crowbots.xyz/) et [White Crow](https://crowbots.xyz/).
Développé avec [discord.js](https://discord.js.org/) et [PostgreSQL](https://www.postgresql.org/).

---

**🦓 Zebry Game — Le bot qui rend ton serveur riche.**
