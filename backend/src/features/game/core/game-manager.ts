// core/game-manager.ts - Manager central pour tous les modes de jeu
import { WSWithMeta } from '../../../infrastructure/ws-server.js';
import { Game } from '../../../domain/game/game.js';
import { RoomManager, GameSettings } from './room-manager.js';
import { LocalPongManager } from '../modes/local-pong.js';
import { AIPongManager } from '../modes/ai-pong.js';
import { RemotePongManager } from '../modes/remote-pong.js';
import { triggerGameLoop } from '../../../infrastructure/ws-server.js';
import { MAX_SCORE } from '../../../shared/gameConstants.js';

export type GameMode = 'local' | 'ai' | 'remote' | 'tournament';

export interface GameOptions {
    mode: GameMode;
    gameId?: string;
    playerId?: string;
    aiDifficulty?: 'easy' | 'medium' | 'hard';
    isPrivate?: boolean;
    maxScore?: number;
    playerAliases?: {
        player1?: string;
        player2?: string;
    };
}

export interface GameInfo {
    id: string;
    mode: GameMode;
    status: 'waiting' | 'playing' | 'paused' | 'finished';
    players: Array<{
        id: string;
        username: string;
        type: 'human' | 'ai';
    }>;
    spectators?: Array<{ id: string; username: string }>;
}

// const gameSockets = new Map<string, WSWithMeta[]>();

export class GameManager {
    private roomManager: RoomManager;
    private localManager: LocalPongManager;
    private aiManager: AIPongManager;
    private remoteManager: RemotePongManager;
    private gameSockets = new Map<string, WSWithMeta[]>();

    constructor() {
        this.roomManager = new RoomManager();
        this.localManager = new LocalPongManager();
        this.aiManager = new AIPongManager();
        this.remoteManager = new RemotePongManager(this.roomManager);
    }

    registerSocket(gameId: string, socket: WSWithMeta) {
        if (!this.gameSockets.has(gameId)) this.gameSockets.set(gameId, []);
        this.gameSockets.get(gameId)!.push(socket);

        // Sauvegarder le pseudo dans la room pour le préserver même après déconnexion
        if (socket.userId && socket.pseudo) {
            const room = this.roomManager.getRoom(gameId);
            if (room) {
                if (!room.playerPseudos) {
                    room.playerPseudos = new Map<string, string>();
                }
                room.playerPseudos.set(socket.userId, socket.pseudo);
                console.log(`💾 Saved pseudo for ${socket.userId}: ${socket.pseudo}`);
            }
        }
    }

    unregisterSocket(gameId: string, socket: WSWithMeta) {
        const list = this.gameSockets.get(gameId);
        if (!list) return;
        this.gameSockets.set(gameId, list.filter(s => s !== socket));
    }

    broadcast(gameId: string, message: any) {
        const sockets = this.gameSockets.get(gameId) || [];
        for (const ws of sockets) {
            try {
                ws.send(JSON.stringify(message));
            } catch (err) {
                console.warn(`❌ Envoi échoué vers ${ws.userId}`, err);
            }
        }
    }

    // ========== CRÉATION DE PARTIES ==========

    createGame(mode: GameMode, playerId: string, settings: Partial<GameSettings> = {}): { id: string; mode: GameMode; } {
        try {
            const room = this.roomManager.createRoom(mode, playerId, settings);
            switch (mode) {
                case 'local':
                case 'ai':
                case 'remote':
                case 'tournament':  // Le mode tournament fonctionne comme le mode local
                    return { id: room.id, mode: mode };

                default:
                    throw new Error(`Unknown game mode: ${mode}`);
            }
        } catch (error) {
            console.error('❌ Failed to create game:', error);
            throw new Error('Internal server error');
        }
    }

    // ========== GESTION DES JOUEURS ==========

