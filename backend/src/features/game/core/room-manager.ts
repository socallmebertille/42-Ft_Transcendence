import { Game } from '../../../domain/game/game.js';
import { BALL_INITIAL_SPEED, MAX_SCORE } from '../../../shared/gameConstants.js';

export interface GameRoom {
    id: string;
    mode: 'local' | 'ai' | 'remote' | 'tournament';
    players: string[];
    maxPlayers: number;
    game: Game | null;
    status: 'waiting' | 'playing' | 'finished';
    createdAt: Date;
    settings: GameSettings;
    save: boolean; // on sauvegarde les stats
    playerPseudos?: Map<string, string>; // Mapping playerId -> pseudo pour préserver après déconnexion
}

export interface GameSettings {
    maxScore: number;
    ballSpeed: number;
    paddleSpeed: number;
    timeoutDuration: number;
    difficulty?: 'easy' | 'medium' | 'hard'; // Pour l'IA
    isPrivate?: boolean;
    playerAliases?: {
        player1?: string;
        player2?: string;
    };
}

export class RoomManager {
    private rooms: Map<string, GameRoom> = new Map();
    private playerToRoom: Map<string, string> = new Map(); // Mapping joueur -> room ID

    // Créer une nouvelle room
    createRoom(mode: 'local' | 'ai' | 'remote' | 'tournament', playerId?: string, settings: Partial<GameSettings> = {}): GameRoom {
        const roomId = this.generateRoomId();
        const defaultSettings: GameSettings = {
            maxScore: MAX_SCORE,
            ballSpeed: BALL_INITIAL_SPEED,
            paddleSpeed: 5,
            timeoutDuration: 30000,
            difficulty: mode === 'ai' ? settings.difficulty || 'medium' : undefined,
            ...settings
        };

        const room: GameRoom = {
            id: roomId,
            mode,
            players: playerId ? [playerId] : [],
            maxPlayers: 2,//mode === 'remote' ? 2 : 1, // remote = 2 vrais clients, autres = 1 vrai client
            game: null,
            status: 'waiting',
            createdAt: new Date(),
            settings: defaultSettings,
            save: false
        };

        this.rooms.set(roomId, room);
        if (playerId) {
            this.playerToRoom.set(playerId, roomId);
        }
        
        return room;
    }

    // Créer une room avec un ID spécifique (pour compatibilité WebSocket)
    createRoomWithId(roomId: string, mode: 'local' | 'ai' | 'remote' | 'tournament', playerId: string, settings: Partial<GameSettings> = {}): GameRoom | null {
        if (this.rooms.has(roomId)) {
            console.warn(`⚠️ Room ${roomId} already exists`);
            return null;
        }

        const defaultSettings: GameSettings = {
            maxScore: MAX_SCORE,
            ballSpeed: BALL_INITIAL_SPEED,
            paddleSpeed: 5,
            difficulty: mode === 'ai' ? settings.difficulty || 'medium' : undefined,
            timeoutDuration: 30000,
            ...settings
        };

        const room: GameRoom = {
            id: roomId,
            mode,
            players: [playerId], // Pour local/AI: seul le vrai client, pour remote: jusqu'à 2 clients
            maxPlayers: mode === 'remote' ? 2 : 1, // remote = 2 vrais clients, autres = 1 vrai client
            game: null,
            status: 'waiting',
            createdAt: new Date(),
            settings: defaultSettings,
            save: false
        };

        this.rooms.set(roomId, room);
        this.playerToRoom.set(playerId, roomId);
        return room;
    }

    // Rejoindre une room existante
    joinRoom(roomId: string, playerId: string): GameRoom | null {
        const room = this.rooms.get(roomId);
        if (!room) {
            console.warn(`⚠️ Room ${roomId} not found`);
            return null;
        }
        if (room.players.length >= room.maxPlayers) {
            console.warn(`maxPlayers ${room.maxPlayers} reached for room ${roomId}`);
            console.warn(`⚠️ Room ${roomId} is full`);
            return null;
        }
        if (room.players.includes(playerId)) {
            console.warn(`⚠️ Player ${playerId} already in room ${roomId}`);
            return room;
        }
        room.players.push(playerId);
        this.playerToRoom.set(playerId, roomId);
        return room;
    }

