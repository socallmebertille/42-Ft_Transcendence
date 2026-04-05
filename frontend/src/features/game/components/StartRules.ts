import { gameState } from '../../../features/game/state/gameState'
import { createGame, joinGame, startGame, leaveGame } from '@/services/gameService'
import { type GameMode, RestartableMode } from '@/types/game'
import { setupGame, cleanupPreviousGame } from '../setupGame'
import { handleGameMessage } from '../net/handleGameMessage'
import { socketWS } from '../net/socket'
import { setupPauseMenuLogic } from '../components/PauseMenu'
import { startCountdown } from './Countdown'
import { tournamentState } from '../../tournament/state/tournamentState'
import { showMatchTransition, showTournamentResults } from '../../tournament/components/TournamentTransition'
import { getSelectedLanguage, TRANSLATIONS } from '../../translations/translations'

// État pour le système d'étapes dynamiques
let currentStep = 1;
let maxSteps = 3;
let currentMode = 'local';
let isTransitioning = false;
let keyListener: ((event: KeyboardEvent) => void) | null = null;
let enterToPlayListener: ((event: KeyboardEvent) => void) | null = null;


export async function startFreshGame(mode: RestartableMode) {
	try {
		gameState.reset()
		gameState.mode = mode
		localStorage.setItem('gameMode', mode)
		const gameData = await createGame(mode)
		if (!gameData?.gameId) throw new Error('createGame failed')
		const { gameId, player, playerId } = gameData
		setupGame(gameId)
		gameState.gameId = gameId
		gameState.playerId = playerId
		gameState.setPlayerSide(player)
		if (mode === 'ai') gameState.difficulty = localStorage.getItem('botDifficulty') || 'medium'

		await joinGame(gameId, playerId)

		await new Promise<void>((resolve) => {
  import('../components/Countdown').then(({ startCountdown }) => {
    const { cancel } = startCountdown(async () => {
      await startGame(gameId, playerId);
      handleGameMessage(
        { type: 'game_started', gameId, playerId },
        { ball: null, paddle1: null, paddle2: null }
      );
      resolve();
    });
    gameState.countdownCancel = cancel;
  });
});

	setTimeout(() => setupPauseMenuLogic(), 100)

	const startRulesDiv = document.getElementById('start-rules')
	if (startRulesDiv) startRulesDiv.style.display = 'none'
	} catch (e) {
	// console.error('❌ restart/startFreshGame error:', e)
	}
}