    joinGame(roomId: string, playerId: string): { success: boolean; error?: string } {
        try {
            const room = this.roomManager.getRoom(roomId);
            if (!room) {
                return { success: false, error: 'Room not found' };
            }

            if (room.players.length >= room.maxPlayers) {
                return { success: false, error: 'Room is full' };
            }

            // S'assurer que le joueur quitte sa room précédente avant de rejoindre la nouvelle
            const currentRoomId = this.roomManager.getPlayerRoomId(playerId);
            if (currentRoomId && currentRoomId !== roomId) {
                console.log(`👋 Player ${playerId} leaving previous room ${currentRoomId} to join ${roomId}`);
                this.roomManager.leaveRoom(playerId);
            }

            this.roomManager.addPlayerToRoom(roomId, playerId);

            // Pour le mode remote, démarrer automatiquement quand on a 2 joueurs
            if (room.mode === 'remote' && room.players.length === 2) {
                console.log(`🎮 Remote game ${roomId} has 2 players, starting countdown...`);

                // Envoyer le message game_started immédiatement pour déclencher les comptes à rebours
                this.broadcast(roomId, {
                    type: 'game_started',
                    gameId: roomId,
                    mode: room.mode,
                    players: room.players
                });

                // Retarder le démarrage réel du jeu de 5 secondes pour laisser les comptes à rebours se terminer
                setTimeout(() => {
                    const game = this.startGameInRoom(roomId, playerId, true); // skipBroadcast = true
                    if (game) {
                        console.log(`✅ Remote game ${roomId} started after countdown`);
                    } else {
                        console.error(`❌ Failed to start remote game ${roomId} after countdown`);
                    }
                }, 5000);
            }

            return { success: true };
        } catch (error) {
            console.error(`❌ Failed to join game ${roomId}:`, error);
            return { success: false, error: 'Internal server error' };
        }
    }

    startGameInRoom(roomId: string, playerId: string, skipBroadcast = false): Game | null {
        const room = this.roomManager.getRoom(roomId);
        if (!room) {
            console.error(`❌ Cannot start game: Room ${roomId} not found.`);
            return null;
        }

        if (room.game) {
            console.warn(`⚠️ Game already exists in room ${roomId}.`);
            return room.game;
        }

        switch (room.mode) {
            case 'local': {
                const game = this.localManager.createLocalGame({
                    roomId: room.id,
                    settings: room.settings
                });
                this.roomManager.startRoom(room.id, game);
                this.localManager.startLocalGame(roomId);
                this.broadcast(room.id, {
                    type: 'game_started',
                    gameId: room.id,
                    mode: room.mode,
                    players: room.players
                });
                return game;
            }
            case 'ai': {
                const game = this.aiManager.createAIGame({
                    roomId: room.id,
                    playerId: playerId,
                    settings: room.settings,
                    difficulty: room.settings.difficulty || 'medium'
                });
                this.roomManager.startRoom(room.id, game);
                this.aiManager.startAIGame(roomId);
                this.broadcast(room.id, {
                    type: 'game_started',
                    gameId: room.id,
                    mode: room.mode,
                    players: room.players
                });
                return game;
            }
            case 'remote': {
                // Vérifier qu'on a bien 2 joueurs pour remote
                if (room.players.length < 2) {
                    console.log(`Remote game ${roomId} needs 2 players. Currently: ${room.players.length}`);
                    return null;
                }

                // Créer le jeu remote avec les IDs des 2 joueurs
                const playerIds = room.players.slice(0, 2) as [string, string];
                playerIds.reverse();
                const game = this.remoteManager.createRemoteGame({
                    roomId: room.id,
                    playerIds: playerIds,
                    settings: room.settings
                });

                this.roomManager.startRoom(room.id, game);

                // Démarrer le jeu remote
                const success = this.remoteManager.startRemoteGame(roomId);
                if (success) {
                    // Déclencher la boucle de jeu WebSocket
                    triggerGameLoop(room.id);

                    if (!skipBroadcast) {
                        this.broadcast(room.id, {
                            type: 'game_started',
                            gameId: room.id,
                            mode: room.mode,
                            players: room.players
                        });
                    }
                    return game;
                } else {
                    console.error(`❌ Failed to start remote game ${roomId}`);
                    return null;
                }
            }
            default:
                return null;
        }
    }

    // ========== CONTRÔLE DE JEU ==========

    handlePlayerMove(gameId: string, playerId: string, direction: 'up' | 'down' | 'stop') {
        const game = this.getGame(gameId);
        if (game) {
            game.handlePlayerMove(playerId, direction);
        }
    }

    pauseGame(gameId: string) {
        const game = this.getGame(gameId);
        if (game) {
            game.pause();
            this.broadcast(gameId, { type: 'game_paused', gameId });
            return { success: true, message: `Game ${gameId} paused.` };
        }
        return { success: false, error: 'Game not found.' };
    }

