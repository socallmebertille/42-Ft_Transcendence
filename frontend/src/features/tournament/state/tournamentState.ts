interface TournamentMatch {
id: string;
player1: string; // alias
player2: string; // alias
winner?: string;
score?: { player1: number; player2: number };
status: 'pending' | 'completed';
}

interface TournamentState {
isActive: boolean;
players: string[];
matches: TournamentMatch[];
currentMatchIndex: number;
phase: 'setup' | 'semi1' | 'semi2' | 'final' | 'completed';
}

class TournamentStateManager {
private state: TournamentState = {
	isActive: false,
	players: [],
	matches: [],
	currentMatchIndex: 0,
	phase: 'setup'
};

public initializeTournament(players: string[]) {
	// Mélanger les joueurs aléatoirement
	const shuffled = [...players].sort(() => Math.random() - 0.5);

	this.state = {
	isActive: true,
	players: shuffled,
	matches: [
		// Demi-finales
		{ id: 'semi1', player1: shuffled[0], player2: shuffled[1], status: 'pending' },
		{ id: 'semi2', player1: shuffled[2], player2: shuffled[3], status: 'pending' },
		// Finale (sera remplie après les demi-finales)
		{ id: 'final', player1: '', player2: '', status: 'pending' }
	],
	currentMatchIndex: 0,
	phase: 'semi1'
	};
}

public getCurrentMatch(): TournamentMatch | null {
	if (!this.state.isActive || this.state.currentMatchIndex >= this.state.matches.length) {
	return null;
	}
	return this.state.matches[this.state.currentMatchIndex];
}

public completeCurrentMatch(winner: string, score: { player1: number; player2: number }) {
	const currentMatch = this.getCurrentMatch();
	if (!currentMatch) return false;

	currentMatch.winner = winner;
	currentMatch.score = score;
	currentMatch.status = 'completed';

	// Si c'est une demi-finale, préparer la finale
	if (this.state.currentMatchIndex === 1) { // Fin de la deuxième demi-finale
	const semi1Winner = this.state.matches[0].winner!;
	const semi2Winner = this.state.matches[1].winner!;

	this.state.matches[2].player1 = semi1Winner;
	this.state.matches[2].player2 = semi2Winner;
	this.state.phase = 'final';
	}

	this.state.currentMatchIndex++;

	if (this.state.currentMatchIndex >= this.state.matches.length) {
	this.state.phase = 'completed';
	this.state.isActive = false;
	}

	return true;
}

public getNextMatch(): TournamentMatch | null {
	if (this.state.currentMatchIndex >= this.state.matches.length) {
	return null;
	}
	return this.state.matches[this.state.currentMatchIndex];
}

public getTournamentState(): TournamentState {
	return { ...this.state };
}

public isCompleted(): boolean {
	return this.state.phase === 'completed';
}

public getWinner(): string | null {
	if (this.state.phase === 'completed' && this.state.matches[2].winner) {
	return this.state.matches[2].winner;
	}
	return null;
}

public cancelTournament() {
	this.reset();
}

public reset() {
	this.state = {
	isActive: false,
	players: [],
	matches: [],
	currentMatchIndex: 0,
	phase: 'setup'
	};
}
}

export const tournamentState = new TournamentStateManager();