export function handleEndGameMessage(message: any, currentPlayerId: string) {
	const t = TRANSLATIONS[getSelectedLanguage()];
	let resultMessage = '';
	let isWinner = false;
	const pauseBtn = document.querySelector('.arcade-pause-btn')
	if (pauseBtn && pauseBtn.textContent == "▶")
		pauseBtn.textContent = "⏸";
	const isIntentionalModeSwitch = sessionStorage.getItem('intentionalModeSwitch');
	if (isIntentionalModeSwitch && gameState.playerId === message.disconnectedPlayer) {
		sessionStorage.removeItem('intentionalModeSwitch');
		socketWS.disconnect();
		return;
	}

	if (message.type === 'game_over') {
		if (message.payload.mode === 'local') {
			if (message.payload.winner === 'player2') {
				resultMessage = t.game_results.left_player_won;
				if (message.payload.forfeitReason === 'timeout')
					resultMessage += t.game_results.right_player_stopped;
				isWinner = true;
			} else {
				resultMessage = t.game_results.right_player_won;
				if (message.payload.forfeitReason === 'timeout')
					resultMessage += t.game_results.left_player_stopped;
				isWinner = true;
			}
		}
		else if (message.payload.mode === 'ai') {
			if (message.payload.winner === 'ai_opponent') {
				resultMessage = t.game_results.ai_bot_won;
				if (message.payload.forfeitReason === 'timeout')
					resultMessage += t.game_results.you_stopped_playing;
				isWinner = false;
			} else {
				resultMessage = t.game_results.you_win_against_ai;
				isWinner = true;
			}
		}
		else if (message.payload.forfeitReason === 'forfeit') {
			if (message.payload.winner === currentPlayerId) {
				resultMessage = t.game_results.you_win_adversary_gave_up;
				isWinner = true;
			} else {
				resultMessage = t.game_results.you_give_up;
				isWinner = false;
			}
		} else if (message.payload.forfeitReason === 'timeout') {
			if (message.payload.winner === currentPlayerId) {
				resultMessage = t.game_results.you_win_adversary_stopped;
				isWinner = true;
			} else {
				resultMessage = t.game_results.you_stop_for_while;
				isWinner = false;
			}
		} else {
			if (message.payload.winner === currentPlayerId) {
				resultMessage = t.game_results.congratulations_you_win;
				isWinner = true;
			} else {
			if (message.payload.mode === 'remote' || message.payload.mode === 'tournament') {
				resultMessage = t.game_results.try_another_mode;
			} else {
				resultMessage = t.game_results.you_lose_try_again;
			}
			isWinner = false;
			}
		}
	}
	else if (message.type === 'player_disconnected') {
		if (message.disconnectedPlayer === currentPlayerId) {
			resultMessage = t.start_rules.you_have_been_disconnected;
			isWinner = false;
			return;
		} else {
			resultMessage = t.game_results.you_win_adversary_disconnected;
			isWinner = true;
		}
	}
	showGameResultModal(resultMessage, isWinner);
}

function showGameResultModal(resultMessage: string, isWinner: boolean) {
	const t = TRANSLATIONS[getSelectedLanguage()];
	const modal = document.createElement('div');
	modal.style.cssText = `
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background: rgba(0, 0, 0, 0.8);
		box-shadow: 0 0 30px ${isWinner ? '#00ff00' : '#ff6b6b'};
		display: flex;
		justify-content: center;
		align-items: center;
		z-index: 10000;
	`;

	const modalContent = document.createElement('div');
	modalContent.style.cssText = `
		background: #1a1a1a;
		border: 2px solid ${isWinner ? '#00ff00' : '#ff6b6b'};
		padding: 30px;
		text-align: center;
		color: white;
		font-family: 'Press Start 2P', monospace;
		max-width: 400px;
	`;
	const currentMode = localStorage.getItem('gameMode') || gameState.mode;

	const allowRestart = currentMode === 'local' || currentMode === 'ai';

	modalContent.innerHTML = `
	<h2 style="color: ${isWinner ? '#00ff00' : '#ff6b6b'}; margin-bottom: 20px;">${resultMessage}</h2>
	<div style="margin: 20px 0;">
		${allowRestart ? `<button id="play-again-btn" class="arcade-button" style="margin: 5px;">
		${t.game_instructions.play_again.replace('{mode}', currentMode.toUpperCase())}
		</button>` : ''}
		<button id="back-home-btn" class="arcade-button" style="margin: 5px;">
		${t.game_instructions.home_menu}
		</button>
	</div>
	`;

	modal.appendChild(modalContent);
	document.body.appendChild(modal);
		if (currentMode === 'tournament') {
		document.getElementById('play-again-btn')?.addEventListener('click', () => {
			document.body.removeChild(modal);

			const lastMatch = JSON.parse(localStorage.getItem('tournamentCurrentMatch')!);
			const winner = isWinner ? lastMatch.player1 : lastMatch.player2; // ajuster selon logique réelle
			const score = { player1: isWinner ? 1 : 0, player2: isWinner ? 0 : 1 }; // ajuste selon ton modèle

			tournamentState.completeCurrentMatch(winner, score);

			if (!tournamentState.isCompleted()) {
				const nextMatch = tournamentState.getCurrentMatch();
				showMatchTransition(nextMatch, lastMatch);
			} else {
				showTournamentResults();
			}
		});
	}

	document.getElementById('play-again-btn')?.addEventListener('click', () => {
		document.body.removeChild(modal);
		restartSameMode(currentMode);
	});
	document.getElementById('back-home-btn')?.addEventListener('click', () => {
		document.body.removeChild(modal);
		window.location.href = '/';
	});
	socketWS.disconnect();
	cleanupPreviousGame();
}

