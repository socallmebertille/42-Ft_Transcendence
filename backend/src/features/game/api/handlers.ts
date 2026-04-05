// src/features/game/api/handlers.ts

import { FastifyReply, FastifyRequest } from 'fastify';
import { gameManager, GameOptions } from '../core/game-manager.js';
import { triggerGameLoop } from '../../../infrastructure/ws-server.js';
import { gamesStartedCounter } from '../../../infrastructure/metrics.js';

// GET /games/:gameId
export async function getGameHandler(request: FastifyRequest<{ Params: { gameId: string } }>, reply: FastifyReply) {
    const { gameId } = request.params;
    const game = gameManager.getGameState(gameId);

    if (game) reply.send(game);
    else reply.code(404).send({ error: 'Game not found' });
}

// GET /games/:gameId/state
export async function getGameStateHandler(request: FastifyRequest<{ Params: { gameId: string } }>, reply: FastifyReply) {
    const { gameId } = request.params;
    const gameState = gameManager.getGameState(gameId);

    if (gameState) {
        reply.code(200).send({
            success: true,
            state: gameState
        });
    } else {
        reply.code(404).send({
            success: false,
            error: 'Game not found'
        });
    }
}

// GET /games/:gameId/info
export async function getGameInfoHandler(request: FastifyRequest<{ Params: { gameId: string } }>, reply: FastifyReply) {
    const { gameId } = request.params;
    const gameInfo = gameManager.getGameInfo(gameId);

    if (gameInfo) {
        reply.code(200).send({
            success: true,
            info: gameInfo
        });
    } else {
        reply.code(404).send({
            success: false,
            error: 'Game not found'
        });
    }
}

// POST /create
export async function createGameHandler(request: FastifyRequest, reply: FastifyReply) {
    const { mode, aiDifficulty, isPrivate, playerAliases } = request.body as GameOptions;
    const playerId = request.headers['x-player-id'] as string || `player_${Date.now()}`;
    try {
        const game = gameManager.createGame(mode, playerId, { 
            difficulty: aiDifficulty, 
            isPrivate,
            playerAliases 
        });
        reply.code(200).send({ gameId: game.id, mode: game.mode, player: 'left', playerId });
    } catch (error: any) {
        reply.status(500).send({ error: error.message });
    }
}

// POST /join
export async function joinGameHandler(request: FastifyRequest, reply: FastifyReply) {
    const { gameId, playerId } = request.body as any;
    try {
        const result = gameManager.joinGame(gameId, playerId);
        
        if (result.success) {
            console.log(`✅ Player ${playerId} joined game ${gameId}`);
            return reply.code(200).send(result);
        } else {
            return reply.code(400).send(result);
        }
    } catch (error) {
        return reply.code(500).send({
            success: false,
            error: 'Failed to join game'
        });
    }
}

// POST /games/:gameId/start
export async function startGameHandler(request: FastifyRequest, reply: FastifyReply) {
    const { gameId } = request.params as { gameId: string };
    const { playerId } = request.body as { playerId: string };

    try {
        const game = gameManager.startGameInRoom(gameId, playerId);
        
        if (game) {
            // Déclencher la boucle WebSocket
            triggerGameLoop(gameId);
            
            gamesStartedCounter.inc();
            return reply.code(200).send({
                success: true,
                message: `Game ${gameId} started successfully`
            });
        } else {
            return reply.code(400).send({
                success: false,
                error: 'Failed to start game'
            });
        }
    } catch (error) {
        return reply.code(500).send({
            success: false,
            error: 'Failed to start game'
        });
    }
}

// POST /games/:gameId/move
export async function movePlayerHandler(request: FastifyRequest, reply: FastifyReply) {
    const { gameId } = request.params as { gameId: string };
    const { playerId, direction } = request.body as { playerId: string, direction: 'up' | 'down' | 'stop' };

    const game = gameManager.getGame(gameId);
    if (!game) return reply.code(404).send({ error: 'Game not found' });

    gameManager.handlePlayerMove(gameId, playerId, direction);
    reply.code(200).send({ success: true, message: `Player ${playerId} moved ${direction}` });
}

// POST /games/:gameId/pause
export async function pauseGameHandler(request: FastifyRequest<{ Params: { gameId: string } }>, reply: FastifyReply) {
    const { gameId } = request.params;
    const result = gameManager.pauseGame(gameId);
    result.success ? reply.code(200).send({ message: result.message }) : reply.status(404).send({ error: result.error });
}

// POST /games/:gameId/resume
export async function resumeGameHandler(request: FastifyRequest<{ Params: { gameId: string } }>, reply: FastifyReply) {
    const { gameId } = request.params;
    const result = gameManager.resumeGame(gameId);
    result.success ? reply.code(200).send({ message: result.message }) : reply.status(404).send({ error: result.error });
}

// POST /games/:gameId/leave
export async function leaveGameHandler(request: FastifyRequest<{ Params: { gameId: string }, Body: { playerId: string, userId?: string } }>, reply: FastifyReply) {
    const { gameId } = request.params;
    const { playerId, userId } = request.body;
    let result;
    if (userId) {
        result = await gameManager.leaveGame(playerId, gameId, userId);
    } else {
        result = await gameManager.leaveGame(playerId, gameId);
    }
    result.success ? reply.code(200).send({ message: result.message }) : reply.status(404).send({ error: result.error });
}