    resumeGame(gameId: string) {
        const game = this.getGame(gameId);
        if (game) {
            game.resume();
            return { success: true, message: `Game ${gameId} resumed.` };
        }
        return { success: false, error: 'Game not found.' };
    }

    forfeitGame(gameId: string, playerId: string) {
        const game = this.getGame(gameId);
        if (game) {
            const result = game.forfeit(playerId, 'player_forfeit');
            if (result) {
                // Trouver le gagnant (l'autre joueur)
                const room = this.roomManager.getRoom(gameId);
                const winner = room?.players.find(p => p !== playerId);

                this.broadcast(gameId, {
                    type: 'game_over',
                    reason: 'forfeit',
                    winner: winner,
                    forfeiter: playerId,
                    finalScore: game.getScore(),
                    message: `Player ${playerId} forfeited the game`
                });

                // Nettoyer le jeu après un délai
                setTimeout(() => {
                    this.cleanupGame(gameId);
                }, 3000);

                return { success: true, message: `Player ${playerId} forfeited game ${gameId}.` };
            }
            return { success: false, error: 'Forfeit failed. Player may not be in the game.' };
        }
        return { success: false, error: 'Game not found.' };
    }

    movePaddle(gameId: string, playerId: string, direction: 'up' | 'down' | 'stop'): boolean {
        const game = this.getGame(gameId);
        if (game) {
            game.handlePlayerMove(playerId, direction);
            return true;
        }
        return false;
    }

    async leaveGame(playerId: string, gameId: string, userId?: string) {
        const room = this.roomManager.getRoom(gameId);
        if (!room) {
            return { success: false, error: 'Game not found.' };
        }

        // Pour les jeux locaux et AI, on fait un cleanup direct
        if (room.mode === 'local' || room.mode === 'ai' || room.mode === 'tournament') {
            console.log(`🧹 Cleaning up ${room.mode} game ${gameId}`);
            if (room.mode === 'ai') {
                this.cleanupGame(gameId, userId);
            } else {
                this.cleanupGame(gameId);
            }
            return { success: true, message: `${room.mode} game ${gameId} cleaned up.` };
        }

        console.log(`👋 Player ${playerId} is leaving remote game ${gameId}`);

        // Si la partie était en cours, sauvegarder les stats avant de nettoyer
        if (room.status === 'playing' && room.save == false) {
            console.log(`📊 Saving stats for remote game ${gameId} before cleanup`);

            // Récupérer TOUS les userIds des joueurs de la partie (sans doublons)
            const gameSockets = this.gameSockets.get(gameId) || [];
            const userIdSet = new Set<string>();

            // Ajouter tous les joueurs connectés
            for (const socket of gameSockets) {
                if (socket.accountId) {
                    userIdSet.add(socket.accountId);
                    console.log(`📋 Found connected player: ${socket.userId} -> ${socket.accountId}`);
                }
            }

            // Ajouter le joueur qui se déconnecte s'il n'est pas déjà dans la liste
            if (userId) {
                userIdSet.add(userId);
                console.log(`📋 Added disconnecting player: ${playerId} -> ${userId}`);
            }

            const allUserIds = Array.from(userIdSet);
            console.log(`📊 Total unique userIds for stats: [${allUserIds.join(', ')}]`);

            if (allUserIds.length > 0) {
                await this.cleanupGame(gameId, allUserIds);
            } else {
                console.warn(`⚠️ No userIds found for game ${gameId}, stats won't be saved`);
            }

            const remainingPlayer = room.players.find(p => p !== playerId);
            this.broadcast(gameId, {
                type: 'player_disconnected',
                reason: 'leave',
                disconnectedPlayer: playerId,
                winner: remainingPlayer,
                message: `Player ${playerId} left the game`
            });

            // Le nettoyage complet sera fait dans cleanupGame ci-dessus
            // Pas besoin de nettoyer à nouveau

            return { success: true, message: `Player ${playerId} left game ${gameId} and stats were saved.` };
        } else {
            // Jeu pas encore commencé, pas de stats à sauvegarder
            this.roomManager.removePlayerFromRoom(gameId, playerId);
            this.broadcast(gameId, {
                type: 'player_left',
                playerId: playerId,
                remainingPlayers: room.players.length - 1
            });

            return { success: true, message: `Player ${playerId} left room ${gameId}.` };
        }
    }


