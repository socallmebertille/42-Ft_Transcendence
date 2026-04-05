import '../../../styles/views/PauseMenu.css'
import { gameState } from '../state/gameState'
import { setupStartButtons, renderStartRules } from './StartRules'
import { cleanupPreviousGame, setupGame } from '../setupGame'
import { pauseGame, resumeGame, leaveGame } from '@/services/gameService'
import { socketWS } from '../net/socket'
import { getSelectedLanguage, TRANSLATIONS } from '@/features/translations/translations'
import { startFreshGame } from './StartRules'
import type { GameMode, RestartableMode } from '@/types/game'

function isRestartableMode(m: GameMode | string): m is RestartableMode {
	return m === 'local' || m === 'ai'
}

export function renderPauseMenu(state: { visible: boolean }): string {
	if (!state.visible) return ''
	const t = TRANSLATIONS[getSelectedLanguage()]
	const shouldShowRestart = gameState.mode === 'local' || gameState.mode === 'ai'
	return `
		<div class="pause-menu" id="pause-menu">
		<h2 class="pause-title">${t.game_ui.paused}</h2>
		<button class="arcade-button" id="resume-btn">${t.game_ui.resume}</button>
		${shouldShowRestart ? `<button class="arcade-button" id="restart-btn">${t.game_ui.restart}</button>` : ``}
		<button class="arcade-button" id="quit-btn">${t.game_ui.quit}</button>
		</div>
	`
}

export function setupPauseMenuLogic() {
	let paused = false
	const pauseBtn = document.querySelector('.pause-btn')
	const pauseMenuDiv = document.getElementById('pause-menu')
	if (!pauseBtn || !pauseMenuDiv) return
	function showPauseMenu() {
		if (!pauseMenuDiv || !gameState.gameStarted || gameState.isPaused) return;
		if (pauseBtn && pauseBtn.textContent == "▶") return;
		gameState.pauseGame();
		paused = true;
		pauseMenuDiv.innerHTML = renderPauseMenu({ visible: true })
		pauseMenuDiv.style.display = 'block';
		try { pauseGame(gameState.gameId) } catch (e) { console.error('pause error:', e) }
		const resumeBtn = document.getElementById('resume-btn');
		if (resumeBtn) {
			resumeBtn.addEventListener('click', async () => {
			gameState.resumeGame()
			paused = false
			pauseMenuDiv.innerHTML = ''
			try { await resumeGame(gameState.gameId) } catch (e) { console.error('resume error:', e) }
			})
		}
		const restartBtn = document.getElementById('restart-btn')
		if (restartBtn) {
		restartBtn.addEventListener('click', async () => {
			const rawMode = (gameState.mode || (localStorage.getItem('gameMode') as GameMode) || 'local') as GameMode
			if (!isRestartableMode(rawMode)) {
			// console.warn('Restart non autorisé pour ce mode:', rawMode)
			return
			}
			paused = false
			pauseMenuDiv.innerHTML = ''
			try { await leaveGame(gameState.gameId, gameState.playerId) } catch {}
			try { socketWS.disconnect() } catch {}
			cleanupPreviousGame()
			await startFreshGame(rawMode)
			setTimeout(() => setupPauseMenuLogic(), 100)
		})
		}
		const quitBtn = document.getElementById('quit-btn')
		if (quitBtn) {
			quitBtn.addEventListener('click', async () => {
				// En mode remote, demander confirmation pour forfeit
				if (gameState.mode === 'remote') {
					if (confirm(TRANSLATIONS[getSelectedLanguage()].game_ui.quit_confirmation)) {
						paused = false;
						pauseMenuDiv.innerHTML = '';
						sessionStorage.setItem('intentionalModeSwitch', 'true');
						// Appel leaveGame sans gérer les erreurs - elles sont maintenant silencieuses
						await leaveGame(gameState.gameId, gameState.playerId);
						gameState.reset();
						socketWS.disconnect();
						cleanupPreviousGame();
						window.location.href = '/';
					}
				} else {
					paused = false;
					pauseMenuDiv.innerHTML = '';
					sessionStorage.setItem('intentionalModeSwitch', 'true');
					cleanupPreviousGame();
					window.location.href = '/';
				}
			});
		}
	}
	if (pauseBtn) {
		pauseBtn.addEventListener('click', showPauseMenu)
	}
}
