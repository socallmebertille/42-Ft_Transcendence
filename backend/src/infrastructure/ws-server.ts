// src/infrastructure/ws-server.ts
import { FastifyInstance, FastifyRequest } from 'fastify';
import { Buffer } from 'buffer';
import { SocketStream } from '@fastify/websocket';
import { gameManager } from '../features/game/core/game-manager.js';

type SocketType = SocketStream['socket'];

export interface WSWithMeta extends SocketType {
	userId: string;
	currentGameId?: string;
	accountId?: string; // Optional, if needed for user identification
	pseudo?: string; // Optional, if needed for user identification
	send(data: string | ArrayBufferLike | Blob | ArrayBufferView): void;
	on(event: 'message', listener: (data: Buffer) => void): this;
	on(event: 'close', listener: () => void): this;
}

const activeGames = new Map<string, WSWithMeta[]>();


function startGameLoop(gameId: string) {
	const gameInfo = gameManager.getGameInfo(gameId);
	if (!gameInfo) return;

	const loop = setInterval(() => {
		const state = gameManager.getGameState(gameId);
		if (!state) return;

		gameManager.broadcast(gameId, {
			type: 'state_update',
			payload: state
		});

		if (state.status === 'game_over') {
			gameManager.broadcast(gameId, {
				type: 'game_over',
				payload: {
					winner: state.winner,
					finalScore: state.players?.map((p: any) => ({ id: p.id, score: p.score }))
				}
			});
			clearInterval(loop);
			setTimeout(() => {
				// Nettoyer seulement la map activeGames, les stats sont déjà sauvegardées
				// par gameManager.leaveGame() quand les joueurs se déconnectent
				activeGames.delete(gameId);
				console.log(`🧹 Cleaned up activeGames for ${gameId}`);
			}, 5000);
		}
	}, 1000 / 30);
}

export function triggerGameLoop(gameId: string) {
	startGameLoop(gameId);
}

export function registerGameWebSocket(app: FastifyInstance) {
  app.get('/ws/game/:gameId', { websocket: true }, (connection: SocketStream, request: FastifyRequest<{ Params: { gameId: string, playerId: string } }>) => {
	const gameId = request.params.gameId;
	console.log('🧠 Connexion WebSocket pour gameId:', gameId);

	const ws = connection.socket as WSWithMeta;
	
	ws.currentGameId = gameId;
	gameManager.registerSocket(gameId, ws);

	if (!activeGames.has(gameId)) activeGames.set(gameId, []);
	activeGames.get(gameId)!.push(ws);

	ws.on('message', (buffer: Buffer) => {
		let data: any;
		try {
			data = JSON.parse(buffer.toString());
		} catch {
			console.warn('Invalid WS JSON');
			return;
		}

		switch (data.type) {
			case 'subscribe':
				ws.userId = data.playerId;
				ws.pseudo = data.pseudo; 
				ws.accountId = data.userId; // Optional, if needed for user identification

				console.log(`📡 ${ws.userId} / ${ws.accountId} s'est abonné à ${gameId}`);
				
				// Enregistrer le socket dans le GameManager pour sauvegarder les pseudos
				gameManager.registerSocket(gameId, ws as WSWithMeta);
				
				const joinResult = gameManager.joinGame(gameId, ws.userId);
				
				if (joinResult.success) {
					ws.send(JSON.stringify({
						type: 'joined_game',
						gameId: gameId,
						playerId: ws.userId,
						message: 'Successfully joined the game'
					}));
					const sockets = activeGames.get(gameId) || [];
					if (sockets.length === 2) {
						gameManager.broadcast(gameId, { type: 'game_started', gameId });
						startGameLoop(gameId);
					}
				} else {
					console.error(`❌ ${ws.userId} failed to join game ${gameId}: ${joinResult.error}`);
					ws.send(JSON.stringify({
						type: 'error',
						message: joinResult.error || 'Failed to join game'
					}));
				}
				break;

			case 'ping':
				ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
				break;

			default:
				console.warn(`⚠️ Type WS inconnu : ${data.type}`);
		}
	});

	ws.on('close', () => {
		const sockets = activeGames.get(gameId) || [];
		activeGames.set(gameId, sockets.filter(s => s !== ws));

		gameManager.broadcast(gameId, {
			type: 'player_disconnected',
			payload: { userId: ws.userId }
		});

		// Passer l'accountId (userId réel) si disponible
		// gameManager.leaveGame() s'occupe déjà de sauvegarder les stats dans cleanupGame()
		gameManager.leaveGame(ws.userId, gameId, ws.accountId);
		gameManager.unregisterSocket(gameId, ws);
		console.log(`❌ ${ws.userId} a quitté la partie ${gameId}`);
	});
  });
}