    // ========== INFORMATIONS ==========

    getGameInfo(gameId: string): GameInfo | null {
        const room = this.roomManager.getRoom(gameId);
        if (!room) return null;

        return {
            id: room.id,
            mode: room.mode,
            status: room.status,
            players: room.players.map(playerId => ({
                id: playerId,
                username: `Player_${playerId.slice(-4)}`, // Nom temporaire
                type: room.mode === 'ai' && room.players.indexOf(playerId) === 1 ? 'ai' : 'human'
            }))
        };
    }

    getGameState(gameId: string): any {
        const room = this.roomManager.getRoom(gameId);
        if (!room || !room.game) return null;

        switch (room.mode) {
            case 'local':
                return this.localManager.getGameState(gameId);

            case 'ai':
                return this.aiManager.getGameState(gameId);

            case 'remote':
                return this.remoteManager.getGameState(gameId);

            default:
                return null;
        }
    }

    // ========== STATISTIQUES POUR PROFIL UTILISATEUR ==========

    getAllGames(): GameInfo[] {
        return [
            ...this.localManager.getAllGames(),
            ...this.aiManager.getAllGames(),
            ...this.remoteManager.getAllGames()
        ];
    }

    getStats() {
        return {
            local: this.localManager.getStats(),
            ai: this.aiManager.getStats(),
            remote: this.remoteManager.getStats(),
            global: {
                totalGames: this.localManager.getStats().totalGames +
                    this.aiManager.getStats().totalGames +
                    this.remoteManager.getStats().totalGames,
                activeGames: this.localManager.getStats().activeGames +
                    this.aiManager.getStats().activeGames +
                    this.remoteManager.getStats().activeGames
            }
        };
    }

    // Obtenir les dernières parties d'un joueur (pour le profil)
    getPlayerGameHistory(playerId: string, limit: number = 10): any[] {
        const allGames = this.getAllGames();
        return allGames
            .filter(game => game.players.some(p => p.id === playerId))
            .slice(-limit); // Les 'limit' dernières parties
    }

    // Obtenir les statistiques d'un joueur spécifique
    getPlayerStats(playerId: string): {
        totalGames: number;
        wins: number;
        losses: number;
        winRate: number;
        gamesByMode: { local: number; ai: number; remote: number };
    } {
        const playerGames = this.getAllGames().filter(game =>
            game.players.some(p => p.id === playerId)
        );

        const totalGames = playerGames.length;
        const wins = playerGames.filter(game => {
            // Logique pour déterminer si le joueur a gagné
            // À adapter selon la structure de données des parties terminées
            return game.status === 'finished'; // Placeholder
        }).length;

        const losses = totalGames - wins;
        const winRate = totalGames > 0 ? (wins / totalGames) * 100 : 0;

        const gamesByMode = {
            local: playerGames.filter(g => g.mode === 'local').length,
            ai: playerGames.filter(g => g.mode === 'ai').length,
            remote: playerGames.filter(g => g.mode === 'remote').length
        };

        return {
            totalGames,
            wins,
            losses,
            winRate: Math.round(winRate * 100) / 100, // 2 décimales
            gamesByMode
        };
    }

    // ========== NETTOYAGE ==========

