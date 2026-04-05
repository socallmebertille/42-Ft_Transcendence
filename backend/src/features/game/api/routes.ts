// src/features/game/api/routes.ts

import { FastifyInstance, FastifyRequest } from 'fastify';
import { gameManager } from '../core/game-manager.js';
import {
    createGameHandler,
    getGameHandler,
    getGameStateHandler,
    getGameInfoHandler,
    joinGameHandler,
    startGameHandler,
    movePlayerHandler,
    pauseGameHandler,
    resumeGameHandler,
    leaveGameHandler
} from './handlers.js';

import {
    createGameSchema,
    joinGameSchema,
    movePlayerSchema,
    gameParamsSchema,
    pauseGameSchema,
    resumeGameSchema,
    leaveGameSchema,
    playerStatsSchema,
    playerHistorySchema
} from './schemas.js';

export default async function gameRoutes(fastify: FastifyInstance) {
    fastify.get('/:gameId', getGameHandler);
    fastify.get('/:gameId/state', getGameStateHandler);
    fastify.get('/:gameId/info', getGameInfoHandler);
    fastify.post('/create', { schema: createGameSchema }, createGameHandler);
    fastify.post('/join', { schema: joinGameSchema }, joinGameHandler);
    fastify.post('/:gameId/start', { schema: gameParamsSchema }, startGameHandler);
    fastify.post('/:gameId/move', { schema: movePlayerSchema }, movePlayerHandler);
    fastify.post('/:gameId/pause', { schema: pauseGameSchema }, pauseGameHandler);
    fastify.post('/:gameId/resume', { schema: resumeGameSchema }, resumeGameHandler);
    fastify.post('/:gameId/leave', { schema: leaveGameSchema }, leaveGameHandler);
    
    fastify.get('/stats/player/:playerId', { schema: playerStatsSchema }, async (request: FastifyRequest<{ Params: { playerId: string } }>, reply) => {
        const { playerId } = request.params;
        const playerStats = gameManager.getPlayerStats(playerId);
        reply.code(200).send({ success: true, stats: playerStats });
    });
    
    fastify.get('/history/player/:playerId', { schema: playerHistorySchema }, async (request: FastifyRequest<{ Params: { playerId: string }, Querystring: { limit?: string } }>, reply) => {
        const { playerId } = request.params;
        const limit = parseInt(request.query.limit || '10', 10);
        const history = gameManager.getPlayerGameHistory(playerId, limit);
        reply.code(200).send({ success: true, history });
    });
}
