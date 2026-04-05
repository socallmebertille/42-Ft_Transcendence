import { tournamentState } from '../state/tournamentState';
import { setupGame } from '../../game/setupGame';
import { getSelectedLanguage, TRANSLATIONS } from '../../translations/translations';

export function createTournamentSetup(): HTMLElement {

// Créer l'overlay avec injection HTML
const overlay = document.createElement('div');
overlay.className = 'tournament-overlay';
overlay.style.position = 'fixed';
overlay.style.top = '0';
overlay.style.left = '0';
overlay.style.width = '100vw';
overlay.style.height = '100vh';
overlay.style.display = 'flex';
overlay.style.justifyContent = 'center';
overlay.style.alignItems = 'center';
overlay.style.zIndex = '10000';
overlay.style.background = 'rgba(10, 20, 40, 0.55)';

const t = TRANSLATIONS[getSelectedLanguage()];
overlay.innerHTML = `
<div class="pause-menu-tournament tournament-setup-gradient" id="tournament-setup">
<p class="pause-title-rules">${t.game_ui.welcome_tournament}</p>

<div class="start-rules-tournament">
	<ul class="tournament-rules-list">
	<li><span>${t.game_ui.unique_player_name}</span></li>
	<li><span>${t.game_ui.single_elimination}</span></li>
	<li><span class="good-luck">${t.game_ui.good_luck}</span></li>
	</ul>
</div>

<p class="pause-title">${t.tournament_setup.enter_names}</p>
<form class="tournament-form game-id-container" id="tournamentForm">
	<input type="text" class="tournament-input" placeholder="${t.tournament_setup.player_1}" id="player1" required maxlength="12">
	<input type="text" class="tournament-input" placeholder="${t.tournament_setup.player_2}" id="player2" required maxlength="12">
	<input type="text" class="tournament-input" placeholder="${t.tournament_setup.player_3}" id="player3" required maxlength="12">
	<input type="text" class="tournament-input" placeholder="${t.tournament_setup.player_4}" id="player4" required maxlength="12">
</form>

<div class="tournament-btns">
	<button type="button" class="arcade-button-start-tournament small" id="startBtn">${t.tournament_setup.start_tournament}</button>
	<button type="button" class="arcade-button-quit-tournament small" id="quitBtn">${t.tournament_setup.quit}</button>
</div>

<div class="tournament-error" id="errorMessage"></div>
</div>
`

// Récupérer les éléments après injection
const form = overlay.querySelector('#tournamentForm') as HTMLFormElement;
const player1Input = overlay.querySelector('#player1') as HTMLInputElement;
const player2Input = overlay.querySelector('#player2') as HTMLInputElement;
const player3Input = overlay.querySelector('#player3') as HTMLInputElement;
const player4Input = overlay.querySelector('#player4') as HTMLInputElement;
const startBtn = overlay.querySelector('#startBtn') as HTMLButtonElement;
const quitBtn = overlay.querySelector('#quitBtn') as HTMLButtonElement;
const errorMessage = overlay.querySelector('#errorMessage') as HTMLElement;

// Fonction de validation
function validateInputs(): boolean {
	const inputs = [player1Input, player2Input, player3Input, player4Input];
	const aliases = inputs.map(input => input.value.trim());

	// Vérifier que tous les champs sont remplis
	if (aliases.some(alias => alias === '')) {
	showError(TRANSLATIONS[getSelectedLanguage()].tournament_setup.all_players_name);
	return false;
	}

	// Vérifier l'unicité des alias
	const uniqueAliases = new Set(aliases.map(alias => alias.toLowerCase()));
	if (uniqueAliases.size !== 4) {
	showError(TRANSLATIONS[getSelectedLanguage()].tournament_setup.unique_names);
	return false;
	}
	return true;
}

// Fonction d'affichage d'erreur
function showError(message: string) {
	errorMessage.textContent = message;
	errorMessage.style.display = 'block';
	setTimeout(() => {
	errorMessage.style.display = 'none';
	}, 3000);
}

function handleStartTournament() {
	if (!validateInputs()) return;
	const aliases = [
		player1Input.value.trim(),
		player2Input.value.trim(),
		player3Input.value.trim(),
		player4Input.value.trim()
	];
	try {
		// Initialiser le tournoi
		tournamentState.initializeTournament(aliases);

		// Récupérer le premier match
		const firstMatch = tournamentState.getCurrentMatch();
		if (!firstMatch) {
			showError(TRANSLATIONS[getSelectedLanguage()].tournament_setup.no_match_found);
			return;
		}
		localStorage.setItem('tournamentCurrentMatch', JSON.stringify(firstMatch));
		overlay.remove();
		setTimeout(() => {
			setupGame('tournament'); // ou setupGame(''), ça ne change rien
		}, 100);
	} catch (error) {
		// console.error('❌ Erreur lors de l\'initialisation du tournoi:', error);
		showError(TRANSLATIONS[getSelectedLanguage()].tournament_setup.error_starting);
	}
}

// Gestionnaire pour le bouton Cancel
function handleCancel() {
		overlay.remove();
		window.location.href = '/';
	}

	// Event listeners
	startBtn.addEventListener('click', handleStartTournament);
	quitBtn.addEventListener('click', handleCancel);

	// Permettre la validation avec Enter sur les inputs
	[player1Input, player2Input, player3Input, player4Input].forEach(input => {
		input.addEventListener('keypress', (e) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			handleStartTournament();
		}
		});
	});

	// Fermer le popup en cliquant sur l'overlay
	overlay.addEventListener('click', (e) => {
		if (e.target === overlay) {
		handleCancel();
		}
	});
	return overlay;
}