    async cleanupGame(gameId: string, userIds?: string | string[]) {
        const gameInfo = this.getGameInfo(gameId);
        if (!gameInfo) return false;

        // Vérifier si les stats ont déjà été sauvegardées pour éviter les doubles
        const room = this.roomManager.getRoom(gameId);
        if (room && room.save === true) {
            console.log(`⏭️ Stats already saved for game ${gameId}, skipping`);
            // Continuer avec le nettoyage habituel sans sauvegarder les stats
            return this.performCleanupOnly(gameId, gameInfo.mode);
        }

        // Marquer comme sauvegardé dès maintenant pour éviter les doubles appels
        if (room) {
            room.save = true;
        }

        // Mise à jour des stats utilisateur pour ai et remote
        if (gameInfo.mode === 'ai' || gameInfo.mode === 'remote') {
            const { db } = await import('../../../infrastructure/db.js');

            // Récupérer l'état du jeu AVANT de le nettoyer
            const gameState = this.getGameState(gameId);
            if (!gameState || !gameState.players) {
                console.warn(`[cleanupGame] gameState ou gameState.players introuvable pour gameId=${gameId}`);
                return false;
            }

            // Convertir userIds en tableau pour la gestion uniforme
            const userIdArray = Array.isArray(userIds) ? userIds : (userIds ? [userIds] : []);
            // Créer un mapping playerId -> userId à partir des WebSockets et paramètres
            const playerUserMapping = new Map<string, string>();

            // Remplir le mapping à partir des WebSockets connectés
            const gameSockets = this.gameSockets.get(gameId) || [];
            for (const socket of gameSockets) {
                if (socket.userId && socket.accountId) {
                    playerUserMapping.set(socket.userId, socket.accountId);
                    console.log(`🔗 Mapped ${socket.userId} -> ${socket.accountId}`);
                }
            }
            // Créer un mapping playerId -> pseudo pour avoir le nom de l'adversaire
            const playerPseudoMapping = new Map<string, string>();

            // D'abord récupérer depuis les WebSockets connectés
            for (const socket of gameSockets) {
                if (socket.accountId && socket.pseudo) {
                    playerPseudoMapping.set(socket.userId, socket.pseudo);
                }
            }

            // Ensuite utiliser les pseudos sauvegardés dans la room (pour les joueurs déconnectés)
            const room = this.roomManager.getRoom(gameId);
            if (room?.playerPseudos) {
                for (const [playerId, pseudo] of room.playerPseudos.entries()) {
                    if (!playerPseudoMapping.has(playerId)) {
                        playerPseudoMapping.set(playerId, pseudo);
                    }
                }
            }
            // Pour les joueurs non mappés, utiliser les userIds restants
            if (userIdArray.length > 0) {
                const mappedUserIds = Array.from(playerUserMapping.values());
                const remainingUserIds = userIdArray.filter(id => !mappedUserIds.includes(id));

                let userIndex = 0;
                for (const player of gameInfo.players) {
                    if (!playerUserMapping.has(player.id) && userIndex < remainingUserIds.length) {
                        playerUserMapping.set(player.id, remainingUserIds[userIndex]);
                        console.log(`🔗 Manually mapped ${player.id} -> ${remainingUserIds[userIndex]}`);
                        userIndex++;
                    }
                }
            }

            // Traiter chaque joueur du jeu
            for (const player of gameInfo.players) {
                const effectiveUserId = playerUserMapping.get(player.id);

                if (!effectiveUserId) {
                    console.warn(`[cleanupGame] Aucun userId trouvé pour player ${player.id}`);
                    continue;
                }

                const numericUserId = Number(effectiveUserId);
                if (isNaN(numericUserId)) {
                    console.warn(`[cleanupGame] userId invalide: ${effectiveUserId} pour player ${player.id}`);
                    continue;
                }

                const userExists = db.prepare('SELECT 1 FROM users WHERE id = ?').get(numericUserId);
                if (!userExists) {
                    console.warn(`[cleanupGame] user_id ${numericUserId} n'existe pas dans users, stats ignorées.`);
                    continue;
                }

                let stats = db.prepare('SELECT * FROM user_stats WHERE user_id = ?').get(numericUserId);
                let victories = Number(stats?.victories) || 0;
                let defeats = Number(stats?.defeats) || 0;
                let goals_scored = Number(stats?.goals_scored) || 0;
                let goals_received = Number(stats?.goals_received) || 0;
                let last_matches = [];
                try {
                    last_matches = stats?.last_matches ? JSON.parse(stats.last_matches) : [];
                } catch (e) {
                    last_matches = [];
                }

                // Récupérer le score du joueur et de l'adversaire depuis gameState
                const playerScoreObj = gameState.players.find((p: any) => p.id == player.id);
                const opponentScoreObj = gameState.players.find((p: any) => p.id != player.id);
                const playerScore = playerScoreObj?.score || 0;
                const opponentScore = opponentScoreObj?.score || 0;
                goals_scored += playerScore;
                goals_received += opponentScore;

                // Cohérent avec la logique de result
                if (gameState.forfeitReason || gameState.player_disconnected) {
                    if (playerScore >= opponentScore) {
                        victories++;  // Le joueur qui reste gagne
                    } else {
                        defeats++;    // Le joueur qui s'est déconnecté perd
                    }
                } else if (playerScore > opponentScore && playerScore == MAX_SCORE) {
                    victories++;  // Victoire normale
                } else {
                    defeats++;    // Défaite normale
                }

                // Ajouter ce match à l'historique (le plus récent à la fin)
                let mode = gameState.mode;
                if (mode === 'ai')
                    mode = 'ai LEVEL ' + gameState.difficulty;
                let result: 'win' | 'loss';

                if (gameState.forfeitReason || gameState.player_disconnected) {
                    // Si ce joueur est celui qui a quitté/forfait, il perd
                    if (gameState.player_disconnected === player.id || gameState.player_forfeit === player.id) {
                        result = 'loss';
                    } else {
                        result = 'win';
                    }
                } else {
                    // Victoire normale : celui qui a le score max gagne
                    if (playerScore === MAX_SCORE) {
                        result = 'win';
                    } else {
                        result = 'loss';
                    }
                }
                // Trouver l'adversaire du joueur courant
                const opponentPlayer = gameState.players.find((p: any) => p.id != player.id);
                const opponentPseudo = opponentPlayer ? playerPseudoMapping.get(opponentPlayer.id) || 'unknown' : 'unknown';

                let modeText = mode;
                if (mode === 'remote')
                    modeText = mode + ' VS ' + opponentPseudo;
                else if (mode === 'ai')
                    modeText = mode + ' LEVEL ' + gameState.difficulty;
                last_matches.push({
                    gameId: gameInfo.id,
                    mode: modeText,
                    score: playerScore,
                    opponentScore,
                    date: new Date().toISOString(),
                    result: result
                });
                if (last_matches.length > 5) last_matches = last_matches.slice(-5);

                // Upsert dans la table user_stats
                db.prepare(`INSERT INTO user_stats (user_id, victories, defeats, goals_scored, goals_received, last_matches)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT(user_id) DO UPDATE SET
                    victories = ?, defeats = ?, goals_scored = ?, goals_received = ?, last_matches = ?
                `).run(
                    numericUserId, victories, defeats, goals_scored, goals_received, JSON.stringify(last_matches),
                    victories, defeats, goals_scored, goals_received, JSON.stringify(last_matches)
                );

                console.log(`✅ Stats updated for user ${numericUserId} (player ${player.id}): wins=${victories}, losses=${defeats}`);
            }
        }

        // Nettoyage habituel
        switch (gameInfo.mode) {
            case 'local':
                this.localManager.cleanupGame(gameId);
                return true;
            case 'ai':
                this.aiManager.cleanupGame(gameId);
                return true;
            case 'remote':
                this.remoteManager.cleanupGame(gameId);
                this.gameSockets.delete(gameId);
                return true;
            default:
                return false;
        }
    }

