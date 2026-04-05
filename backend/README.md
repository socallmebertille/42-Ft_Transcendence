# 🏓 Backend Transcendence - Pong

## 📋 Vue d'ensemble

Ce backend implémente un serveur de jeu Pong multijoueur en temps réel avec les fonctionnalités suivantes :

- **Jeu Pong serveur-side** avec physique complète
- **IA Opposant** avec 3 niveaux de difficulté
<!-- - **Joueurs distants** avec matchmaking -->
<!-- - **Chat en temps réel** avec rooms et messages privés -->
- **WebSocket** pour la communication temps réel
- **Système de forfeit** et gestion des déconnexions
- **Timeouts automatiques** pour les joueurs inactifs
<!-- - **Notifications optimisées** sans spam -->

## 🏗️ Architecture

### Structure des dossiers

```
src/
├── app/                            # Point d'entrée de l'application
│   └── app.ts                      # Init Fastify, plugins, config globale
│
├── domain/                         # Entités métier (sans dépendance)
│   └── game/
│       └── game.ts                 # Entités du jeu (Ball, Paddle, Player, Game)
│
├── features/                       # Fonctionnalités métier
│   ├── auth/                       # Two-Factor Authentication (2FA) and JWT
│   │   ├── models/
│   │   │   └── user.ts
│   │   ├── routes/
│   │   │   └── auth.ts
│   │   └── schemas/
│   │       └── userSchema.ts
│   ├── contacts/                   # Contacts user
│   │   ├── handlers/
│   │   │   └── contactHandlers.ts
│   │   ├── routes/
│   │   │   └── contacts.ts
│   │   └── ws.ts                   # Websocket online/offline
│   └── game/
│       ├── api/                    # Interface REST spécifique à cette feature
│       │   ├── handlers.ts
│       │   ├── routes.ts
│       │   └── schemas.ts
│       ├── core/
│       │   ├── game-manager.ts     # Gestionnaire principal du jeu
│       │   └── room-manager.ts     # Gestionnaire principal des parties
│       └── modes/
│           ├── ai-pong.ts          # AI Opponent Pong
│           ├── local-pong.ts       # Local Pong Game on 1 computer
│           └── remote-pong.ts      # Remote Player Pong
│
├── infrastructure/
│   ├── db.ts                       # Base de données
│   ├── monitoring/                 # Monitoring
│   └── ws-server.ts                # Serveur WebSocket
│
├── interfaces/                     # Contrats et interfaces
│   ├── http/                       # API REST
│   │   └── api/
│   │       └── index.ts            # Point d’entrée pour enregistrer les routes Fastify
│   └── cli/                        # Interface CLI
│       └── pong-cli.ts
│
├── shared/                         # Helpers, types partagés, middlewares globaux
│   └── types.ts                    # 
└── tsconfig.json

```

## 🎮 Fonctionnalités Implémentées

### 1. **Logique de Jeu** (`domain/game/game.ts`)

