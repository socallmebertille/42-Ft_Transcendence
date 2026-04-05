import { Game } from '../../../domain/game/game.js';
import { GameSettings, RoomManager } from '../core/room-manager.js';
import { getWss } from '../../../infrastructure/ws-server.js';

export interface RemotePongConfig {
    settings: GameSettings;
    roomId: string;
    playerIds: [string, string];
}

export interface PlayerConnection {
    playerId: string;
    isConnected: boolean;
    lastPing: number;
    lastActivity: number;
}

export class RemotePongManager {
    private games: Map<string, Game> = new Map();
    private connections: Map<string, PlayerConnection[]> = new Map(); // roomId -> connections
    private timeoutChecks: Map<string, ReturnType<typeof setInterval>> = new Map();
    private roomManager: RoomManager;

    constructor(roomManager: RoomManager) {
        this.roomManager = roomManager;
    }

    // Créer un jeu remote (deux joueurs en ligne)
    createRemoteGame(config: RemotePongConfig): Game {
        const { roomId, playerIds, settings } = config;

        if (playerIds.length !== 2) {
            throw new Error('Remote game requires exactly 2 players');
        }
    
        const game = new Game(
            600, 400, 10, 80, settings.paddleSpeed, 10, settings.ballSpeed, 
            settings.maxScore, playerIds
        );
        
        // Initialiser les connexions des joueurs
        const connections: PlayerConnection[] = playerIds.map(playerId => ({
            playerId,
            isConnected: true,
            lastPing: Date.now(),
            lastActivity: Date.now()
        }));
        
        this.games.set(roomId, game);
        this.connections.set(roomId, connections);
        
        console.log(`🌐 Remote game created for room ${roomId} with players: ${playerIds.join(', ')}`);
        return game;
    }

    // Marquer un joueur comme connecté (appelé depuis WebSocket)
    connectPlayer(roomId: string, playerId: string): boolean {
        const connections = this.connections.get(roomId);
        if (!connections) return false;

        const connection = connections.find(conn => conn.playerId === playerId);
        if (connection) {
            connection.isConnected = true;
            connection.lastPing = Date.now();
            connection.lastActivity = Date.now();
            console.log(`🔌 Player ${playerId} connected to remote game ${roomId}`);
            
            // Si les deux joueurs sont connectés, on peut démarrer le monitoring
            if (connections.every(conn => conn.isConnected)) {
                this.startTimeoutChecking(roomId);
            }
            
            return true;
        }
        return false;
    }

    // Démarrer le jeu remote
    startRemoteGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        const connections = this.connections.get(roomId);
        
        if (!game || !connections) {
            console.warn(`⚠️ No remote game found for room ${roomId}`);
            return false;
        }

        // Vérifier que tous les joueurs sont connectés
        if (!connections.every(conn => conn.isConnected)) {
            console.warn(`⚠️ Not all players connected for room ${roomId}`);
            return false;
        }

