import { initializeControls, cleanupControls } from "./canvas/controls"
import { setupScene } from "./canvas/setupScene"
import { setupStartButtons, renderStartRules, initializeStepSystem } from "./components/StartRules"
import { setupPauseMenuLogic } from "./components/PauseMenu"
import { LoadingManager, waitForSceneReady } from "./components/LoadingScreen"
import { gameState } from './state/gameState'
import { handleGameMessage } from './net/handleGameMessage'
import { cameraFraming } from "./canvas/camera"
import { movePlayer, getGameState, leaveGame } from '@/services/gameService'
import { socketWS } from "./net/socket"
import { createTournamentSetup } from '../tournament/components/StartTournament'
import { startCountdown } from "./components/Countdown"
import { initArcadeController, destroyArcadeController } from "./components/ArcadeController"
import { createGame, joinGame, startGame } from '@/services/gameService'
import { getSelectedLanguage, TRANSLATIONS } from '../translations/translations'

let currentEngine: any = null
let currentScene: any = null
let renderLoopStopped = false
let gameStateController: AbortController | null = null
let lastGameStateRequest = 0
let gameStateRequestInProgress = false
let sceneReady = false
let modelsReady = false

declare global {
	interface Window {
		isCountdownRunning?: boolean;
	}
}
window.isCountdownRunning = false;

// Fonctions pour marquer les étapes de chargement comme terminées
export function markSceneReady() {
	sceneReady = true;
}

export function markModelsReady() {
	modelsReady = true;
}

export function cleanupPreviousGame(skipLeaveGame = false) {
	renderLoopStopped = true;
	gameState.gameStarted = false;
	destroyArcadeController();
	// Gérer le leave game AVANT d'annuler l'AbortController
	if (!skipLeaveGame && gameState.gameId && gameState.playerId) {
		sessionStorage.setItem('intentionalModeSwitch', 'true');

		// Utiliser leaveGame pour tous les modes, mais avec gestion d'erreur
		leaveGame(gameState.gameId, gameState.playerId).catch(error => {
			// Ignorer les erreurs ECONNABORTED et autres erreurs de réseau
			if (error?.code !== 'ECONNABORTED' && error?.name !== 'AbortError') {
			}
		});
	}

	// Nettoyer les données de tournoi si on n'est plus en mode tournament
	const currentMode = localStorage.getItem('gameMode');
	if (currentMode !== 'tournament') {
		localStorage.removeItem('tournamentCurrentMatch');
	}

	// Annuler l'AbortController immédiatement mais en créer un nouveau pour le prochain jeu
	if (gameStateController) {
		gameStateController.abort();
		gameStateController = null;
	}

	if (currentEngine) {
		currentEngine.stopRenderLoop();
		currentEngine.dispose();
		currentEngine = null;
	}
	if (currentScene) {
		currentScene.dispose();
		currentScene = null;
	}
	cleanupControls();

	gameState.reset();
	const existingStartRules = document.getElementById('start-rules');
	if (existingStartRules) {
		existingStartRules.innerHTML = '';
		if (localStorage.getItem('gameMode') === 'tournament' && !localStorage.getItem('tournamentCurrentMatch')) {
			existingStartRules.style.display = 'none';
		} else {
			existingStartRules.style.display = 'flex';
		}
	}
	const existingPauseMenu = document.getElementById('pause-menu');
	if (existingPauseMenu) {
		existingPauseMenu.innerHTML = '';
		existingPauseMenu.style.display = 'none';
	}
}

let exitInterceptorSetup = false;

export function setupGameExitInterceptors() {
	if (exitInterceptorSetup) {
		return;
	}
	exitInterceptorSetup = true;

	document.addEventListener('click', async (e) => {
		const target = e.target as HTMLElement;
		const isHeaderNavLink = target.matches('header a[data-link]') ||
			target.closest('header a[data-link]');
		if (isHeaderNavLink && gameState?.gameStarted) {
			e.preventDefault();
			e.stopPropagation();
			const currentGameId = gameState.gameId;
			const currentPlayerId = gameState.playerId;
			const currentMode = gameState.mode;
			renderLoopStopped = true;
			gameState.gameStarted = false;
			gameState.gameId = '';
			if (gameStateController) {
				gameStateController.abort();
				gameStateController = null;
			}
			if (currentEngine) {
				try {
					currentEngine.stopRenderLoop();
					currentEngine.dispose();
					currentEngine = null;
				} catch (e) {
					// console.log('Engine disposal error (ignored)');
				}
			}
			sessionStorage.setItem('intentionalModeSwitch', 'true');
			if (currentGameId && currentPlayerId) {
				// Utiliser la nouvelle fonction leaveGameBeacon qui inclut userId
				import('@/services/gameService').then(async ({ leaveGameBeacon }) => {
					await leaveGameBeacon(currentGameId, currentPlayerId);
				}).catch(error => {
					// console.warn('❌ Failed to leave game via service:', error);
				});
			}
			if (currentMode === 'remote') {
				socketWS.disconnect();
			}
			gameState.reset();
			cleanupPreviousGame(true);
			const link = target.closest('a') as HTMLAnchorElement;
			const href = link?.getAttribute('href') || '/';
			// Utiliser le router SPA au lieu de window.location.href
			history.pushState({}, '', href);
			import('@/router/index').then(module => module.renderRoute(href));
		}
	}, true); // true = capture phase, pour intercepter avant autres handlers
}