async function restartSameMode(mode: string) {
	if (mode !== 'local' && mode !== 'ai') return
  	// coupe la partie en cours
	try { await leaveGame(gameState.gameId, gameState.playerId) } catch {}
	try { socketWS.disconnect() } catch {}
	cleanupPreviousGame()
	gameState.reset()
	gameState.mode = mode

	await startFreshGame(mode)
}

export function renderStartRules(state: {
	visible: boolean
	label?: string
	mode?: string
}): string {
	if (!state.visible) return '';
	currentMode = state.mode || 'local';
	currentStep = 1; // Reset au début

	let mainContent = renderStepContent(currentStep, currentMode);
	if (currentStep === 3) {
		mainContent += `<button class="back_remote_btn" id="go-back-btn">GO BACK</button>`;
	}
	return mainContent;
}

function renderStepContent(step: number, mode: string): string {
	const stepData = getStepData(step, mode);

	let goBackBtn = '';
	if (step === 3) {
		goBackBtn = '<button class="back_remote_btn" id="go-back-btn">GO BACK</button>';
		}
	return `
	<div class="step-content">
		<div class="step-body">
		${stepData ? stepData.content : ''}
		</div>
			${step < maxSteps ? `
			<div class="double-btn-continu">
				<div class="continue-hint">
					${TRANSLATIONS[getSelectedLanguage()].game_ui.press_enter_continue}
				</div>
				${goBackBtn}
			</div>
				`: ''}

			${step === maxSteps ? `
			<div class="double-btn-play">
				<div class="continue-hint-play">
					${TRANSLATIONS[getSelectedLanguage()].game_ui.press_enter_play}
				</div>
				${goBackBtn}
			</div>

				`: ''}
		</div>
	`;
}

function getStepData(step: number, mode: string) {
	const t = TRANSLATIONS[getSelectedLanguage()];
	const modeLabels = {
		'local': t.game_modes.local_duel,
		'ai': t.game_modes.bot_battle,
		'remote': t.game_modes.online_match,
		'tournament': t.game_modes.tournament
	};
	const modelForTitle = {
		'local' : 'yourself',
		'ai' : 'me',
		'remote' : 'your friend',
		'tournament' : 'an opponent'
	}
	switch (step) {
	case 1:
		return {
			title: modeLabels[mode as keyof typeof modeLabels] || t.game_modes.lets_play,
			content: `
				<p class="pause-title">${t.game_instructions.welcome_to_mode.replace('{mode}', modeLabels[mode as keyof typeof modeLabels] || 'the game')}</p>
			`
		};
	case 2:
		let rulesList: string[] = [];
		if (mode === 'remote') {
			rulesList = [
				t.game_instructions.play_left_paddle
			];
		} else if (mode === 'local') {
			rulesList = [
				t.game_instructions.player_left_paddle,
				t.game_instructions.player_right_paddle
			];
		} else if (mode === 'ai') {
			rulesList = [
				t.game_instructions.play_left_paddle
			];
		} else if (mode === 'tournament') {
			return;
		}
		const rules = `
			<p>
				<span class="pause-title-rules">${t.game_instructions.how_to_play}</span><br>
			</p>
			<ul class="pause-rules">
				${rulesList.map(rule => `<li class="pause-rules">${rule}</li>`).join('')}
			</ul>
		`;
		return {
			title: t.game_modes.controls,
			content: rules
		};
	case 3:
		let readyItems: string[] = [];
		// Instruction principale
		const modeKey = mode as keyof typeof modelForTitle;
		readyItems.push(`<div class="ready_to_play">${t.game_instructions.ready_to_play_against.replace('{mode}', modelForTitle[modeKey])}</div>`);

		// Boutons selon le mode
		if (mode === 'local') {
			readyItems.push(`<div class="ready-btns"></div>`);
		} else if (mode === 'remote') {
			readyItems.push(`
				<div class="ready-btns-remote">
					<button class="arcade-button" id="create-btn">${t.remote_game.create}</button>
					<button class="arcade-button" id="join-btn">${t.remote_game.join}</button>
					<div class="remote-game-info" id="remote-game-info"></div>
				</div>
			`);
		} else if (mode === 'ai') {
			readyItems.push(`
				<div class="ready-btns">
					<div class="difficulty-btns">
						<button class="difficulty-button" id="easy-btn">${t.difficulty.easy}</button>
						<button class="difficulty-button" id="medium-btn">${t.difficulty.medium}</button>
						<button class="difficulty-button" id="hard-btn">${t.difficulty.hard}</button>
					</div>
					<div id="difficulty-selected" style="color:#00ffff;font-size:13px;margin-top:8px;"></div>
				</div>
			`);
		} else if (mode === 'tournament') {
				return;
		}
		const readyList = `
			<ul class="ready-list">
				${readyItems.join('\n')}
			</ul>
		`;
		return {
			title: t.game_modes.ready,
			content: readyList
		};
		default:
		return { title: '', content: '' };
		}
}

