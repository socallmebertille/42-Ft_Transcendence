//Control.ts : controles clavier

import { gameState } from '../state/gameState';
import { movePlayer } from '@/services/gameService';
import { PADDLE_SPEED } from '../../../shared/gameConstants';

let controlsInitialized = false

// État des touches pressées
const keysPressed = new Set<string>()
let moveInterval: ReturnType<typeof setInterval> | null = null
let moveIntervalDelay = Math.max(10, 1000 / PADDLE_SPEED); // Plus PADDLE_SPEED est grand, plus c'est rapide

// Références vers les event listeners pour pouvoir les supprimer
let keydownListener: ((e: KeyboardEvent) => void) | null = null
let keyupListener: ((e: KeyboardEvent) => void) | null = null

export function initializeControls(sendMessage: (data: any) => void) {
	if (controlsInitialized) {
		return;
	}
	controlsInitialized = true;

	const processContinuousMovement = () => {
		const playerSide = gameState.playerSide;
		const mode = gameState.mode;
		try {
			if (mode === 'local' || mode === 'tournament') {
				// W/S → paddle: 'left', flèches → paddle: 'right'
				if ((keysPressed.has('s') || keysPressed.has('S')) && playerSide === 'left') {
					movePlayer(gameState.gameId, 'player2', 'down');
				}
				if ((keysPressed.has('w') || keysPressed.has('W')) && playerSide === 'left') {
					movePlayer(gameState.gameId, 'player2', 'up');
				}
				// Contrôles pour le paddle droit (Flèches)
				if (keysPressed.has('ArrowDown') && playerSide === 'left') {
					movePlayer(gameState.gameId, 'player1', 'down');
				}
				if (keysPressed.has('ArrowUp') && playerSide === 'left') {
					movePlayer(gameState.gameId, 'player1', 'up');
				}
			} else if (mode === 'ai') {
				// W/S → paddle: 'left' (humain), AI contrôle 'right'
				if ((keysPressed.has('s') || keysPressed.has('S')) && playerSide === 'left') {
					movePlayer(gameState.gameId, gameState.playerId, 'down');
				}
				if ((keysPressed.has('w') || keysPressed.has('W')) && playerSide === 'left') {
					movePlayer(gameState.gameId, gameState.playerId, 'up');
				}
			} else if (mode === 'remote') {
				// W/S → playerId du joueur connecté (toujours côté gauche)
				if ((keysPressed.has('s') || keysPressed.has('S')) && playerSide === 'left') {
					movePlayer(gameState.gameId, gameState.playerId, 'down');
				}
				if ((keysPressed.has('w') || keysPressed.has('W')) && playerSide === 'left') {
					movePlayer(gameState.gameId, gameState.playerId, 'up');
				}
				// Contrôles pour le paddle droit (Flèches)
				if (keysPressed.has('ArrowDown') && playerSide === 'right') {
					movePlayer(gameState.gameId, gameState.playerId, 'down');
				}
				if (keysPressed.has('ArrowUp') && playerSide === 'right') {
					movePlayer(gameState.gameId, gameState.playerId, 'up');
				}
			}
		} catch (error) {
			// console.error('Erreur lors du traitement du mouvement continu:', error);
		}
	}

	keydownListener = (e: KeyboardEvent) => {
		if (['w', 's', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
			e.preventDefault();
		}
		if (['w', 'W', 's', 'S', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
			keysPressed.add(e.key);
			if (!moveInterval) {
				moveInterval = setInterval(processContinuousMovement, moveIntervalDelay);
			}
		}
	}

	keyupListener = (e: KeyboardEvent) => {
		if (['w', 'W', 's', 'S', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
			keysPressed.delete(e.key);
			if (keysPressed.size === 0 && moveInterval) {
				clearInterval(moveInterval);
				moveInterval = null;
			}
		}
	}
	window.addEventListener('keydown', keydownListener);
	window.addEventListener('keyup', keyupListener);
}

export function cleanupControls() {
	if (moveInterval) {
		clearInterval(moveInterval);
		moveInterval = null;
	}
	if (keydownListener) {
		window.removeEventListener('keydown', keydownListener);
		keydownListener = null;
	}
	if (keyupListener) {
		window.removeEventListener('keyup', keyupListener);
		keyupListener = null;
	}
	keysPressed.clear();
	controlsInitialized = false;
}
