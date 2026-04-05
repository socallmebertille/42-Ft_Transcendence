# 🏓 Frontend Transcendence - Pong

## 📋 Vue d'ensemble

Ce frontend implémente une Single Page Application (SPA) pour le jeu Pong multijoueur, construite **sans framework** avec une architecture modulaire par features :

- **SPA vanilla** TypeScript avec routeur custom
- **Rendu 3D** avec Babylon.js (scènes de jeu et home)
- **WebSocket** pour la communication temps réel avec le backend
- **Tailwind CSS** pour le styling
- **Vite** comme build tool (HMR, build optimisé)
- **Internationalisation** (i18n) multi-langues

## 🏗️ Architecture

### Structure des dossiers

```
src/
├── features/                       # Fonctionnalités métier
│   ├── auth/                       # Authentification
│   │   ├── utils/
│   │   │   └── auth.ts             # Logique d'auth (JWT, 2FA)
│   │   └── views/
│   │       ├── LoginView.ts        # Vue de connexion
│   │       └── RegisterView.ts     # Vue d'inscription
│   ├── game/                       # Jeu Pong
│   │   ├── canvas/                 # Rendu 3D Babylon.js
│   │   │   ├── setupScene.ts       # Initialisation de la scène
│   │   │   ├── camera.ts           # Gestion du cadrage
│   │   │   └── controls.ts         # Gestion des touches clavier
│   │   ├── components/             # Composants UI du jeu
│   │   │   ├── ArcadeController.ts # Contrôleur arcade
│   │   │   ├── Countdown.ts        # Compte à rebours
│   │   │   ├── LoadingScreen.ts    # Écran de chargement
│   │   │   ├── PauseMenu.ts        # Menu pause
│   │   │   └── StartRules.ts       # Écran de départ / règles
│   │   ├── net/                    # Communication réseau
│   │   │   ├── socket.ts           # Client WebSocket
│   │   │   └── handleGameMessage.ts# Traitement des messages serveur
│   │   ├── state/
│   │   │   └── gameState.ts        # État global du jeu
│   │   ├── setupGame.ts            # Assemblage (canvas, controls, socket)
│   │   └── views/
│   │       └── GameView.ts         # Vue principale du jeu
│   ├── home/                       # Page d'accueil
│   │   ├── canvas/                 # Scène 3D de la home
│   │   │   ├── room/               # Éléments de la room (floor, walls, ceiling, ring)
│   │   │   ├── setupCamera.ts
│   │   │   ├── Menu.ts
│   │   │   └── Names.ts
│   │   ├── setup/
│   │   │   └── setupHome.ts
│   │   └── views/
│   │       ├── HomeView.ts         # Vue d'accueil
│   │       ├── WelcomeView.ts      # Vue de bienvenue
│   │       └── WelcomeAnimation.ts # Animation d'entrée
│   ├── layout/
│   │   └── Header.ts              # Header commun
│   ├── tournament/                 # Mode tournoi
│   │   ├── state/
│   │   │   └── tournamentState.ts  # État du tournoi
│   │   ├── components/
│   │   │   ├── StartTournament.ts
│   │   │   └── TournamentTransition.ts
│   │   └── index.ts
│   ├── user/                       # Profil et contacts
│   │   ├── contactServices.ts
│   │   └── views/
│   │       ├── UserView.ts         # Profil utilisateur
│   │       └── ContactView.ts      # Liste de contacts
│   ├── errors/
│   │   └── views/
│   │       └── 404View.ts          # Page 404
│   └── translations/
│       └── translations.ts         # Traductions i18n
│
├── services/                       # Services partagés
│   ├── api.ts                      # Client HTTP (Axios)
│   ├── authService.ts              # Service d'authentification
│   ├── chatService.ts              # Service de chat
│   ├── contactService.ts           # Service de contacts
│   ├── gameService.ts              # Service de jeu
│   └── i18nService.ts              # Service d'internationalisation
│
├── shared/
│   └── gameConstants.ts            # Constantes partagées du jeu
│
├── types/                          # Interfaces TypeScript
│   ├── Auth.ts
│   ├── user.ts
│   ├── game.ts
│   ├── chat.ts
│   ├── contact.ts
│   ├── Home.ts
│   └── global.d.ts
│
├── styles/                         # Styles CSS
│   ├── main.css                    # Styles globaux
│   ├── variables.css               # Variables CSS
│   ├── components/
│   │   └── Header.css
│   └── views/
│       ├── Home.css
│       ├── Game.css
│       ├── PauseMenu.css
│       ├── StartRules.css
│       ├── contact.css
│       └── 404.css
│
└── router/
    └── index.ts                    # Routeur SPA custom
```

## 🎮 Fonctionnalités Implémentées

### 1. **Jeu Pong 3D** (`features/game/`)

- **Rendu 3D** avec Babylon.js (scène, caméra, lumières)
- **Contrôles clavier** fluides pour les paddles
- **Communication WebSocket** temps réel avec le serveur
- **Composants UI** : countdown, loading, pause, règles
- **État centralisé** du jeu

### 2. **Authentification** (`features/auth/`)

- **Connexion / Inscription** avec formulaires
- **Gestion JWT** côté client
- **Support 2FA** (Two-Factor Authentication)

### 3. **Home 3D** (`features/home/`)

- **Scène 3D immersive** avec Babylon.js (room, ring, éclairage)
- **Animation de bienvenue**
- **Menu interactif** dans la scène

### 4. **Tournoi** (`features/tournament/`)

- **Gestion de l'état** du tournoi
- **Transitions** entre les matchs
- **Lancement de tournois**

### 5. **Profil & Contacts** (`features/user/`)

- **Profil utilisateur** avec édition
- **Liste de contacts** avec statut en ligne
- **Gestion des relations** (ajout, suppression)

### 6. **Internationalisation** (`features/translations/`)

- **Support multi-langues** via service i18n
- **Traductions dynamiques**

## 🚀 Utilisation

### Installation

```bash
npm install
```

### Développement

```bash
npm run dev
```

### Build de production

```bash
npm run build
npm run preview
```

## 🔧 Stack Technique

| Technologie | Rôle |
|-------------|------|
| **TypeScript** | Langage principal |
| **Vite** | Build tool & serveur de dev |
| **Babylon.js** | Rendu 3D (jeu + home) |
| **Tailwind CSS** | Framework CSS utilitaire |
| **Axios** | Client HTTP |
| **WebSocket** | Communication temps réel |

## 📝 Notes Techniques

- **SPA sans framework** : routeur custom, pas de React/Vue/Angular
- **Architecture par features** : chaque fonctionnalité est isolée dans son dossier
- **Babylon.js** pour le rendu 3D du jeu et de la page d'accueil
- **Communication WebSocket** native avec le backend (pas de Socket.io)
- **ES Modules** avec TypeScript strict

---

**Développé pour le projet ft_transcendence - École 42 Paris** 🎓
