// import { gameState } from '@/features/game/state/gameState';
import { gameState } from '@/features/game/state/gameState';
import { api } from './api';
import type { GameMode } from '@/types/game';
import { fetchCurrentUser } from '@/features/auth/utils/auth';

// Fonction leaveGame qui utilise XMLHttpRequest pour éviter les problèmes de fetch/axios
const leaveGameSafe = async (gameId: string, playerId: string, userId?: string): Promise<{status: number, data: any}> => {
  const baseURL = import.meta.env.VITE_API_URL;
  const url = `${baseURL}/game/${gameId}/leave`;
    
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.timeout = 5000; // 5 secondes
    
    xhr.onload = function() {
      try {
        const data = JSON.parse(xhr.responseText);
        resolve({ status: xhr.status, data });
      } catch (e) {
        resolve({ status: xhr.status, data: { message: 'OK' } });
      }
    };
    
    xhr.onerror = function() {
      reject(new Error('Network error'));
    };
    
    xhr.ontimeout = function() {
      reject(new Error('Request timeout'));
    };
    
    if (userId) {
      xhr.send(JSON.stringify({ playerId, userId }));
    } else {
      xhr.send(JSON.stringify({ playerId }));
    }
  });
};

interface CreateGameResponse {
  gameId: string;
  player: 'left' | 'right';
  playerId: string;
}

interface GameUpdate {
  ball: { x: number, y: number },
  paddles: { id: string, x: number, y: number }[],
  players: { id: string, score: number }[],
  status: string,
  winner: string | null,
  forfeitReason: string | null,
}

export async function createGame(
  mode: GameMode, 
  options?: { 
    playerAliases?: { player1?: string; player2?: string }
  }
): Promise<CreateGameResponse> {
  try {
    const payload: any = { mode };
    if (options?.playerAliases) {
      payload.playerAliases = options.playerAliases;
    }
    if (gameState.mode === 'ai') {
      payload.aiDifficulty = gameState.difficulty;
    }
    
    const response = await api.post<CreateGameResponse>('/game/create', payload);
    if (response.status === 200 && response.data.gameId) {
      return response.data;
    } else {
      throw new Error('Failed to create game: Invalid response from server');
    }
  } catch (error) {
    // console.error('❌ Erreur lors de la création de la partie:', error);
    throw error;
  }
}

export async function joinGame(gameId: string, playerId: string): Promise<void> {
  try {
    const response = await api.post('/game/join', { gameId, playerId });
    if (response.status != 200) throw new Error('Failed to join game: Invalid response from server');
  } catch (error) {
    // console.error(`❌ Erreur lors de la connexion à la partie ${gameId}:`, error);
    throw error;
  }
}

export async function startGame(gameId: string, playerId: string): Promise<void> {
  try {
    const response = await api.post(`/game/${gameId}/start`, { playerId });
    if (response.status != 200) throw new Error('Failed to start game: Invalid response from server');
  } catch (error) {
    // console.error(`❌ Erreur lors du démarrage de la partie ${gameId}:`, error);
    throw error;
  }
}

export async function movePlayer(gameId: string, playerId: string, direction: 'up' | 'down' | 'stop'): Promise<void> {
  if (!gameState.gameStarted) return;
  try {
    const response = await api.post(`/game/${gameId}/move`, { playerId, direction });
    if (response.status != 200) throw new Error('Failed to move player: Invalid response from server');
  } catch (error) {
    // console.error(`❌ Erreur lors du déplacement du joueur ${playerId} dans la partie ${gameId}:`, error);
    throw error;
  }
}

export async function getGameState(gameId: string, signal?: AbortSignal): Promise<GameUpdate> {
  try {
    if (!gameId || gameId.length === 0) {
      throw new Error('Invalid gameId provided to getGameState');
    }
    if (signal?.aborted) {
      throw new DOMException('Request was aborted', 'AbortError');
    }
    const config = signal ? { signal } : {};
    const response = await api.get(`/game/${gameId}/state`, config);
    if (response.status === 200) {
      return response.data.state;
    } else {
      throw new Error('Failed to get game state: Invalid response from server');
    }
  } catch (error: any) {
    if (gameId && gameId.length > 0 && error?.code !== 'ECONNABORTED' && error?.name !== 'AbortError') {
      // console.error(`❌ Erreur lors de la récupération de l'état de la partie ${gameId}:`, error);
    }
    throw error;
  }
}

