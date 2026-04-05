import { Game } from '../../../domain/game/game.js';
import { GameSettings } from '../core/room-manager.js';

export interface AIPongConfig {
    settings: GameSettings;
    roomId: string;
    playerId: string;
    difficulty: 'easy' | 'medium' | 'hard';
}

interface DifficultySettings {
    reactionDistance: number;    // Distance à partir de laquelle l'IA commence à réagir
    reactionDelay: number;       // Délai de réaction
}

export class AIPongManager {
    private games: Map<string, Game> = new Map();
    private aiIntervals: Map<string, ReturnType<typeof setInterval>> = new Map();
    private aiLastReaction: Map<string, number> = new Map(); // Timestamp de la dernière réaction IA

    // Créer un jeu contre l'IA
    createAIGame(config: AIPongConfig): Game {
        const { roomId, playerId, settings, difficulty } = config;

        // Créer le jeu avec l'IA à gauche et le joueur humain à droite
        const game = new Game(
            600, 400, 10, 80, settings.paddleSpeed, 10, settings.ballSpeed, 
            settings.maxScore, ['ai_opponent', playerId], difficulty
        );
        
        this.games.set(roomId, game);
        console.log(`🤖 AI game created for room ${roomId} with difficulty ${difficulty}`);
        
        return game;
    }

