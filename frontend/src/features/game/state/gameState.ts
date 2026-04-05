import type { Side } from '@/types/game'
import { getSelectedLanguage, TRANSLATIONS } from '@/features/translations/translations'

export const gameState = {
	gameId: '' as string,
	isPaused: true,
	isStart: true,
	gameStarted: false,
	mode: 'local' as 'local' | 'ai' | 'remote' | 'tournament',
	difficulty: null as string | 'easy' | 'medium' | 'hard' | null,
	scoreLeft: 0,
	scoreRight: 0,
	goalSide: null as Side | null,
	playerSide: 'left' as 'left' | 'right',
	playerId: '' as string,
	playerInfo: {
		name: TRANSLATIONS[getSelectedLanguage()].game.default_player_name,
		avatar: null,
	},
	label: '',
	countdownCancel: null as null | (() => void),
	// State transition methods
	resumeGame() {
		this.isPaused = false;
	},

	pauseGame() {
		this.isPaused = true;
	},

	restartGame() {
		this.gameStarted = true;
		this.isPaused = false;
		this.isStart = false;
	},

	quitGame() {
		this.isPaused = true;
		this.gameStarted = false;
		this.isStart = true;
	},

	setGoal(side: Side) {
		this.goalSide = side;
		setTimeout(() => {
			this.goalSide = null;
		}, 1000)
	},

	setScore(left: number, right: number) {
		this.scoreLeft = left;
		this.scoreRight = right;
	},

	setPlayerSide(side: 'left' | 'right') {
		this.playerSide = side;
	},

	setGameId(gameId: string) {
		this.gameId = gameId;
	},

	reset() {
		const currentMode = this.mode;
		this.gameId = '';
		this.isPaused = true;
		this.isStart = true;
		this.gameStarted = false;
		this.scoreLeft = 0;
		this.scoreRight = 0;
		this.goalSide = null;
		this.mode = currentMode;
		try { this.countdownCancel?.(); } catch {}
		this.countdownCancel = null;
	}
}
