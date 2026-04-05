import { Game } from '../../../domain/game/game.js';
import { GameSettings } from '../core/room-manager.js';

export interface LocalPongConfig {
    settings: GameSettings;
    roomId: string;
}

export class LocalPongManager {
    private games: Map<string, Game> = new Map();

    // Créer un jeu local (un joueur contre les murs ou jeu à deux sur le même clavier)
    createLocalGame(config: LocalPongConfig): Game {
        const { roomId, settings } = config;

        const game = new Game();
        
        // Configuration du jeu local
        game.ball.vx = Math.sign(game.ball.vx) * settings.ballSpeed;
        game.ball.vy = Math.sign(game.ball.vy) * settings.ballSpeed;
        game.players[0].paddle.speed = settings.paddleSpeed;
        game.players[1].paddle.speed = settings.paddleSpeed;
        game.maxScore = settings.maxScore;

        // Pour le mode local, on peut avoir deux variations :
        // 1. Un joueur contrôle les deux paddles (training mode)
        // 2. Deux joueurs sur le même clavier (local multiplayer)
        
        this.games.set(roomId, game);
        console.log(`🎮 Local game created for room ${roomId}`);
        
        return game;
    }

    // Démarrer le jeu local
    startLocalGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) {
            console.warn(`⚠️ No local game found for room ${roomId}`);
            return false;
        }

        game.start();
        return true;
    }

    // Gérer les mouvements des paddles en mode local (méthode spécifique au local)
    movePaddleByPosition(roomId: string, paddle: 'left' | 'right', direction: 'up' | 'down' | 'stop'): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // En mode local, left = player[0], right = player[1]
        const playerIndex = paddle === 'left' ? 0 : 1;
        const playerId = game.players[playerIndex]?.id;
        
        if (!playerId) return false;

        switch (direction) {
            case 'up':
                game.movePaddle(playerId, 'up');
                break;
            case 'down':
                game.movePaddle(playerId, 'down');
                break;
            case 'stop':
                // Pas de méthode stop dans Game, on peut l'implémenter différemment si nécessaire
                break;
        }

        return true;
    }

    // Méthode harmonisée pour la compatibilité avec GameManager
    movePaddle(roomId: string, playerId: string, direction: 'up' | 'down'): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // En mode local, on trouve le joueur par ID
        const playerIndex = game.players.findIndex(p => p.id === playerId);
        if (playerIndex === -1) return false;

        game.movePaddle(playerId, direction);
        return true;
    }

    // Mettre en pause / reprendre le jeu local
    pauseGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        game.pause();
        return true;
    }

    resumeGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        game.resume();
        console.log(`▶️ Local game resumed for room ${roomId}`);
        return true;
    }

    // Redémarrer le jeu local
    resetGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // La classe Game n'a pas de méthode reset, on utilise pause/resume et réinitialise les scores
        game.players.forEach(player => {
            player.score = 0;
        });
        game.resetBall();
        game.status = 'playing';
        
        console.log(`🔄 Local game reset for room ${roomId}`);
        return true;
    }

    // Obtenir l'état du jeu local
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
            paddles: [
                {
                    id: game.players[0]?.id || 'player1',
                    x: game.players[0]?.paddle.x || 0,
                    y: game.players[0]?.paddle.y || 0,
                    height: game.players[0]?.paddle.height || 0,
                    side: 'left'
                },
                {
                    id: game.players[1]?.id || 'player2',
                    x: game.players[1]?.paddle.x || 0,
                    y: game.players[1]?.paddle.y || 0,
                    height: game.players[1]?.paddle.height || 0,
                    side: 'right'
                }
            ],
            players: [
                {
                    id: game.players[0]?.id || 'player1',
                    score: game.players[0]?.score || 0,
                    side: 'left'
                },
                {
                    id: game.players[1]?.id || 'player2',
                    score: game.players[1]?.score || 0,
                    side: 'right'
                }
            ],
            status: game.status,
            winner: game.winner,
            forfeitReason: game.forfeitReason,
            mode: 'local'
        };
    }

    // Vérifier si le jeu est terminé
    isGameFinished(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return true;

        return (game.players[0]?.score || 0) >= game.maxScore || 
               (game.players[1]?.score || 0) >= game.maxScore;
    }

    // Obtenir le gagnant du jeu local
    getWinner(roomId: string): 'left' | 'right' | null {
        const game = this.games.get(roomId);
        if (!game || !this.isGameFinished(roomId)) return null;

        if ((game.players[0]?.score || 0) >= game.maxScore) return 'left';
        if ((game.players[1]?.score || 0) >= game.maxScore) return 'right';
        return null;
    }

    // Nettoyer un jeu local
    cleanupGame(roomId: string): void {
        const game = this.games.get(roomId);
        if (game) {
            game.cleanup();
            this.games.delete(roomId);
        }
    }

    // Nettoyer tous les jeux locaux
    cleanupAllGames(): void {
        for (const [roomId, game] of this.games) {
            game.cleanup();
        }
        this.games.clear();
    }

    // Méthode pour obtenir les infos d'un jeu (compatibilité GameManager)
    getGameInfo(roomId: string): any {
        const game = this.games.get(roomId);
        if (!game) return null;

        return {
            id: roomId,
            mode: 'local' as const,
            status: game.status,
            players: [
                { id: game.players[0]?.id || 'player1', username: 'Player 1', type: 'human' },
                { id: game.players[1]?.id || 'player2', username: 'Player 2', type: 'human' }
            ]
        };
    }

    // Méthode forfeit pour la compatibilité GameManager
    forfeitGame(roomId: string, playerId: string, reason = 'forfeit'): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        console.log(`🏳️ Player ${playerId} forfeited local game ${roomId}: ${reason}`);
        // En mode local, un forfeit termine le jeu
        game.status = 'game_over';
        
        // Donner la victoire à l'autre joueur
        const playerIndex = game.players.findIndex(p => p.id === playerId);
        if (playerIndex !== -1) {
            const otherIndex = 1 - playerIndex;
            if (game.players[otherIndex]) {
                game.players[otherIndex].score = game.maxScore;
            }
        }

        return true;
    }

    // ========== STATISTIQUES POUR PROFIL UTILISATEUR ==========
    
    getStats() {
        const totalGames = this.games.size;
        const activeGames = Array.from(this.games.values()).filter(g => g.status === 'playing').length;
        const pausedGames = Array.from(this.games.values()).filter(g => g.status === 'pause').length;

        return {
            totalGames,
            activeGames,
            pausedGames,
            games: Array.from(this.games.entries()).map(([roomId, game]) => ({
                roomId,
                status: game.status,
                score: {
                    left: game.players[0]?.score || 0,
                    right: game.players[1]?.score || 0
                },
                winner: game.status === 'game_over' ? game.winner : null,
                createdAt: new Date() // À améliorer avec vraie date de création
            }))
        };
    }

    getAllGames(): any[] {
        return Array.from(this.games.entries()).map(([roomId, game]) => ({
            id: roomId,
            mode: 'local' as const,
            status: game.status,
            players: [
                { id: game.players[0]?.id || 'player1', username: 'Player 1', type: 'human' },
                { id: game.players[1]?.id || 'player2', username: 'Player 2', type: 'human' }
            ],
            score: {
                left: game.players[0]?.score || 0,
                right: game.players[1]?.score || 0
            },
            winner: game.status === 'game_over' ? game.winner : null,
            finishedAt: game.status === 'game_over' ? new Date() : null
        }));
    }
    // ========== FIN MÉTHODES AJOUTÉES ==========
}