function showTypingDots(): string {
	return `
		<div class="step-content">
			<div class="typing-dots">
				<span>.</span>
				<span>.</span>
				<span>.</span>
			</div>
		</div>
	`;
}

function nextStep() {
	if (isTransitioning || currentStep >= maxSteps) return;
	isTransitioning = true;
	const container = document.getElementById('start-rules');
	if (!container) return;

	// Afficher les points de transition
	container.innerHTML = showTypingDots();
	setTimeout(() => {
		currentStep++;
		container.innerHTML = renderStepContent(currentStep, currentMode);

		// Si on est à la dernière étape, configurer les boutons
		if (currentStep === maxSteps) {
			const mode = currentMode as 'local' | 'ai' | 'remote';
			setupStartButtons(mode, () => {
				// Récupérer une référence fraîche à l'élément
				const startRulesDiv = document.getElementById('start-rules');

				if (startRulesDiv) {
					startRulesDiv.classList.add('d-none');
				}
				// Supprimer le listener clavier
				if (keyListener) {
					document.removeEventListener('keydown', keyListener);
					keyListener = null;
				}
			});
		}
		isTransitioning = false;
	}, 1000);
}

export function initializeStepSystem() {
	if (keyListener) {
		document.removeEventListener('keydown', keyListener);
	}
	keyListener = (event: KeyboardEvent) => {
		if (event.key === 'Enter' && currentStep < maxSteps && !isTransitioning) {
			event.preventDefault();
			nextStep();
		}
	};
	document.addEventListener('keydown', keyListener);
}

function renderRemoteJoinGame(mode: 'create' | 'join') {
	const t = TRANSLATIONS[getSelectedLanguage()];

	if (mode === 'create') {
		return `
			<p class="remote-rules remote-center">${t.game_instructions.play_left_paddle}</p>
			<div class="remote-create-stack">
				<div class="remote-stack-row">
					<p class="remote-text">${t.remote_game.share_game_id}</p>
					<button class="arcade-button small" id="copy-btn">${t.remote_game.game_id}</button>
				</div>
				<p class="copied-msg" id="copied-msg" style="display:none; color: lime; font-size: 0.9rem; margin-top: 5px;">${t.game_ui.copied}</p>
			</div>
			<button class="back_remote_btn" id="go-back-btn">${t.remote_game.reset}</button>
		`;
	} else {
		return `
			<p class="remote-rules remote-center">${t.remote_game.play_right_paddle_arrows}</p>
			<input type="text" id="game-id-input" placeholder="${t.remote_game.enter_game_id}" required />
			<button class="arcade-button" id="join-game-btn">${t.remote_game.join_game}</button>
			<button class="back_remote_btn" id="go-back-btn">${t.remote_game.reset}</button>
		`;
	}
}


