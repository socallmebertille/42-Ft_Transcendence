<div align="center" class="text-center">
  <h1>🏓 42-Ft_Transcendence</h1>
  <p><strong>Jeu Pong multijoueur temps réel — Full-stack TypeScript</strong></p>

  <img alt="last-commit" src="https://img.shields.io/github/last-commit/socallmebertille/42-Ft_Transcendence?style=flat&amp;logo=git&amp;logoColor=white&amp;color=0080ff" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="repo-top-language" src="https://img.shields.io/github/languages/top/socallmebertille/42-Ft_Transcendence?style=flat&amp;color=0080ff" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="repo-language-count" src="https://img.shields.io/github/languages/count/socallmebertille/42-Ft_Transcendence?style=flat&amp;color=0080ff" class="inline-block mx-1" style="margin: 0px 2px;">

  <p><em>Built with the tools and technologies:</em></p>

  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6.svg?style=flat&amp;logo=TypeScript&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF.svg?style=flat&amp;logo=Vite&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="Babylon.js" src="https://img.shields.io/badge/Babylon.js-BB464B.svg?style=flat&amp;logo=WebGL&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-06B6D4.svg?style=flat&amp;logo=Tailwind-CSS&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="Fastify" src="https://img.shields.io/badge/Fastify-000000.svg?style=flat&amp;logo=Fastify&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED.svg?style=flat&amp;logo=Docker&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="Nginx" src="https://img.shields.io/badge/Nginx-009639.svg?style=flat&amp;logo=Nginx&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="Prometheus" src="https://img.shields.io/badge/Prometheus-E6522C.svg?style=flat&amp;logo=Prometheus&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
  <img alt="Grafana" src="https://img.shields.io/badge/Grafana-F46800.svg?style=flat&amp;logo=Grafana&amp;logoColor=white" class="inline-block mx-1" style="margin: 0px 2px;">
</div>

---

## 📋 Table des matières

- [Vue d'ensemble](#-vue-densemble)
- [Architecture](#-architecture)
- [Prérequis](#-prérequis)
- [Installation & Lancement](#-installation--lancement)
- [Variables d'environnement](#-variables-denvironnement)
- [Guide Git & Submodules](#-guide-git--submodules)

## 📖 Vue d'ensemble

ft_transcendence est le projet final du tronc commun de l'École 42. Il consiste à développer un site web permettant de jouer au jeu Pong en temps réel, avec authentification, chat, matchmaking et bien plus.

| Module | Description |
|--------|-------------|
| **[frontend/](frontend/)** | SPA vanilla TypeScript, rendu 3D Babylon.js, Tailwind CSS |
| **[backend/](backend/)** | Serveur Fastify, logique de jeu server-side, WebSocket, IA |
| **[infra/](infra/)** | Docker Compose, Nginx (reverse proxy + TLS), Prometheus, Grafana |

## 🏗️ Architecture

```
ft_transcendence/
├── frontend/          # Client SPA (Vite + TypeScript + Babylon.js)
├── backend/           # Serveur API & WebSocket (Fastify + TypeScript)
└── infra/             # Infrastructure
    ├── docker-compose.yml
    ├── nginx/         # Reverse proxy HTTPS
    └── monitoring/    # Prometheus + Grafana
```

### Schéma réseau

```
Client (navigateur)
    │
    ▼  :8443 HTTPS
┌───────────┐
│   Nginx   │  ← reverse proxy + TLS
└─────┬─────┘
      ├──── /api, /ws  ──▶  Backend (Fastify)
      ├──── /           ──▶  Frontend (Vite)
      ├──── /grafana    ──▶  Grafana
      └──── /prometheus ──▶  Prometheus
```

## ⚙️ Prérequis

- **Docker** et **Docker Compose**
- **Make** (optionnel, si un Makefile est fourni)

## 🚀 Installation & Lancement

### 1. Cloner le projet

```bash
git clone git@github.com:socallmebertille/42-Ft_Transcendence.git
cd 42-Ft_Transcendence
```

### 2. Configurer les variables d'environnement

Copier les fichiers `.env_example` et les remplir :

```bash
cp infra/.env_example infra/.env
cp backend/.env_example backend/.env
cp frontend/.env_example frontend/.env
```

Voir la section [Variables d'environnement](#-variables-denvironnement) pour le détail.

### 3. Lancer avec Docker Compose

```bash
cd infra
docker compose up --build
```

L'application est ensuite accessible sur `https://localhost:8443`.

### 4. Arrêter le projet

```bash
docker compose down
```

## 🔐 Variables d'environnement

### `infra/.env`

| Variable | Description |
|----------|-------------|
| `BACKEND_PORT` | Port du serveur backend |
| `FRONTEND_PORT` | Port du serveur frontend |
| `PROMETHEUS_PORT` | Port de Prometheus |
| `GRAFANA_PORT` | Port de Grafana |
| `GRAFANA_ADMIN_USER` | Utilisateur admin Grafana |
| `GRAFANA_ADMIN_PASSWORD` | Mot de passe admin Grafana |

### `backend/.env`

| Variable | Description |
|----------|-------------|
| `PORT` | Port d'écoute HTTP |
| `WS_PORT` | Port d'écoute WebSocket |
| `JWT_SECRET` | Clé secrète pour les tokens JWT |
| `HOST` | Hostname du serveur |

### `frontend/.env`

| Variable | Description |
|----------|-------------|
| `VITE_PORT` | Port du serveur de dev Vite |
| `VITE_WS_URL` | URL du serveur WebSocket |
| `VITE_API_URL` | URL de l'API backend |

## 📦 Guide Git & Submodules

> **Note :** Ce dépôt n'utilise plus de submodules actuellement, mais cette section sert de référence si le projet est organisé avec des sous-repos Git (par ex. un repo séparé pour `frontend/` et `backend/`).

### Qu'est-ce qu'un submodule ?

Un **submodule Git** permet d'inclure un dépôt Git à l'intérieur d'un autre. Le repo parent référence un **commit précis** de chaque submodule — pas une branche.

### Cloner un projet avec submodules

```bash
# Clone le repo + tous les submodules d'un coup
git clone --recurse-submodules git@github.com:user/repo.git
```

Si le clone a déjà été fait sans `--recurse-submodules` :

```bash
git submodule update --init --recursive
```

### Mettre à jour les submodules

Quand quelqu'un a push dans un submodule et qu'on veut synchroniser :

```bash
# Depuis la racine du dépôt principal
git submodule update --remote
```

Ou manuellement dans un submodule :

```bash
cd frontend
git pull origin main
cd ..
git add frontend
git commit -m "Update frontend submodule"
git push
```

### Travailler sur une branche dans un submodule

```bash
cd backend
git checkout -b feature/ma-feature

# ... travailler, committer ...
git add .
git commit -m "Ma nouvelle feature"
git push origin feature/ma-feature
```

Puis mettre à jour la référence dans le repo parent :

```bash
cd ..
git add backend
git commit -m "Update backend submodule ref"
git push
```

### Bonnes pratiques submodules

| Règle | Détail |
|-------|--------|
| Toujours `--recurse-submodules` | Sinon les dossiers des submodules seront vides |
| `git pull` ne suffit pas | Il faut aussi `git submodule update --remote` |
| Historique indépendant | Chaque submodule a son propre historique, ses branches, ses tags |
| Référence par commit | Le parent pointe vers un commit, pas une branche |

---

**Développé pour le projet ft_transcendence — École 42 Paris** 🎓