setInterval(() => {
	if (gameState.mode === 'remote') return;
	setupPauseMenuLogic()
}, 200)

export async function setupGame(gameId?: string) {
	const cm = localStorage.getItem('tournamentCurrentMatch');

	LoadingManager.show();
	LoadingManager.nextStep("Initializing game engine...");
	if (!gameId)
		cleanupPreviousGame();
	renderLoopStopped = false;
	lastGameStateRequest = 0;
	gameStateRequestInProgress = false; // Reset du flag
	gameStateController = new AbortController();
	sceneReady = false;
	modelsReady = false;

	const canvasElem = document.getElementById('game-canvas');
	if (!(canvasElem instanceof HTMLCanvasElement)) {
		LoadingManager.hide();
		return;
	}
	const canvas = canvasElem;

	LoadingManager.nextStep("Setting up 3D scene...");

	const { engine, scene, ball, paddle1, paddle2, camera } = setupScene(canvas);
	currentEngine = engine;
	currentScene = scene;

	LoadingManager.nextStep("Configuring camera...");

	cameraFraming.initialize(camera, scene, ball, paddle1, paddle2);

	const startRulesElem = document.getElementById('start-rules');
		if (startRulesElem) {
			startRulesElem.style.display = 'none';
		}
	setTimeout(() => {
		sceneReady = true;
		modelsReady = true;
	}, 100);


engine.runRenderLoop(() => {
		if (window.isCountdownRunning) return;
		if (renderLoopStopped) return;
		if (gameState.gameStarted && gameState.gameId && !gameState.isPaused && !renderLoopStopped && gameStateController && !gameStateController.signal.aborted) {
			try {
				const now = Date.now();
				if (gameStateRequestInProgress || now - lastGameStateRequest < 20) return;

				lastGameStateRequest = now;
				gameStateRequestInProgress = true;

				const currentGameId = gameState.gameId;
				const currentController = gameStateController;

				getGameState(currentGameId, currentController.signal)
					.then(data => {
						gameStateRequestInProgress = false;
						if (data.status === 'game_over') {
							handleGameMessage({ type: 'game_over', gameId: currentGameId, mode: gameState.mode, payload: data }, { ball, paddle1, paddle2 });
							engine.stopRenderLoop();
						}
						handleGameMessage({ type: 'state_update', gameId: currentGameId, mode: gameState.mode, payload: data }, { ball, paddle1, paddle2 });
					})
					.catch(error => {
						gameStateRequestInProgress = false;
						if (!renderLoopStopped && gameState.gameStarted && gameState.gameId === currentGameId && error?.name !== 'AbortError') {
							// console.error('Erreur lors de la récupération de l\'état du jeu:', error);
						}
					});
			} catch (error: any) {
				gameStateRequestInProgress = false;
			}
		}
		scene.render();
	});
	window.addEventListener('resize', () => engine.resize());

	const mode = (localStorage.getItem('gameMode') as 'local' | 'ai' | 'remote' | 'tournament') || 'local';
	gameState.mode = mode;

	const t = TRANSLATIONS[getSelectedLanguage()];
	let label = t.game_modes.lets_play;
	if (mode === 'local') label = t.game_modes.local_duel;
	else if (mode === 'remote') label = t.game_modes.online_match;
	else if (mode === 'ai') label = t.game_modes.bot_battle;

	if (mode === 'tournament') {
		const currentMatchData = localStorage.getItem('tournamentCurrentMatch');
		if (!currentMatchData) {
			setTimeout(() => {
				const setupPopup = createTournamentSetup();
				document.body.appendChild(setupPopup);
				LoadingManager.setComplete();
			}, 100);
			return;
		}
	try {
		const currentMatch = JSON.parse(currentMatchData);
		const gameData = await createGame('local', {
			playerAliases: {
				player1: currentMatch.player1,
				player2: currentMatch.player2
			}
		});
		if (!gameData || !gameData.gameId) throw new Error("La création de la partie tournoi a échoué.");
		const { gameId, player, playerId } = gameData;
		gameState.gameId = gameId;
		gameState.playerId = playerId;
		gameState.setPlayerSide(player);
		await joinGame(gameId, playerId);
		// handleGameMessage maintenant appelé après startGame dans le countdown
		// handleGameMessage({ type: 'game_started', gameId, playerId }, { ball, paddle1, paddle2 });

		initializeControls((data) => {
			if (gameState.gameId && !gameState.isPaused) {
				movePlayer(gameState.gameId, data.playerId, data.direction);
			}
		});
		setupUIEvents();
		setupGameExitInterceptors();
		initArcadeController();
		LoadingManager.setComplete();

		window.isCountdownRunning = true;
		const { cancel } = startCountdown(async () => {
		window.isCountdownRunning = false;
		try {
			await startGame(gameId, playerId);
			handleGameMessage({ type: 'game_started', gameId, playerId }, { ball, paddle1, paddle2 });
		} catch (error) {
			// console.error("❌ Erreur lors du démarrage du jeu tournament après countdown:", error);
		}
		});
		gameState.countdownCancel = cancel;
		
		return;
		} catch (e) {
			localStorage.removeItem('tournamentCurrentMatch');
			const setupPopup = createTournamentSetup();
			document.body.appendChild(setupPopup);
			LoadingManager.setComplete();
			return;
		}
	}
	LoadingManager.nextStep("Preparing game interface...");

	const startRulesDiv = document.getElementById('start-rules')
	if (!startRulesDiv) {
		LoadingManager.hide();
		return;
	}
	startRulesDiv.innerHTML = renderStartRules({ visible: true, label, mode });
	startRulesDiv.style.display = 'none'; // Masquer pendant le loading

	// Forcer immédiatement le positionnement CSS pour la position en haut à droite
	startRulesDiv.style.setProperty('position', 'fixed', 'important');
	startRulesDiv.style.setProperty('top', '170px', 'important');
	startRulesDiv.style.setProperty('left', '100px', 'important');
	startRulesDiv.style.setProperty('transform', 'none', 'important');
	startRulesDiv.style.setProperty('z-index', '10000', 'important');
	initializeStepSystem();

	waitForSceneReady(
		() => sceneReady,
		() => modelsReady,
		5000
	).then(() => {
		LoadingManager.setComplete();

		setTimeout(() => {
			startRulesDiv.style.display = 'block';
		}, 100);
	});

	if (gameId) {
		gameState.setGameId(gameId);
	}
	initializeControls((data) => {
		if (gameState.gameId && !gameState.isPaused) {
			movePlayer(gameState.gameId, data.playerId, data.direction);
        }
	})
	if (gameState.mode !== 'remote') {
		const pauseMenuDiv = document.getElementById('game-status-bar');
		if (pauseMenuDiv) {
			pauseMenuDiv.style.display = 'flex';
		}
	}
	setupStartButtons(mode, () => {
		const startRulesDiv = document.getElementById('start-rules');
		if (startRulesDiv) startRulesDiv.style.display = 'none';
	});

	setupUIEvents();
	setupGameExitInterceptors();
	initArcadeController();
}

window.addEventListener('restartGame', () => {
	setupGame();
});

function setupUIEvents() {
	document.querySelector('#pause-btn')?.addEventListener('click', (e) => {
		e.preventDefault();
		e.stopPropagation();
		const pauseMenuElement = document.getElementById('pause-menu')
		if (pauseMenuElement) {
			const currentDisplay = window.getComputedStyle(pauseMenuElement).display;
			if (currentDisplay === 'flex' || pauseMenuElement.style.display === 'flex') {
				pauseMenuElement.style.display = 'none'
			} else {
				pauseMenuElement.style.display = 'flex'
			}
		} else {
			// console.error('Élément pause-menu non trouvé!')
		}
	})

	// Gestionnaires pour les boutons zoom
	document.querySelector('#zoom-out')?.addEventListener('click', () => {
		cameraFraming.zoomOut()
	})

	document.querySelector('#zoom-in')?.addEventListener('click', () => {
		cameraFraming.zoomIn()
	})
}