export function setupStartButtons(
	mode: string,
	onStart: () => void
) {
	const t = TRANSLATIONS[getSelectedLanguage()];
	const alreadyAttached = new Set<string>();
	const attachClick = (id: string, handler: () => void) =>{
		const el = document.getElementById(id);
		if (!el || alreadyAttached.has(id)) return;

		el.addEventListener('click', handler);
		alreadyAttached.add(id);
	};

	attachClick('go-back-btn', () => {
		currentStep = 2;
		// Retirer le listener ENTER qui pourrait lancer le jeu
		if (enterToPlayListener) {
			document.removeEventListener('keydown', enterToPlayListener);
			enterToPlayListener = null;
		}
		const container = document.getElementById('start-rules');
		if (!container) return;
		container.innerHTML = renderStepContent(currentStep, mode);
		setupStartButtons(mode, onStart);
	});
	// START (mode local, ai ou tournament)
	const startGameHandler = async () => {
		try {
			cleanupPreviousGame();
			gameState.mode = mode as 'local' | 'ai' | 'remote' | 'tournament';
			localStorage.setItem('gameMode', mode);
			if (mode === 'ai')
				gameState.difficulty = localStorage.getItem('botDifficulty') || 'medium';

			let gameData;
			if (mode === 'tournament') {
				return;
			} else {
				// Pour les autres modes, utiliser la logique normale
				gameData = await createGame(mode as GameMode);
			}
			if (!gameData || !gameData.gameId) {
				throw new Error("La création de la partie a échoué.");
			}
			const { gameId, player, playerId } = gameData;
			setupGame(gameId);
			if (mode === 'local' || mode === 'ai') {
				setTimeout(() => {
					setupPauseMenuLogic();
				}, 100);
			}
			gameState.gameId = gameId;
			gameState.playerId = playerId;
			gameState.setPlayerSide(player);
			await joinGame(gameId, playerId);
			// Démarrer le countdown AVANT d'appeler startGame
			import('./Countdown').then(({ startCountdown }) => {
			const { cancel } = startCountdown(async () => {
				try {
				await startGame(gameId, playerId);
				handleGameMessage(
					{ type: 'game_started', gameId, playerId },
					{ ball: null, paddle1: null, paddle2: null }
				);
				onStart();
				} catch (error) {
				// console.error("❌ Erreur lors du démarrage du jeu après countdown:", error);
				}
			});
			gameState.countdownCancel = cancel;
		});
		} catch (error) {
			console.error("❌ Erreur critique lors du démarrage du jeu:", error);
		}
	};

	attachClick('start-btn', () => {
		if (mode === 'ai' && !localStorage.getItem('botDifficulty')) {
			const diffText = document.getElementById('difficulty-selected');
			if (diffText) {
				diffText.textContent = t.difficulty.choose_difficulty;
				diffText.style.color = '#ff6b6b';
				diffText.style.fontSize = '13px';
			}
			return;
		}
		startGameHandler();
	});
	if (enterToPlayListener) {
		document.removeEventListener('keydown', enterToPlayListener);
		enterToPlayListener = null;
	}
	const continueHintPlay = document.querySelector('.continue-hint-play');
	const startBtn = document.getElementById('start-btn') as HTMLButtonElement | null;
	let aiDifficultySelected = true;
	if (mode === 'ai') {
		const botDifficulty = localStorage.getItem('botDifficulty');
		aiDifficultySelected = !!botDifficulty;
		if (startBtn) {
			startBtn.disabled = !aiDifficultySelected;
			startBtn.style.opacity = aiDifficultySelected ? '1' : '0.5';
		}
		const diffText = document.getElementById('difficulty-selected');
		if (diffText && !aiDifficultySelected) {
			diffText.textContent = t.difficulty.choose_difficulty;
			diffText.style.color = '#ff6b6b';
			diffText.style.fontSize = '13px';
		}
		['easy-btn','medium-btn','hard-btn'].forEach(id => {
			const btn = document.getElementById(id);
			btn?.addEventListener('click', () => {
				if (startBtn) {
					startBtn.disabled = false;
					startBtn.style.opacity = '1';
				}
				if (diffText) {
					diffText.style.color = '#00ffff';
					diffText.style.fontSize = '13px';
				}
			});
		});
	}
	if (continueHintPlay && mode !== 'remote') {
		enterToPlayListener = (event: KeyboardEvent) => {
			if (event.key === 'Enter') {
				if (mode === 'ai' && !localStorage.getItem('botDifficulty')) {
					event.preventDefault();
					const diffText = document.getElementById('difficulty-selected');
					if (diffText) {
						diffText.textContent = t.difficulty.choose_difficulty;
						diffText.style.color = '#ff6b6b';
						diffText.style.fontSize = '13px';
					}
					return;
				}
				event.preventDefault();
				startGameHandler();
				// Nettoyer le listener après démarrage
				document.removeEventListener('keydown', enterToPlayListener!);
				enterToPlayListener = null;
			}
		};
		document.addEventListener('keydown', enterToPlayListener);
	}

	// CREATE (mode remote)
	attachClick('create-btn', async () => {
		try {
			cleanupPreviousGame();
			gameState.mode = mode as 'local' | 'ai' | 'remote';
			localStorage.setItem('gameMode', mode);
			const gameData = await createGame(mode as GameMode);
			if (!gameData || !gameData.gameId) {
				throw new Error("La création de la partie a échoué.");
			}
			const { gameId, player, playerId } = gameData;
			setupGame(gameId);
			gameState.gameId = gameId;
			gameState.playerId = playerId;
			const container = document.getElementById('start-rules');
			if (container) {
				container.innerHTML = renderRemoteJoinGame('create');
				container.style.display = 'flex';
				// Ajout listener GO BACK après le rendu
				const goBackBtn = document.getElementById('go-back-btn');
				goBackBtn?.addEventListener('click', () => {
					gameState.restartGame();
					cleanupPreviousGame();
					container.innerHTML = renderStartRules({ visible: true, label: "2 remote players", mode: 'remote' });
					setupStartButtons(mode, onStart);
				});
			}
			const copyBtn = document.getElementById('copy-btn');
			const copiedMsg = document.getElementById('copied-msg');
			copyBtn?.addEventListener('click', async () => {
				try {
					await navigator.clipboard.writeText(gameId);
					if (copiedMsg) {
						copiedMsg.style.display = 'block';
						copiedMsg.style.animation = 'none';
						void copiedMsg.offsetWidth;
						copiedMsg.style.animation = 'fadeInOut 1.5s ease';
					}
				} catch (err) {
					// console.error("❌ Erreur lors de la copie", err);
				}
			});
			gameState.setPlayerSide('left');
			await socketWS.connect(gameId, playerId);
			socketWS.onMessage((message) => {
				if (message.type === 'game_started' && message.gameId === gameId) {
					onStart();
					const { cancel } = startCountdown(() => {
					handleGameMessage({ type: 'game_started', gameId, playerId }, { ball: null, paddle1: null, paddle2: null });
					});
					gameState.countdownCancel = cancel;

				} else if (message.type === 'game_over' || message.type === 'player_disconnected') {
					handleEndGameMessage(message, playerId);
				}
			});

		} catch (error) {
			// console.error("❌ Erreur critique lors du démarrage du jeu:", error);
		}
	});

	// JOIN (mode remote)
	attachClick('join-btn', async () => {
		try {
			cleanupPreviousGame();
			const container = document.getElementById('start-rules');
			if (container) {
				container.innerHTML = renderRemoteJoinGame('join');
				container.style.display = 'flex';
			}
			setTimeout(() => {
				const input = document.getElementById('game-id-input') as HTMLInputElement;
				input?.focus();
			}, 0);
			const goBackBtn = document.getElementById('go-back-btn');
			goBackBtn?.addEventListener('click', () => {
				gameState.restartGame();
				cleanupPreviousGame();
				const container = document.getElementById('start-rules');
				if (container) {
					container.innerHTML = renderStartRules({ visible: true, label: "2 remote players", mode: 'remote' });
					setupStartButtons(mode, onStart);
				}
			});
			const joinGameBtn = document.getElementById('join-game-btn');
			joinGameBtn?.addEventListener('click', async () => {
				const gameIdInput = document.getElementById('game-id-input') as HTMLInputElement;
				if (!gameIdInput || !gameIdInput.value) {
					// console.error(t.remote_game.please_enter_game_id);
					return;
				}
				const game_id = gameIdInput.value;
				const player_id = gameState.playerId || `player_${Date.now()}`;

				try {
					console.log('🎮 Rejoindre la partie via API REST:', game_id);
					gameState.mode = mode as 'local' | 'ai' | 'remote';
					gameState.gameId = game_id;
					gameState.playerId = player_id;
					gameState.setPlayerSide('right');
					localStorage.setItem('gameMode', mode);
					setupGame(game_id);
					await socketWS.connect(game_id, player_id);
					socketWS.onMessage((message) => {
						if (message.type === 'game_started' && message.gameId === game_id) {
							onStart();
							const { cancel } = startCountdown(() => {
								handleGameMessage({ type: 'game_started', gameId: game_id, playerId: player_id }, { ball: null, paddle1: null, paddle2: null });
							});
							gameState.countdownCancel = cancel;

						} else if (message.type === 'game_over' || message.type === 'player_disconnected') {
							handleEndGameMessage(message, player_id);
						}
					});
					await joinGame(game_id, player_id);

				} catch (error) {
					// console.error("❌ Erreur lors de la connexion à la partie:", error);
				}
			});
		} catch (error) {
			// console.error("❌ Erreur critique lors du démarrage du jeu:", error);
		}
	});
	// QUIT
	attachClick('quit-btn', () => {
		window.location.href = '/';
	});

	if (mode === 'ai') {
		const setDifficulty = (level: string, label: string) => {
			localStorage.setItem('botDifficulty', level);
			const diffText = document.getElementById('difficulty-selected');
			// if (diffText) diffText.textContent = `Difficulty selected : ${label}`;
		};
		const difficultyIds = ['easy-btn', 'medium-btn', 'hard-btn'];
		difficultyIds.forEach(id => {
			attachClick(id, () => {
				setDifficulty(id.replace('-btn',''), id.charAt(0).toUpperCase() + id.slice(1, -4));
				// Effet de sélection visuelle
				difficultyIds.forEach(otherId => {
					const btn = document.getElementById(otherId);
					if (btn) btn.classList.remove('selected');
				});
				const clickedBtn = document.getElementById(id);
				if (clickedBtn) clickedBtn.classList.add('selected');
			});
		});
		// Appliquer la sélection visuelle au bouton déjà choisi au chargement
		const currentDifficulty = localStorage.getItem('botDifficulty');
		if (currentDifficulty) {
			const btnId = currentDifficulty + '-btn';
			const btn = document.getElementById(btnId);
			if (btn) btn.classList.add('selected');
		}
		const current = localStorage.getItem('botDifficulty');
		const diffText = document.getElementById('difficulty-selected');
		if (diffText) {
			if (current) {
				let label = 'Easy';
				if (current === 'medium') label = 'Medium';
				else if (current === 'hard') label = 'Hard';
			}
		}
	}
}