    // Nettoyage sans sauvegarde de stats (pour éviter les doubles)
    private performCleanupOnly(gameId: string, mode: GameMode): boolean {
        switch (mode) {
            case 'local':
                this.localManager.cleanupGame(gameId);
                return true;
            case 'ai':
                this.aiManager.cleanupGame(gameId);
                return true;
            case 'remote':
                this.remoteManager.cleanupGame(gameId);
                this.gameSockets.delete(gameId);
                return true;
            default:
                return false;
        }
    }

    // ========== GESTION WEBSOCKET ==========

    handleWebSocketMessage(data: any, ws: any): boolean {
        try {
            const { type, gameId } = data;

            if (!gameId) {
                console.warn('⚠️ WebSocket message without gameId');
                return false;
            }

            const gameInfo = this.getGameInfo(gameId);
            if (!gameInfo) {
                console.warn(`⚠️ WebSocket message for unknown game ${gameId}`);
                return false;
            }

            // Déléguer au bon manager selon le mode
            switch (gameInfo.mode) {
                case 'remote':
                    return this.remoteManager.handleWebSocketMessage(data, ws);

                case 'ai':
                case 'local':
                    console.warn(`⚠️ WebSocket not supported for ${gameInfo.mode} mode`);
                    return false;

                default:
                    return false;
            }
        } catch (error) {
            console.error('❌ Error handling WebSocket message:', error);
            return false;
        }
    }

