# 🦓 Zebry Game

Bot Discord d'économie et de mini-jeux, invitable sur n'importe quel serveur.
Chaque serveur possède sa propre économie, sa propre boutique, et ses propres réglages.
7 jeux fonctionnels, un espace admin privé pour le propriétaire du bot, et un espace admin par serveur.

---

## 📋 Sommaire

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
- **Récompense `/free`** toutes les heures (configurable)
- **Gain passif par message** (anti-spam intégré)
- **Classement** des fortunes par serveur
- **Transferts** entre joueurs (`*give`)
- **Symboles monétaires** personnalisables par serveur

### 🛒 Boutique et inventaire

- Chaque serveur crée **ses propres items** (`/item-create`)
- Les items peuvent donner des **rôles Discord** à l'achat
- Les membres ont un **inventaire personnel** par serveur
- Les admins peuvent **modifier, supprimer** les items

### 👑 Deux espaces admin

**Espace admin serveur** (`ManageGuild`) — slash commands visibles :
- `/set-money-symbol`, `/set-first-balance`, `/set-free`, `/set-msg`, `/set-game`
- `/add-money`, `/remove-money`, `/settings`
- `/item-create`, `/item-delete`

**Espace admin privé** (toi, propriétaire du bot) — commandes préfixées invisibles :
- `*owners`, `*owner`, `*unowner` — gestion des owners du bot
- `*server list`, `*leave`, `*inviteto` — gestion des serveurs
- `*set name`, `*set pic`, `*set banner` — identité du bot
- `*playto`, `*watch`, `*listen`, `*stream`, `*compet` — activité
- `*mainprefix`, `*invisible`, `*remove activity`

### 🏗️ Architecture robuste

- **Transactions atomiques** (pas de double-dépense possible)
- **Anti-spam** sur les gains par message
- **Anti-rejeu** sur les parties interactives (démineur, 4align)
- **Cooldowns** configurables par serveur
- **Logs d'argent** pour tracer tous les mouvements
- **Tests unitaires** sur les maths des jeux

---

## 📦 Prérequis

- **Node.js** 20 ou supérieur
- **PostgreSQL** 14 ou supérieur
- Un **token Discord** ([Discord Developer Portal](https://discord.com/developers/applications))
- (Optionnel) Un VPS pour héberger le bot 24h/24

---

## 🚀 Installation

### 1. Cloner le projet

```bash
git clone <ton-repo> zebry-game
cd zebry-game
