import { fetchCurrentUser } from '@/features/auth/utils/auth';

type MessageCallback = (msg: any) => void
type CloseCallback = () => void

let socket: WebSocket | null = null
let messageCallback: MessageCallback | null = null
let closeCallback: CloseCallback | null = null
let pingInterval: ReturnType<typeof setInterval> | null = null

const connections = new Map<string, any>()

export const socketWS = {
	isConnected: false,
	playerSide: 'left' as 'left' | 'right',
	gameId: '',

	connect(gameId: string, userId?: string): Promise<void> {
		const wsUrl = import.meta.env.VITE_WS_URL;
		return new Promise((resolve, reject) => {
			if (socket && socket.readyState === WebSocket.OPEN && this.gameId === gameId) {
				return resolve();
			}
			if (socket) {
				socket.close();
			}
			const fullWsUrl = `${wsUrl}/ws/game/${gameId}`;
			try {
				socket = new WebSocket(fullWsUrl);
			} catch (error) {
				// console.error('🔍 DEBUG - Erreur lors de la création du WebSocket:', error);
				reject(error);
				return;
			}
			socket.onopen = async () => {
				this.isConnected = true;
				this.gameId = gameId;
				// console.log('✅ WebSocket connected for gameId:', gameId);
				
				if (userId) {
					const user = await fetchCurrentUser();
					this.send({
						type: 'subscribe',
						playerId: userId,
						userId: user.id,
						pseudo: user.pseudo,
						gameId: gameId
					});
				}
				this.startPing();
				resolve();
			};

			socket.onmessage = (event) => {
				const msg = JSON.parse(event.data);
				messageCallback?.(msg);
				switch (msg.type) {
					case 'joined_game':
						// console.log(`✅ Successfully joined game ${msg.gameId}`);
						break;
					case 'game_started':
						break;
					case 'state_update':
						break;
					case 'game_over':
						break;
					case 'pong':
						break;
					case 'error':
						// console.error(`❌ WebSocket error:`, msg.message);
						break;
					default:
						// console.log('📨 Unhandled WebSocket message:', msg);
				}
			};

			socket.onclose = async (event) => {
				this.isConnected = false;
				this.stopPing();
				// console.warn('🔌 WebSocket déconnecté', {
				// 	code: event.code,
				// 	reason: event.reason,
				// 	wasClean: event.wasClean,
				// 	gameId: this.gameId
				// });
				closeCallback?.();
				connections.delete(this.gameId);
			};

			socket.onerror = (err) => {
				// console.error('❌ WebSocket error détaillé:', {
				// 	error: err,
				// 	gameId,
				// 	wsUrl: fullWsUrl,
				// 	readyState: socket?.readyState
				// });
				reject(err);
			};
		});
	},

	send(data: any) {
		if (socket?.readyState === WebSocket.OPEN) {
			const message = JSON.stringify(data);
			socket.send(message);
		} else {
			// console.warn('⚠️ Impossible d\'envoyer le message, WebSocket non connecté', {
			// 	readyState: socket?.readyState,
			// 	data,
			// 	isConnected: this.isConnected
			// });
		}
	},

	disconnect() {
		if (socket) {
			socket.close();
			socket = null;
		}
		this.stopPing();
		this.isConnected = false;
		messageCallback = null;
		closeCallback = null;
		connections.delete(this.gameId);
	},

	onMessage(callback: MessageCallback) {
		messageCallback = callback;
	},

	onClose(callback: CloseCallback) {
		closeCallback = callback;
	},

	startPing() {
		this.stopPing();
		pingInterval = setInterval(() => {
			if (socket?.readyState === WebSocket.OPEN) {
				this.send({ type: 'ping' });
			}
		}, 30000)
	},

	stopPing() {
		if (pingInterval) {
			clearInterval(pingInterval);
			pingInterval = null;
		}
	}
}