    // ========== MÉTHODES DE COMPATIBILITÉ WEBSOCKET ==========

    // Créer un jeu avec un ID spécifique (pour le WebSocket)
    createGameWithId(gameId: string, mode: GameMode = 'remote', playerId: string = 'system', settings: Partial<GameSettings> = {}): any {

        // Créer la room avec l'ID spécifique
        const room = this.roomManager.createRoomWithId(gameId, mode, playerId, settings);
        if (!room) {
            console.error(`❌ Failed to create room ${gameId}`);
            return null;
        }

        // Créer le jeu selon le mode
        try {
            switch (mode) {
                case 'local': {
                    const game = this.localManager.createLocalGame({
                        roomId: room.id,
                        settings: room.settings
                    });
                    // this.roomManager.startRoom(room.id, game);
                    this.roomManager.createGame(room.id, game);
                    break;
                }

                case 'ai': {
                    const game = this.aiManager.createAIGame({
                        roomId: room.id,
                        playerId: playerId,
                        settings: room.settings,
                        difficulty: settings.difficulty || 'medium'
                    });
                    // this.roomManager.startRoom(room.id, game);
                    this.roomManager.createGame(room.id, game);
                    break;
                }

                case 'remote':
                    // Pour remote, on attend le second joueur avant de créer le jeu
                    console.log(`📝 Remote room ${gameId} created, waiting for players`);
                    break;

                default:
                    console.warn(`⚠️ Unknown mode: ${mode}`);
                    break;
            }

            return {
                id: room.id,
                mode: room.mode,
                status: room.status,
                players: room.players.map((p: string) => ({ id: p, username: p })),
                settings: room.settings,
                game: room.game
            };
        } catch (error) {
            console.error(`❌ Failed to create ${mode} game:`, error);
            this.roomManager.cleanupRoom(gameId);
            return null;
        }
    }

    startGame(gameId: string): { success: boolean; error?: string } {
        const room = this.roomManager.getRoom(gameId);

        if (!room) {
            return { success: false, error: 'Game room not found.' };
        }
        if (room.status === 'playing') {
            return { success: false, error: 'Game is already playing.' };
        }
        if (room.status === 'finished') {
            return { success: false, error: 'Game has already finished.' };
        }
        if (!room.game) {
            return { success: false, error: 'Game logic has not been created yet.' };
        }
        if (room.mode === 'remote' && room.players.length < 2) {
            return { success: false, error: 'Waiting for a second player to join.' };
        }
        this.roomManager.startRoom(gameId, room.game);
        room.game.start();
        return { success: true };
    }

    // Obtenir les infos d'une room (compatibilité WebSocket)
    getRoomInfo(gameId: string): any {
        const room = this.roomManager.getRoom(gameId);
        if (!room) return null;

        return {
            id: room.id,
            mode: room.mode,
            status: room.status,
            players: room.players.map((p: string) => ({ id: p, username: p })),
            settings: room.settings,
            game: room.game
        };
    }

    // Enregistrer un joueur (compatibilité WebSocket)
    registerPlayer(playerId: string, username: string): void {
        console.log(`📝 Registering player ${username} (${playerId})`);
    }

    // Rejoindre un jeu par ID (compatibilité WebSocket)
    joinGameById(playerId: string, gameId: string): boolean {
        const result = this.joinGame(gameId, playerId);
        return result.success;
    }

    // Nettoyer une room (compatibilité WebSocket)  
    cleanupRoom(gameId: string): void {
        this.cleanupGame(gameId);
    }

    // Mettre à jour l'activité d'un joueur (compatibilité WebSocket)
    updatePlayerActivity(playerId: string, gameId: string): void {
        const room = this.roomManager.getRoom(gameId);
        if (room) {
            room.players;
        }
    }

    // ========== FIN MÉTHODES DE COMPATIBILITÉ ==========

    destroy(): void {
        // Les managers n'ont pas de méthode destroy, on fait le cleanup via cleanupAllGames
        this.localManager.cleanupAllGames();
        this.aiManager.cleanupAllGames();
        this.remoteManager.cleanupAllGames();
        this.roomManager.destroy();
    }

    getGame(gameId: string): Game | undefined {
        const room = this.roomManager.getRoom(gameId);
        return room?.game || undefined;
    }
}

export const gameManager = new GameManager();
