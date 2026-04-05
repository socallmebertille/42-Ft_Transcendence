import { tournamentState } from '../state/tournamentState';
import { getSelectedLanguage, TRANSLATIONS } from '../../translations/translations';

export function showMatchTransition(nextMatch: any, completedMatch?: any) {
const modal = document.createElement('div');
modal.style.cssText = `
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background: rgba(0, 0, 0, 0.8);
	display: flex;
	justify-content: center;
	align-items: center;
	z-index: 10000;
`;

const modalContent = document.createElement('div');
modalContent.style.cssText = `
	background: #1a1a1a;
	border: 2px solid #00ff00;
	box-shadow: 0 0 30px #00ff00;
	padding: 30px;
	text-align: center;
	color: white;
	font-family: 'Press Start 2P', monospace;
	max-width: 400px;
`;

const t = TRANSLATIONS[getSelectedLanguage()];
let resultSection = '';
if (completedMatch) {
	resultSection = `
	<h2 style="color: #00ff00; margin-bottom: 20px;">${t.tournament.tournament_transitions.match_results}</h2>
	<p style="color: white; margin-bottom: 10px;">${completedMatch.winner} ${t.tournament.tournament_transitions.wins}</p>
	${completedMatch.score ? `<p style="color: #888; margin-bottom: 20px;">Score: ${completedMatch.score.player1} - ${completedMatch.score.player2}</p>` : ''}
	`;
}

modalContent.innerHTML = `
	${resultSection}
	<h2 style="color: #00ff00; margin-bottom: 20px;">${getMatchTitle(nextMatch.id)}</h2>
	<div style="background: rgba(0, 0, 0, 0.3); padding: 20px; margin: 20px 0; border: 1px solid rgba(0, 255, 0, 1);">
	<span style="color: #00ff00; font-size: 1.3rem; font-weight: bold;">${nextMatch.player1}</span>
	<span style="color: white; margin: 0 1rem;"> VS </span>
	<span style="color: #00ff00; font-size: 1.3rem; font-weight: bold;">${nextMatch.player2}</span>
	</div>
	<div style="margin: 20px 0;">
	<button id="start-next-match-btn" class="arcade-button" style="margin: 5px;">${t.tournament.tournament_transitions.start_next_match_btn}</button>
	<button id="cancel-tournament-btn" class="arcade-button" style="margin: 5px;">${t.tournament.tournament_transitions.cancel_tournament}</button>
	</div>
`;

modal.appendChild(modalContent);
document.body.appendChild(modal);

// Gérer les clics sur les boutons
document.getElementById('start-next-match-btn')?.addEventListener('click', () => {
	startNextTournamentMatch(nextMatch);
	document.body.removeChild(modal);
});

document.getElementById('cancel-tournament-btn')?.addEventListener('click', () => {
	// Annuler le tournoi et retourner au menu principal
	tournamentState.cancelTournament();
	localStorage.removeItem('tournamentCurrentMatch');
	localStorage.setItem('gameMode', '');
	document.body.removeChild(modal);
	window.location.href = '/';
});

// Auto-focus sur le bouton principal
setTimeout(() => {
	document.getElementById('start-next-match-btn')?.focus();
}, 100);
}

export function showTournamentResults() {
const t = TRANSLATIONS[getSelectedLanguage()];
const winner = tournamentState.getWinner();
const state = tournamentState.getTournamentState();

const modal = document.createElement('div');
modal.style.cssText = `
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background: rgba(0, 0, 0, 0.8);
	display: flex;
	justify-content: center;
	align-items: center;
	z-index: 10000;
`;

const modalContent = document.createElement('div');
modalContent.style.cssText = `
	background: #1a1a1a;
	border: 2px solid #ffff00;
	box-shadow: 0 0 30px #ffff00;
	padding: 30px;
	text-align: center;
	color: white;
	font-family: 'Press Start 2P', monospace;
	max-width: 400px;
`;

// Construire le résumé des matches
let matchesSummary = '';
state.matches.forEach((match, index) => {
	if (match.status === 'completed') {
	const matchType = index === 0 ? t.tournament.tournament_results.match_types.semi_final_one : index === 1 ? t.tournament.tournament_results.match_types.semi_final_two : t.tournament.tournament_results.match_types.final;
	matchesSummary += `
		<div style="margin: 10px 0; padding: 10px; background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(255, 215, 0, 0.3);">
		<strong>${matchType}:</strong> ${match.winner} ${t.tournament.tournament_results.beats} ${match.player1 === match.winner ? match.player2 : match.player1}
		${match.score ? ` (${match.score.player1}-${match.score.player2})` : ''}
		</div>
	`;
	}
});

modalContent.innerHTML = `
	<h1 style="color: #ffff00; margin-bottom: 20px;">${t.tournament.tournament_results.tournament_chapion}</h1>
	<h2 style="color: #ffff00; margin-bottom: 20px; font-size: 1.5rem;">${winner}</h2>
	<div style="margin: 20px 0;">
	<h3 style="color: #00ff88; margin-bottom: 15px;">${t.tournament.tournament_results.summary}</h3>
	${matchesSummary}
	</div>
	<div style="margin: 20px 0;">
	<button id="new-tournament-btn" class="arcade-button" style="margin: 5px;">${t.tournament.tournament_results.new_tournament_btn}</button>
	<button id="back-home-btn" class="arcade-button" style="margin: 5px;">${t.tournament.tournament_results.home_menu_btn}</button>
	</div>
`;

modal.appendChild(modalContent);
document.body.appendChild(modal);

// Gérer les clics sur les boutons
document.getElementById('new-tournament-btn')?.addEventListener('click', () => {
	// Redémarrer un nouveau tournoi
	tournamentState.reset();
	localStorage.removeItem('tournamentCurrentMatch');
	localStorage.setItem('gameMode', 'tournament');
	sessionStorage.setItem('newTournamentRequested', 'true');
	document.body.removeChild(modal);

	// Déclencher le restart du jeu qui va détecter le mode tournoi
	const restartEvent = new CustomEvent('restartGame');
	window.dispatchEvent(restartEvent);
});

document.getElementById('back-home-btn')?.addEventListener('click', () => {
		// Nettoyer et retourner au menu principal
		tournamentState.reset();
		localStorage.removeItem('tournamentCurrentMatch');
		localStorage.setItem('gameMode', '');
		document.body.removeChild(modal);
		window.location.href = '/';
	});
}

function getMatchTitle(matchId: string): string {
	const t = TRANSLATIONS[getSelectedLanguage()];
	switch (matchId) {
		case 'semi1': return `🥊 ${t.tournament.tournament_results.match_types.semi_final_one}`;
		case 'semi2': return `🥊 ${t.tournament.tournament_results.match_types.semi_final_two}`;
		case 'final': return `🏆 ${t.tournament.tournament_results.match_types.final.toUpperCase()}`;
		default: return '🥊 Match';
	}
}

function startNextTournamentMatch(match: any) {
	// Sauvegarder les infos du match actuel
	localStorage.setItem('tournamentCurrentMatch', JSON.stringify(match));
	localStorage.setItem('gameMode', 'tournament');

	// Déclencher le restart du jeu qui va détecter le mode tournoi
	const restartEvent = new CustomEvent('restartGame');
	window.dispatchEvent(restartEvent);
}