    addPlayerToRoom(roomId: string, playerId: string): GameRoom | null {
        const room = this.rooms.get(roomId);
        if (!room) {
            console.warn(`⚠️ Room ${roomId} not found`);
            return null;
        }
        if (room.players.includes(playerId)) {
            // console.warn(`⚠️ Player ${playerId} is already in room ${roomId}`);
            return room;
        }
        if (room.players.length >= room.maxPlayers) {
            console.warn(`maxPlayers ${room.maxPlayers} reached for room ${roomId}`);
            console.warn(`⚠️ Room ${roomId} is full`);
            return null;
        }
        room.players.push(playerId);
        this.playerToRoom.set(playerId, roomId);
        return room;
    }

    // Quitter une room
    leaveRoom(playerId: string): string | null {
        const roomId = this.playerToRoom.get(playerId);
        if (!roomId) {
            console.warn(`⚠️ Player ${playerId} is not in any room`);
            return null;
        }
        const room = this.rooms.get(roomId);
        if (!room) {
            console.warn(`⚠️ Room ${roomId} not found for player ${playerId}`);
            return null;
        }
        room.players = room.players.filter(p => p !== playerId);
        this.playerToRoom.delete(playerId);
        if (room.players.length === 0 || (room.status === 'playing' && room.mode !== 'local')) {
            this.cleanupRoom(roomId);
        }
        return roomId;
    }

    // Obtenir une room par ID
    getRoom(roomId: string): GameRoom | null {
        return this.rooms.get(roomId) || null;
    }

    // Obtenir la room d'un joueur
    getPlayerRoom(playerId: string): GameRoom | null {
        const roomId = this.playerToRoom.get(playerId);
        return roomId ? this.getRoom(roomId) : null;
    }

    // Obtenir l'ID de la room d'un joueur
    getPlayerRoomId(playerId: string): string | null {
        return this.playerToRoom.get(playerId) || null;
    }

    // Obtenir toutes les rooms disponibles pour un mode
    getAvailableRooms(mode: 'local' | 'ai' | 'remote' | 'tournament'): GameRoom[] {
        return Array.from(this.rooms.values()).filter(
            room => room.mode === mode && 
                   room.status === 'waiting' && 
                   room.players.length < room.maxPlayers
        );
    }

    // Retirer un joueur d'une room
    removePlayerFromRoom(roomId: string, playerId: string): boolean {
        const room = this.rooms.get(roomId);
        if (room) {
            const playerIndex = room.players.indexOf(playerId);
            if (playerIndex > -1) {
                room.players.splice(playerIndex, 1);
                this.playerToRoom.delete(playerId);
                return true;
            }
        }
        return false;
    }

    // Marquer une room comme prête à jouer
    startRoom(roomId: string, game: Game): void {
        const room = this.getRoom(roomId);
        if (room) {
            room.game = game;
            room.status = 'playing';
        }
    }

    createGame(roomId: string, game: Game): boolean {
        const room = this.rooms.get(roomId);
        if (!room) return false;

        room.game = game;
        return true;
    }

    // Terminer une room
    finishRoom(roomId: string): boolean {
        const room = this.rooms.get(roomId);
        if (!room) return false;

        room.status = 'finished';        
        // Programmer le nettoyage automatique après 30 secondes
        setTimeout(() => {
            this.cleanupRoom(roomId);
        }, 30000);

        return true;
    }

    // Nettoyer une room
    cleanupRoom(roomId: string): void {
        const room = this.rooms.get(roomId);
        if (!room) return;
        if (room.game) {
            room.game.cleanup();
        }
        room.players.forEach(playerId => {
            this.playerToRoom.delete(playerId);
        });
        this.rooms.delete(roomId);
    }

    // Nettoyer toutes les rooms (pour les tests ou restart du serveur)
    cleanupAllRooms(): void {
        for (const roomId of this.rooms.keys()) {
            this.cleanupRoom(roomId);
        }
    }

    // Détruire le RoomManager et nettoyer toutes les rooms
    destroy(): void {
        this.cleanupAllRooms();
    }

    // Générer un ID unique pour une room
    private generateRoomId(): string {
        return `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // ========== STATISTIQUES POUR PROFIL UTILISATEUR ==========
    
    getStats() {
        const totalRooms = this.rooms.size;
        const playingRooms = Array.from(this.rooms.values()).filter(r => r.status === 'playing').length;
        const waitingRooms = Array.from(this.rooms.values()).filter(r => r.status === 'waiting').length;
        const totalPlayers = this.playerToRoom.size;

        return {
            totalRooms,
            playingRooms,
            waitingRooms,
            totalPlayers,
            rooms: Array.from(this.rooms.values()).map(r => ({
                id: r.id,
                mode: r.mode,
                players: r.players.length,
                maxPlayers: r.maxPlayers,
                status: r.status,
                createdAt: new Date() // À améliorer avec vraie date
            }))
        };
    }
}