export async function getGameInfo(gameId: string): Promise<any> {
  try {
      const response = await api.get(`/game/${gameId}/info`);
      return response.data.info;
  } catch (error) {
      // console.error(`❌ Erreur lors de la récupération des infos de la partie ${gameId}:`, error);
      throw error;
  }
}

export async function pauseGame(gameId: string): Promise<void> {
  try {
    await api.post(`/game/${gameId}/pause`);
    const pauseBtn = document.querySelector('.pause-btn')
    if (pauseBtn) {
        pauseBtn.textContent = "▶";
    }
  } catch (error) {
    // console.error(`❌ Erreur lors de la mise en pause de la partie ${gameId}:`, error);
    throw error;
  }
}

export async function resumeGame(gameId: string): Promise<void> {
  try {
    await api.post(`/game/${gameId}/resume`);
    const pauseBtn = document.querySelector('.pause-btn')
    if (pauseBtn) {
        pauseBtn.textContent = "⏸";
    }
  } catch (error) {
    // console.error(`❌ Erreur lors de la reprise de la partie ${gameId}:`, error);
    throw error;
  }
}

// Nouvelle fonction utilisant sendBeacon pour éviter NS_BINDING_ABORTED
export async function leaveGameBeacon(gameId: string, playerId: string): Promise<boolean> {
  try {
    const baseURL = import.meta.env.VITE_API_URL;
    const url = `${baseURL}/game/${gameId}/leave`;
    let payload: any = { playerId };
    
    // Pour AI et remote games, inclure l'userId pour les stats
    if (gameState.mode === 'ai' || gameState.mode === 'remote') {
      try {
        const user = await fetchCurrentUser();
        if (user?.id) {
          payload.userId = user.id.toString();
        }
      } catch (error) {
        console.warn('Failed to get current user for stats:', error);
      }
    }
    
    const beaconSent = navigator.sendBeacon(url, new Blob([JSON.stringify(payload)], { 
      type: 'application/json' 
    }));
    
    if (beaconSent) {
    } else {
      // console.warn(`❌ sendBeacon failed for game ${gameId}`);
    }
    
    return beaconSent;
  } catch (error) {
    // console.warn(`❌ sendBeacon error for game ${gameId}:`, error);
    return false;
  }
}

export async function leaveGame(gameId: string, playerId: string): Promise<void> {
  // Pour les scénarios de navigation, utiliser sendBeacon d'abord
  const beaconSuccess = await leaveGameBeacon(gameId, playerId);
  if (beaconSuccess) {
    return; // sendBeacon a réussi, pas besoin d'XHR
  }
  
  // Fallback: utiliser XHR seulement si sendBeacon échoue
  try {
    let response;
    if (gameState.mode === 'ai' || gameState.mode === 'remote') {
      const user = await fetchCurrentUser();
      response = await leaveGameSafe(gameId, playerId, user.id);
    } else {
      response = await leaveGameSafe(gameId, playerId);
    }
    return response.data;
  } catch (error: any) {
    // console.warn(`⚠️ Erreur lors du départ de la partie ${gameId} (ignorée):`, error?.message || error);
  }
}

export async function getPlayerStats(playerId: string): Promise<any> {
  try {
    const response = await api.get(`/game/stats/player/${playerId}`);
    return response.data.stats;
  } catch (error) {
    // console.error(`❌ Erreur lors de la récupération des stats de la partie ${playerId}:`, error);
    throw error;
  }
}

export async function getHistoryPlayer(playerId: string): Promise<any> {
  try {
    const response = await api.get(`/game/history/player/${playerId}`);
    return response.data.history;
  } catch (error) {
    // console.error(`❌ Erreur lors de la récupération de l'historique de la partie ${playerId}:`, error);
    throw error;
  }
}