- **Physique de balle** avec rebonds et collisions
- **Gestion des paddles** avec mouvement fluide
- **Système de score** avec fin de partie (10 points)
- **État du jeu** bien encapsulé
- **Callbacks** pour les mises à jour
- **Système de forfeit** avec raisons multiples
- **Gestion des timeouts** automatique (30s d'inactivité)
- **Suivi d'activité** des joueurs

### 2. **IA Opposant** (`features/game/ai/opponent.ts`)

- **3 niveaux de difficulté** : Easy, Medium, Hard
- **Prédiction de trajectoire** de la balle
- **Réactivité variable** selon la difficulté
- **Erreur simulée** pour plus de réalisme
- **Mise à jour automatique** pendant le jeu

### 3. **Joueurs Distants** (`features/game/remote/remote-players.ts`)

- **Gestion des rooms** de jeu
- **Matchmaking** automatique
- **Spectateurs** supportés
- **Système de rating** (base)
- **Mode AI** intégré
- **Gestion des déconnexions** propre

### 4. **Chat en Temps Réel** (`features/chat/chat-manager.ts`)

- **Rooms de chat** (global, jeu, privé)
- **Messages privés** entre utilisateurs
- **Messages système** automatiques
- **Recherche de messages**
- **Anti-XSS** basique
- **Anti-spam** (1 message/seconde)

### 5. **Communication WebSocket** (`infrastructure/ws/ws-server.ts`)

- **Rooms de jeu** par `gameId`
- **Gestion des connexions** multiples
- **Synchronisation d'état** automatique (10 FPS)
- **Cleanup** des ressources
- **Notifications optimisées** (pas de spam)
- **Système de ping/pong** anti-timeout
- **Messages ciblés** (un seul par événement)

## 🚀 Utilisation

### Installation

```bash
npm install
npm run build
npm start
```

### Connexion WebSocket

```javascript
// Connexion à une partie
const ws = new WebSocket('ws://localhost:4000/game/ABC123');

// Messages supportés
ws.send(JSON.stringify({
    type: 'start_game'
}));

ws.send(JSON.stringify({
    type: 'move_paddle',
    direction: 'up' // ou 'down'
}));

// Anti-timeout (ping automatique)
ws.send(JSON.stringify({
    type: 'ping'
}));
```

## 📊 Sever side pong - API EEST

### Messages Client → Serveur

| Type | Description | Payload | Exemple |
|------|-------------|---------|---------|
| `start_game` | Démarrer une partie | `{ mode: 'local'\|'ai'\|'remote', settings?: GameSettings }` | `{ type: 'start_game', mode: 'ai', settings: { maxScore: 5, ballSpeed: 3, paddleSpeed: 5, difficulty: 'medium' } }` |
| `move_paddle` | Déplacer le paddle | `{ paddle: 'left'\|'right', direction: 'up'\|'down' }` | `{ type: 'move_paddle', paddle: 'right', direction: 'up' }` |
| `join_game` | Rejoindre une partie | - | `{ type: 'join_game' }` |
| `ping` | Maintenir l'activité | - | `{ type: 'ping' }` |

### Messages Serveur → Client

| Type | Description | Payload | Fréquence |
|------|-------------|---------|-----------|
| `state_update` | Mise à jour de l'état du jeu | `GameState` | 60 FPS |
| `game_started` | Partie démarrée | `{ gameId: string, mode: string, timestamp: number }` | Événement |
| `game_over` | Fin de partie | `{ winner: string, finalScore: PlayerScore[], forfeitReason?: string }` | Événement |
| `room_joined` | Confirmation de rejoindre la room | `{ gameId: string, mode: string, playerId: string, timestamp: number }` | Connexion |
| `forfeit_confirmed` | Abandon confirmé | `{ reason: string, timestamp: number }` | Événement |
| `pong` | Réponse au ping | `{ timestamp: number }` | Événement |
| `system_message` | Message système | `{ type: 'info'\|'warning'\|'error'\|'success', message: string, timestamp: number }` | Événement |

### Types de données spécifiques

#### GameSettings
```typescript
{
  maxScore?: number,        // Score max pour gagner (défaut: 5)
  ballSpeed?: number,       // Vitesse de la balle (défaut: 3)
  paddleSpeed?: number,     // Vitesse des paddles (défaut: 5)
  difficulty?: 'easy'|'medium'|'hard'  // Difficulté IA (mode AI uniquement)
}
```

#### Modes de jeu supportés
- **`local`** : Deux joueurs sur le même clavier (W/S + ↑/↓)
- **`ai`** : Joueur humain (droite, ↑/↓) vs IA (gauche, auto)
- **`remote`** : Deux joueurs distants via WebSocket

#### Contrôles par mode
- **Mode Local** : `paddle: 'left'|'right'` - Un client contrôle les deux paddles
- **Mode AI** : `paddle: 'right'` uniquement - L'humain contrôle le paddle droit
- **Mode Remote** : `paddle: 'left'|'right'` selon le côté assigné au joueur

### Structures de données

#### GameState
```javascript
{
  type: 'state_update',
  payload: {
    ball: { x: number, y: number, vx?: number, vy?: number },
    paddles: [
      { id: string, x: number, y: number, height: number, side: 'left'|'right' },
      { id: string, x: number, y: number, height: number, side: 'left'|'right' }
    ],
    players: [
      { id: string, score: number, side: 'left'|'right' },
      { id: string, score: number, side: 'left'|'right' }
    ],
    status: 'playing' | 'pause' | 'game_over',
    winner: string | null,
    forfeitReason?: string
  }
}
```

## 🔧 Configuration

### Configuration du Jeu

```typescript
const gameConfig = {
    width: 800,           // Largeur du terrain
    height: 400,          // Hauteur du terrain
    paddleWidth: 10,      // Largeur des paddles
    paddleHeight: 80,     // Hauteur des paddles
    paddleSpeed: 5,       // Vitesse des paddles
    ballSize: 10,         // Taille de la balle
    ballSpeed: 3,         // Vitesse initiale de la balle
    maxScore: 10,         // Score maximum pour gagner
    tickRate: 60          // FPS du jeu
};
```

### Configuration des Timeouts

```typescript
// Timeout automatique après 30 secondes d'inactivité
const timeoutDuration = 30000; // 30 secondes

// Ping toutes les 25 secondes pour maintenir l'activité
const pingInterval = 25000; // 25 secondes
```

### Niveaux de Difficulté IA

- **Easy** : 200ms de délai, 70% de précision
- **Medium** : 100ms de délai, 85% de précision  
- **Hard** : 50ms de délai, 95% de précision

## 📝 Notes Techniques

- **TypeScript** avec ES modules
- **WebSocket** natif (pas de Socket.io)
- **Architecture hexagonale** (Clean Architecture par features)
- **Gestion robuste** des déconnexions et timeouts

## 🏆 Fonctionnalités Avancées

### Système de Forfeit
- **Abandon volontaire** : `{ type: 'forfeit', forfeitReason: 'voluntary_quit' }`
- **Déconnexion** : Forfeit automatique si en jeu
- **Timeout** : Forfeit automatique après 30s d'inactivité
- **Raisons multiples** : `voluntary_quit`, `rage_quit`, `technical_issue`, `disconnect`, `timeout`

### Gestion des Timeouts
- **Détection automatique** d'inactivité
- **Ping/pong** pour maintenir l'activité
- **Timeout configurable** (30s par défaut)
- **Nettoyage automatique** des ressources

---

**Développé pour le projet ft_transcendence - École 42 Paris** 🎓