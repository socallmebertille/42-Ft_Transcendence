// Control.ts : controles clavier

import { gameState } from '../state/gameState';
import { movePlayer } from '@/services/gameService';
import { PADDLE_SPEED } from '../../../shared/gameConstants';

let controlsInitialized = false;

// État des touches pressées
const keysPressed = new Set<string>();
let moveInterval: ReturnType<typeof setInterval> | null = null;
let moveIntervalDelay = Math.max(20, 1000 / PADDLE_SPEED);
let boundGameId: string | null = null; // ★ room fixée à l’init

// Références vers les event listeners pour pouvoir les supprimer
let keydownListener: ((e: KeyboardEvent) => void) | null = null;
let keyupListener: ((e: KeyboardEvent) => void) | null = null;

function stopInterval() {
  if (moveInterval) {
    clearInterval(moveInterval);
    moveInterval = null;
  }
}

// ★ Helper: encapsule l’appel HTTP pour catcher 404 et couper proprement
function moveSafe(gameId: string, playerId: string, dir: 'up' | 'down') {
  if (!gameId || !playerId) return;
  return movePlayer(gameId, playerId, dir).catch((e: any) => {
    const status = e?.response?.status;
    if (status === 404 || status === 410) {
      // console.warn('[controls] Room introuvable → stop controls');
      stopInterval();
    }
  });
}

export function initializeControls(sendMessage: (data: any) => void) {
  if (controlsInitialized) {
    return;
  }
  controlsInitialized = true;
  boundGameId = gameState.gameId || null; // ★ on “verrouille” la room au moment de l’init

  const processContinuousMovement = () => {
    const playerSide = gameState.playerSide;
    const mode = gameState.mode;

    // ★ coupe si la room a changé/sauté
    if (!boundGameId || gameState.gameId !== boundGameId) {
      stopInterval();
      return;
    }

    try {
      if (mode === 'local' || mode === 'tournament') {
        // ★ Deux joueurs sur un clavier, SANS se baser sur playerSide
        // W/S → paddle gauche (backend: 'player2')
        if (keysPressed.has('s') || keysPressed.has('S')) {
          moveSafe(gameState.gameId!, 'player2', 'down');
        }
        if (keysPressed.has('w') || keysPressed.has('W')) {
          moveSafe(gameState.gameId!, 'player2', 'up');
        }
        // Flèches → paddle droite (backend: 'player1')
        if (keysPressed.has('ArrowDown')) {
          moveSafe(gameState.gameId!, 'player1', 'down');
        }
        if (keysPressed.has('ArrowUp')) {
          moveSafe(gameState.gameId!, 'player1', 'up');
        }
      } else if (mode === 'ai') {
        // W/S → paddle: 'left' (humain), AI contrôle 'right'
        if ((keysPressed.has('s') || keysPressed.has('S')) && playerSide === 'left') {
          moveSafe(gameState.gameId!, gameState.playerId, 'down');
        }
        if ((keysPressed.has('w') || keysPressed.has('W')) && playerSide === 'left') {
          moveSafe(gameState.gameId!, gameState.playerId, 'up');
        }
      } else if (mode === 'remote') {
        // W/S → playerId du joueur connecté (toujours côté gauche)
        if ((keysPressed.has('s') || keysPressed.has('S')) && playerSide === 'left') {
          moveSafe(gameState.gameId!, gameState.playerId, 'down');
        }
        if ((keysPressed.has('w') || keysPressed.has('W')) && playerSide === 'left') {
          moveSafe(gameState.gameId!, gameState.playerId, 'up');
        }
        // Flèches → si tu joues à droite en remote
        if (keysPressed.has('ArrowDown') && playerSide === 'right') {
          moveSafe(gameState.gameId!, gameState.playerId, 'down');
        }
        if (keysPressed.has('ArrowUp') && playerSide === 'right') {
          moveSafe(gameState.gameId!, gameState.playerId, 'up');
        }
      }
    } catch (error) {
      // console.error('Erreur lors du traitement du mouvement continu:', error);
    }
  };

  keydownListener = (e: KeyboardEvent) => {
    // ★ inclure aussi 'W'/'S' dans preventDefault pour éviter le scroll
    if (['w', 'W', 's', 'S', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
    }
    if (['w', 'W', 's', 'S', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      keysPressed.add(e.key);
      if (!moveInterval) {
        moveInterval = setInterval(processContinuousMovement, moveIntervalDelay);
      }
    }
  };

  keyupListener = (e: KeyboardEvent) => {
    if (['w', 'W', 's', 'S', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      keysPressed.delete(e.key);
      if (keysPressed.size === 0 && moveInterval) {
        clearInterval(moveInterval);
        moveInterval = null;
      }
    }
  };

  window.addEventListener('keydown', keydownListener);
  window.addEventListener('keyup', keyupListener);
}

export function cleanupControls() {
  stopInterval();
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
  boundGameId = null; // ★ reset
}