        game.start();
        this.startTimeoutChecking(roomId);
        // console.log(`▶️ Remote game started for room ${roomId}`);
        return true;
    }

    // Démarrer la vérification des timeouts
    private startTimeoutChecking(roomId: string): void {
        if (this.timeoutChecks.has(roomId)) return; // Déjà en cours
        const timeoutInterval = setInterval(() => {
            this.checkPlayerTimeouts(roomId);
        }, 5000); // Vérifier toutes les 5 secondes

        this.timeoutChecks.set(roomId, timeoutInterval);
    }

    // Vérifier les timeouts des joueurs
    private checkPlayerTimeouts(roomId: string): void {
        const game = this.games.get(roomId);
        const connections = this.connections.get(roomId);
        
        if (!game || !connections || game.status !== 'playing') return;

        const now = Date.now();
        const timeoutDuration = 30000; // 30 secondes pour WebSocket
        const activityTimeout = 90000; // 90 secondes pour l'activité générale

        for (const connection of connections) {
            // Timeout WebSocket (plus strict)
            if (connection.isConnected && now - connection.lastPing > timeoutDuration) {
                console.warn(`⏰ Player ${connection.playerId} WebSocket timeout in room ${roomId}`);
                connection.isConnected = false;
            }
            
            // Timeout d'activité générale (forfeit automatique)
            if (now - connection.lastActivity > activityTimeout) {
                console.warn(`⏰ Player ${connection.playerId} activity timeout in room ${roomId}`);
                this.handlePlayerDisconnection(roomId, connection.playerId, 'timeout');
                return; // Sortir car le jeu va se terminer
            }
        }
    }

    // Gérer la déconnexion d'un joueur
    handlePlayerDisconnection(roomId: string, playerId: string, reason: 'disconnect' | 'timeout' = 'disconnect'): boolean {
        const game = this.games.get(roomId);
        const connections = this.connections.get(roomId);
        
        if (!game || !connections) return false;

        // Marquer le joueur comme déconnecté
        const connection = connections.find(conn => conn.playerId === playerId);
        if (connection) {
            connection.isConnected = false;
        }

        // Si le jeu est en cours, l'autre joueur gagne automatiquement
        if (game.status === 'playing') {
            game.forfeit(playerId, reason);
            console.log(`🏆 Player disconnected in room ${roomId}, game forfeited by ${playerId}`);
            return true;
        }

        return false;
    }

    // Gérer la reconnexion d'un joueur
    handlePlayerReconnection(roomId: string, playerId: string): boolean {
        const connections = this.connections.get(roomId);
        if (!connections) return false;

        const connection = connections.find(conn => conn.playerId === playerId);
        if (connection) {
            connection.isConnected = true;
            connection.lastPing = Date.now();
            console.log(`🔄 Player ${playerId} reconnected to room ${roomId}`);
            return true;
        }

        return false;
    }

    // Mettre à jour le ping d'un joueur
    updatePlayerPing(roomId: string, playerId: string): boolean {
        const connections = this.connections.get(roomId);
        if (!connections) return false;

        const connection = connections.find(conn => conn.playerId === playerId);
        if (connection) {
            connection.lastPing = Date.now();
            return true;
        }

        return false;
    }

    // Gérer les mouvements des paddles
    movePaddle(roomId: string, playerId: string, direction: 'up' | 'down'): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // Vérifier que le joueur peut bouger (pas de timeout)
        if (!this.isPlayerActive(roomId, playerId)) {
            console.warn(`⚠️ Player ${playerId} inactive, ignoring paddle move`);
            return false;
        }

        // Mettre à jour le ping du joueur
        this.updatePlayerPing(roomId, playerId);

        game.movePaddle(playerId, direction);
        return true;
    }

    // Vérifier si un joueur est actif
    private isPlayerActive(roomId: string, playerId: string): boolean {
        const connections = this.connections.get(roomId);
        if (!connections) return false;

        const connection = connections.find(conn => conn.playerId === playerId);
        if (!connection) return false;

        const now = Date.now();
        const timeoutDuration = 60000; // 60 secondes pour l'API (plus long que WebSocket)
        
        return now - connection.lastActivity < timeoutDuration;
    }

    // Redémarrer le jeu remote
    resetGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // Réinitialiser le jeu
        game.players.forEach(player => {
            player.score = 0;
        });
        game.resetBall();
        game.status = 'playing';
        
        console.log(`🔄 Remote game reset for room ${roomId}`);
        return true;
    }

    // Obtenir l'état du jeu remote
    getGameState(roomId: string) {
        const game = this.games.get(roomId);
        if (!game) return null;

        return {
            ball: {
                x: game.ball.x,
                y: game.ball.y,
                vx: game.ball.vx,
                vy: game.ball.vy
            },
            paddles: game.players.map((player, index) => ({
                id: player.id,
                x: player.paddle.x,
                y: player.paddle.y,
                height: player.paddle.height,
                side: index === 0 ? 'left' : 'right'
            })),
            players: game.players.map((player, index) => ({
                id: player.id,
                score: player.score,
                side: index === 0 ? 'left' : 'right'
            })),
            status: game.status,
            winner: game.winner,
            forfeitReason: game.forfeitReason,
            mode: 'remote',
            connections: this.connections.get(roomId)?.map(conn => ({
                playerId: conn.playerId,
                isConnected: conn.isConnected,
                lastActivity: conn.lastActivity
            }))
        };
    }

    // Obtenir l'état des connexions
    getConnectionState(roomId: string) {
        const connections = this.connections.get(roomId);
        if (!connections) return null;

        return connections.map(conn => ({
            playerId: conn.playerId,
            isConnected: conn.isConnected,
            lastPing: conn.lastPing
        }));
    }

    // Vérifier si le jeu est terminé
    isGameFinished(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return true;

        return game.status === 'game_over' || 
               (game.players[0]?.score || 0) >= game.maxScore || 
               (game.players[1]?.score || 0) >= game.maxScore;
    }

    // Obtenir le gagnant du jeu remote
    getWinner(roomId: string): string | null {
        const game = this.games.get(roomId);
        if (!game || !this.isGameFinished(roomId)) return null;

        if (game.winner) return game.winner;

        if ((game.players[0]?.score || 0) >= game.maxScore) return game.players[0]?.id || null;
        if ((game.players[1]?.score || 0) >= game.maxScore) return game.players[1]?.id || null;
        return null;
    }

    // Nettoyer un jeu remote
    cleanupGame(roomId: string): void {
        const game = this.games.get(roomId);
        if (game) {
            // Arrêter la vérification des timeouts
            const timeoutCheck = this.timeoutChecks.get(roomId);
            if (timeoutCheck) {
                clearInterval(timeoutCheck);
                this.timeoutChecks.delete(roomId);
            }
            
            game.cleanup();
            this.games.delete(roomId);
            this.connections.delete(roomId);
            // console.log(`🧹 Remote game cleaned up for room ${roomId}`);
        }
    }

    // Nettoyer tous les jeux remote
    cleanupAllGames(): void {
        // console.log('🧹 Cleaning up all remote games...');
        for (const [roomId, game] of this.games) {
            const timeoutCheck = this.timeoutChecks.get(roomId);
            if (timeoutCheck) {
                clearInterval(timeoutCheck);
            }
            game.cleanup();
        }
        this.games.clear();
        this.connections.clear();
        this.timeoutChecks.clear();
    }

    // Gérer les messages WebSocket pour les jeux remote
    handleWebSocketMessage(data: any, ws: any): boolean {
        console.log('🌐 Handling remote game WebSocket message:', data.type);
        // Ici on peut implémenter la logique spécifique aux messages WebSocket remote
        // Pour l'instant, on retourne true pour indiquer que le message a été traité
        return true;
    }

    // Méthode pour obtenir les infos d'un jeu (compatibilité GameManager)
    getGameInfo(roomId: string): any {
        const game = this.games.get(roomId);
        if (!game) return null;

        return {
            id: roomId,
            mode: 'remote' as const,
            status: game.status,
            players: game.players.map((p, index) => ({
                id: p.id,
                username: `Player ${index + 1}`,
                type: 'human'
            }))
        };
    }

    // Méthode forfeit pour la compatibilité GameManager
    forfeitGame(roomId: string, playerId: string, reason = 'forfeit'): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        console.log(`🏳️ Player ${playerId} forfeited remote game ${roomId}: ${reason}`);
        
        // Donner la victoire à l'autre joueur
        const playerIndex = game.players.findIndex(p => p.id === playerId);
        if (playerIndex !== -1) {
            const otherIndex = 1 - playerIndex;
            if (game.players[otherIndex]) {
                game.players[otherIndex].score = game.maxScore;
            }
        }
        
        game.status = 'game_over';
        
        // Nettoyer la vérification des timeouts
        const timeoutCheck = this.timeoutChecks.get(roomId);
        if (timeoutCheck) {
            clearInterval(timeoutCheck);
            this.timeoutChecks.delete(roomId);
        }
        
        return true;
    }

    // ========== STATISTIQUES POUR PROFIL UTILISATEUR ==========
    
    getStats() {
        const totalGames = this.games.size;
        const activeGames = Array.from(this.games.values()).filter(g => g.status === 'playing').length;
        const pausedGames = Array.from(this.games.values()).filter(g => g.status === 'pause').length;
        const finishedGames = Array.from(this.games.values()).filter(g => g.status === 'game_over').length;

        return {
            totalGames,
            activeGames,
            pausedGames,
            finishedGames,
            games: Array.from(this.games.entries()).map(([roomId, game]) => ({
                roomId,
                status: game.status,
                players: game.players.map(p => ({
                    id: p.id,
                    score: p.score
                })),
                connections: this.getConnectionState(roomId),
                winner: game.status === 'game_over' ? game.winner : null,
                createdAt: new Date()
            }))
        };
    }

    getAllGames(): any[] {
        return Array.from(this.games.entries()).map(([roomId, game]) => ({
            id: roomId,
            mode: 'remote' as const,
            status: game.status,
            players: game.players.map((p, index) => ({
                id: p.id,
                username: `Player ${index + 1}`,
                type: 'human'
            })),
            score: {
                player1: game.players[0]?.score || 0,
                player2: game.players[1]?.score || 0
            },
            winner: game.status === 'game_over' ? game.winner : null,
            finishedAt: game.status === 'game_over' ? new Date() : null
        }));
    }

    // ========== FIN MÉTHODES HARMONISÉES ==========
}