    // Démarrer le jeu contre l'IA
    startAIGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) {
            console.warn(`⚠️ No AI game found for room ${roomId}`);
            return false;
        }

        game.start();
        this.startAIOpponent(roomId);
        console.log(`▶️ AI game started for room ${roomId}`);
        return true;
    }

    // Démarrer l'IA opponent
    private startAIOpponent(roomId: string): void {
        const game = this.games.get(roomId);
        if (!game) return;

        // L'IA est maintenant le premier joueur (index 0) à gauche
        const aiPlayer = game.players[0];
        if (!aiPlayer) return;

        const difficulty = game.difficulty || 'medium';
        const difficultySettings = this.getDifficultySettings(difficulty);
        
        // Ajuster la fréquence de mise à jour selon la difficulté
        const updateInterval = Math.max(30, difficultySettings.reactionDelay / 4); // Minimum 30ms

        // Intervalle pour l'IA (varie selon la difficulté)
        const aiInterval = setInterval(() => {
            if (game.status !== 'playing') {
                return;
            }

            this.updateAIMovement(roomId);
        }, updateInterval);

        this.aiIntervals.set(roomId, aiInterval);
    }

    // Mettre à jour le mouvement de l'IA
    private updateAIMovement(roomId: string): void {
        const game = this.games.get(roomId);
        if (!game || game.status !== 'playing') return;

        const aiPlayer = game.players[0];
        if (!aiPlayer) return;

        const ball = game.ball;
        const paddle = aiPlayer.paddle;
        const difficulty = game.difficulty || 'medium';
        
        // Paramètres spécifiques à chaque difficulté
        const difficultySettings = this.getDifficultySettings(difficulty);
        
        // Vérifier le délai de réaction
        const now = Date.now();
        const lastReaction = this.aiLastReaction.get(roomId) || 0;
        if (now - lastReaction < difficultySettings.reactionDelay) {
            return; // L'IA n'a pas encore le droit de réagir
        }
        
        // Centre de la raquette IA
        const paddleCenter = paddle.y + paddle.height / 2;
        
        // Vérifier si la balle va vers l'IA et si elle a atteint la distance de réaction
        if (ball.vx < 0 && ball.x <= difficultySettings.reactionDistance) {
            // L'IA commence à prédire et réagir
            const ballPredictedY = this.predictBallPosition(game);
            
            // Différence entre le centre de la raquette et la position prédite
            const diff = ballPredictedY - paddleCenter;
            
            // Tolérance variable selon la difficulté
            const tolerance = difficulty === 'hard' ? 12 : 15; // Légèrement plus de tolérance en hard
            
            if (Math.abs(diff) > tolerance) {
                if (diff > 0) {
                    // Balle en bas, bouger vers le bas
                    game.movePaddle(aiPlayer.id, 'down');
                } else {
                    // Balle en haut, bouger vers le haut
                    game.movePaddle(aiPlayer.id, 'up');
                }
                
                // Mettre à jour le timestamp de la dernière réaction
                this.aiLastReaction.set(roomId, now);
            }
        } else if (ball.vx > 0) {
            // La balle va vers l'adversaire, revenir doucement vers le centre
            const centerY = game.height / 2;
            const diff = centerY - paddleCenter;
            const tolerance = 30; // Tolérance plus large pour le retour au centre
            
            if (Math.abs(diff) > tolerance) {
                if (diff > 0) {
                    game.movePaddle(aiPlayer.id, 'down');
                } else {
                    game.movePaddle(aiPlayer.id, 'up');
                }
                
                // Mettre à jour le timestamp de la dernière réaction
                this.aiLastReaction.set(roomId, now);
            }
        }
    }

    // Prédire où la balle va arriver (prédiction simple et précise)
    private predictBallPosition(game: Game): number {
        const ball = game.ball;
        const aiPaddleX = game.players[0]?.paddle.x || 0; // IA = players[0] = paddle gauche
        
        // Calculer le temps pour atteindre la raquette IA
        const timeToReach = Math.abs((aiPaddleX - ball.x) / ball.vx);
        
        // Prédire la position Y (avec rebonds sur les murs)
        let predictedY = ball.y + ball.vy * timeToReach;
        
        // Gérer les rebonds sur les murs haut et bas
        const gameHeight = game.height - 20; // Marges
        while (predictedY < 10 || predictedY > gameHeight) {
            if (predictedY < 10) {
                predictedY = 20 - predictedY;
            } else if (predictedY > gameHeight) {
                predictedY = 2 * gameHeight - predictedY;
            }
        }
        
        return Math.max(10, Math.min(gameHeight, predictedY));
    }

    // Paramètres de difficulté pour l'IA
    private getDifficultySettings(difficulty: string): DifficultySettings {
        const gameWidth = 600; // Largeur du terrain
        const center = gameWidth / 2; // Milieu du terrain
        
        switch (difficulty) {
            case 'easy':
                return {
                    reactionDistance: center + 20, // Réagit un peu après le milieu (320px) - plus tôt
                    reactionDelay: 100        // Délai de réaction un peu lent
                };
            case 'medium':
                return {
                    reactionDistance: center + 80, // Réagit aux 2/3 du terrain (380px)
                    reactionDelay: 80         // Délai de réaction normal
                };
            case 'hard':
                return {
                    reactionDistance: center + 140, // Réagit aux 3/4+ du terrain (440px)
                    reactionDelay: 60         // Délai de réaction rapide
                };
            default:
                return this.getDifficultySettings('medium');
        }
    }

    // Gérer les mouvements du joueur humain (méthode spécifique au mode IA)
    moveHumanPaddle(roomId: string, direction: 'up' | 'down'): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // Le joueur humain est toujours le deuxième joueur (index 1) = paddle droit
        const humanPlayer = game.players[1];
        if (!humanPlayer) return false;

        game.movePaddle(humanPlayer.id, direction);
        return true;
    }

    // Mettre en pause / reprendre le jeu IA
    pauseGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        game.pause();
        
        // Arrêter l'IA temporairement
        const aiInterval = this.aiIntervals.get(roomId);
        if (aiInterval) {
            clearInterval(aiInterval);
            this.aiIntervals.delete(roomId);
        }
        
        return true;
    }

    resumeGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        game.resume();
        this.startAIOpponent(roomId); // Redémarrer l'IA
        
        return true;
    }

    // Redémarrer le jeu IA
    resetGame(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // Arrêter l'IA
        this.stopAIOpponent(roomId);
        
        // Réinitialiser le jeu
        game.players.forEach(player => {
            player.score = 0;
        });
        game.resetBall();
        game.status = 'playing';
        
        // Redémarrer l'IA
        this.startAIOpponent(roomId);
        
        console.log(`🔄 AI game reset for room ${roomId}`);
        return true;
    }

    // Arrêter l'IA opponent
    private stopAIOpponent(roomId: string): void {
        const aiInterval = this.aiIntervals.get(roomId);
        if (aiInterval) {
            clearInterval(aiInterval);
            this.aiIntervals.delete(roomId);
        }
    }

    // Obtenir l'état du jeu IA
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
                    id: game.players[0]?.id || 'ai',
                    x: game.players[0]?.paddle.x || 0,
                    y: game.players[0]?.paddle.y || 0,
                    height: game.players[0]?.paddle.height || 0,
                    side: 'left'  // IA = paddle gauche
                },
                {
                    id: game.players[1]?.id || 'human',
                    x: game.players[1]?.paddle.x || 0,
                    y: game.players[1]?.paddle.y || 0,
                    height: game.players[1]?.paddle.height || 0,
                    side: 'right' // Humain = paddle droit
                }
            ],
            players: [
                {
                    id: game.players[0]?.id || 'ai',
                    score: game.players[0]?.score || 0,
                    side: 'left'  // IA = gauche
                },
                {
                    id: game.players[1]?.id || 'human',
                    score: game.players[1]?.score || 0,
                    side: 'right' // Humain = droite
                }
            ],
            status: game.status,
            winner: game.winner,
            forfeitReason: game.forfeitReason,
            mode: 'ai',
            difficulty: game.difficulty
        };
    }

    // Vérifier si le jeu est terminé
    isGameFinished(roomId: string): boolean {
        const game = this.games.get(roomId);
        if (!game) return true;

        return (game.players[0]?.score || 0) >= game.maxScore || // IA
               (game.players[1]?.score || 0) >= game.maxScore;   // Humain
    }

    // Obtenir le gagnant du jeu IA
    getWinner(roomId: string): 'human' | 'ai' | null {
        const game = this.games.get(roomId);
        if (!game || !this.isGameFinished(roomId)) return null;

        if ((game.players[0]?.score || 0) >= game.maxScore) return 'ai';     // IA gagne
        if ((game.players[1]?.score || 0) >= game.maxScore) return 'human';  // Humain gagne
        return null;
    }

    // Nettoyer un jeu IA
    cleanupGame(roomId: string): void {
        const game = this.games.get(roomId);
        if (game) {
            this.stopAIOpponent(roomId);
            this.aiLastReaction.delete(roomId);
            game.cleanup();
            this.games.delete(roomId);
            // console.log(`🧹 AI game cleaned up for room ${roomId}`);
        }
    }

    // Nettoyer tous les jeux IA
    cleanupAllGames(): void {
        // console.log('🧹 Cleaning up all AI games...');
        for (const [roomId, game] of this.games) {
            this.stopAIOpponent(roomId);
            game.cleanup();
        }
        this.games.clear();
        this.aiIntervals.clear();
        this.aiLastReaction.clear();
    }

    // Méthode harmonisée pour la compatibilité avec GameManager
    movePaddle(roomId: string, playerId: string, direction: 'up' | 'down'): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // En mode IA, seul le joueur humain peut bouger sa raquette
        const humanPlayer = game.players[1];
        if (!humanPlayer || humanPlayer.id !== playerId) return false;

        game.movePaddle(playerId, direction);
        return true;
    }

    // Méthode pour obtenir les infos d'un jeu (compatibilité GameManager)
    getGameInfo(roomId: string): any {
        const game = this.games.get(roomId);
        if (!game) return null;

        return {
            id: roomId,
            mode: 'ai' as const,
            status: game.status,
            players: [
                { id: game.players[0]?.id || 'ai', username: 'AI Opponent', type: 'ai' },        // IA = gauche
                { id: game.players[1]?.id || 'human', username: 'Human Player', type: 'human' }  // Humain = droite
            ]
        };
    }

    // Méthode forfeit pour la compatibilité GameManager
    forfeitGame(roomId: string, playerId: string, reason = 'forfeit'): boolean {
        const game = this.games.get(roomId);
        if (!game) return false;

        // En mode IA, seul le joueur humain peut forfait
        const humanPlayer = game.players[1]; // Humain = players[1]
        if (!humanPlayer || humanPlayer.id !== playerId) return false;

        console.log(`🏳️ Human player ${playerId} forfeited AI game ${roomId}: ${reason}`);
        
        // Donner la victoire à l'IA
        // const aiPlayer = game.players[0]; // IA = players[0]
        // if (aiPlayer) {
        //     aiPlayer.score = game.maxScore;
        // }
        
        game.status = 'game_over';
        this.stopAIOpponent(roomId);
        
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
                    ai: game.players[0]?.score || 0,     // IA = players[0]
                    human: game.players[1]?.score || 0   // Humain = players[1]
                },
                winner: game.status === 'game_over' ? game.winner : null,
                difficulty: game.difficulty,
                createdAt: new Date()
            }))
        };
    }

    getAllGames(): any[] {
        return Array.from(this.games.entries()).map(([roomId, game]) => ({
            id: roomId,
            mode: 'ai' as const,
            status: game.status,
            players: [
                { id: game.players[0]?.id || 'ai', username: 'AI Opponent', type: 'ai' },        // IA = gauche
                { id: game.players[1]?.id || 'human', username: 'Human Player', type: 'human' }  // Humain = droite
            ],
            score: {
                ai: game.players[0]?.score || 0,
                human: game.players[1]?.score || 0
            },
            winner: game.status === 'game_over' ? game.winner : null,
            difficulty: game.difficulty,
            finishedAt: game.status === 'game_over' ? new Date() : null
        }));
    }

    // ========== FIN MÉTHODES HARMONISÉES ==========
}
