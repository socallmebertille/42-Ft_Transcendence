import { gameState } from '../state/gameState'
import { GAME_WIDTH, GAME_HEIGHT, PADDLE_OFFSET, PADDLE_HEIGHT, PADDLE_WIDTH, PADDLE_THICKNESS, BORDER_THICKNESS } from '../../../shared/gameConstants'

// Ces valeurs doivent être synchronisées avec setupScene.ts
// Toutes les valeurs physiques sont maintenant centralisées dans gameConstants.ts
import * as BABYLON from 'babylonjs'
import { tournamentState } from '../../tournament/state/tournamentState'
import { showMatchTransition, showTournamentResults } from '../../tournament/components/TournamentTransition'
import { handleEndGameMessage } from '../components/StartRules'

export interface GameObjects {
	ball: BABYLON.Mesh
	paddle1: BABYLON.Mesh
	paddle2: BABYLON.Mesh
}

// Timers pour goal-pop et reset goalSide
const goalPopTimeouts: number[] = [];
let goalSideTimeout: number | null = null;

export function handleGameMessage(
	msg: any,
	gameObjects: { ball: any; paddle1: any; paddle2: any }
) {
	switch (msg.type) {
		case 'game_started':
			gameState.restartGame();
			// Nettoyage des timers au début d'une partie
			goalPopTimeouts.forEach(clearTimeout);
			goalPopTimeouts.length = 0;
			if (goalSideTimeout) {
				clearTimeout(goalSideTimeout);
				goalSideTimeout = null;
			}
			break;

		case 'state_update': {
			const gameUpdate = msg.payload;
			const pauseBtn = document.querySelector('.pause-btn');
			if (pauseBtn) {
				if (gameUpdate.status === 'pause') {
					pauseBtn.textContent = "▶";
					gameState.pauseGame();
				} else {
					pauseBtn.textContent = "⏸";
					gameState.resumeGame();
				}
			}
			if (gameUpdate.players && gameUpdate.players.length >= 2) {
				const leftPlayer = gameUpdate.players[1];
				const rightPlayer = gameUpdate.players[0];
				const scoreSpans = document.querySelectorAll('.score.side > span');
				const plusOnePop = document.querySelectorAll('.goal-pop') as NodeListOf<HTMLDivElement>;
				if (leftPlayer) {
					if (leftPlayer.score > gameState.scoreLeft) gameState.goalSide = 'left';
					if (leftPlayer.score > gameState.scoreLeft && plusOnePop) {
						plusOnePop[0].style.display = 'block';
						const t = setTimeout(() => {
							plusOnePop[0].style.display = 'none';
						}, 500);
						goalPopTimeouts.push(t as unknown as number);
					}
					gameState.scoreLeft = leftPlayer.score;
					scoreSpans[0].textContent = String(gameState.scoreLeft);
				}
				if (rightPlayer) {
					if (rightPlayer.score > gameState.scoreRight) gameState.goalSide = 'right';
					if (rightPlayer.score > gameState.scoreRight && plusOnePop) {
						plusOnePop[1].style.display = 'block';
						const t = setTimeout(() => {
							plusOnePop[1].style.display = 'none';
						}, 500);
						goalPopTimeouts.push(t as unknown as number);
					}
					gameState.scoreRight = rightPlayer.score;
					scoreSpans[1].textContent = String(gameState.scoreRight);
				}
			}
			if (gameState.goalSide) { // Reset goal indicator after 500ms
				if (goalSideTimeout) clearTimeout(goalSideTimeout);
				goalSideTimeout = setTimeout(() => {
					gameState.goalSide = null;
					goalSideTimeout = null;
				}, 500) as unknown as number;
			}
			if (gameObjects.ball) {
				// Conversion cohérente avec le backend
				// On place le centre du terrain en (0,0) Babylon, X = horizontal, Z = vertical
				// Correction visuelle avancée : prend en compte l'épaisseur des murs
				let targetX = gameUpdate.ball.x - GAME_WIDTH / 2;
				let targetZ = gameUpdate.ball.y - GAME_HEIGHT / 2;
				const lerpFactor = 0.3;

				// Interpolation plus douce, et correction si trop d'écart
				// Si la balle est très proche du contact, on place instantanément
				if (Math.abs(gameObjects.ball.position.x - targetX) < 1) {
					gameObjects.ball.position.x = targetX;
				} else if (Math.abs(gameObjects.ball.position.x - targetX) > 2) {
					gameObjects.ball.position.x = targetX;
				} else {
					gameObjects.ball.position.x += (targetX - gameObjects.ball.position.x) * lerpFactor;
				}
				if (Math.abs(gameObjects.ball.position.z - targetZ) < 1) {
					gameObjects.ball.position.z = targetZ;
				} else if (Math.abs(gameObjects.ball.position.z - targetZ) > 2) {
					gameObjects.ball.position.z = targetZ;
				} else {
					gameObjects.ball.position.z += (targetZ - gameObjects.ball.position.z) * lerpFactor;
				}
				gameObjects.ball.position.y = 0;
			}
			if (gameUpdate.paddles && gameUpdate.paddles.length >= 2) {
				const lerpFactor = 0.3;
				gameUpdate.paddles.forEach((paddle: any) => {
					// Conversion cohérente avec le backend
					// Correction: backend paddle.y = top edge, Babylon expects center, so add PADDLE_HEIGHT/2
					const targetZ = (paddle.y + (typeof PADDLE_HEIGHT !== 'undefined' ? PADDLE_HEIGHT : 80) / 2) - GAME_HEIGHT / 2;
					// On distingue paddle gauche/droit par leur x (offset)
					if (paddle.x <= PADDLE_OFFSET + 1) { // Paddle gauche
						if (Math.abs(gameObjects.paddle1.position.z - targetZ) > 2) {
							gameObjects.paddle1.position.z = targetZ;
						} else {
							gameObjects.paddle1.position.z += (targetZ - gameObjects.paddle1.position.z) * lerpFactor;
						}
					} else { // Paddle droit
						if (Math.abs(gameObjects.paddle2.position.z - targetZ) > 2) {
							gameObjects.paddle2.position.z = targetZ;
						} else {
							gameObjects.paddle2.position.z += (targetZ - gameObjects.paddle2.position.z) * lerpFactor;
						}
					}
				});
			}
			break;
		}

		case 'game_over':
			console.log('🎮 Game over');
			gameState.gameStarted = false;
			// Nettoyage des timers à la fin de la partie
			goalPopTimeouts.forEach(clearTimeout);
			goalPopTimeouts.length = 0;
			if (goalSideTimeout) {
				clearTimeout(goalSideTimeout);
				goalSideTimeout = null;
			}
			if (gameState.mode === 'tournament') {
				handleTournamentGameOver(msg.payload);
			} else {
				handleEndGameMessage(msg, gameState.playerId);
			}
			break;

		default:
			break;
	}
}

function handleTournamentGameOver(gameData: any) {
	console.log('🏆 Fin de match de tournoi:', gameData);
	
	const currentMatchData = localStorage.getItem('tournamentCurrentMatch');
	if (!currentMatchData) {
		// console.error('Aucune donnée de match de tournoi trouvée');
		return;
	}
	
	try {
		const currentMatch = JSON.parse(currentMatchData);
		
		// Déterminer le gagnant basé sur les scores
		let winner = '';
		const scores = { player1: 0, player2: 0 };
		
		if (gameData.players && gameData.players.length >= 2) {
			// Les joueurs sont dans l'ordre [right, left] comme dans le code existant
			const rightPlayer = gameData.players[0];
			const leftPlayer = gameData.players[1];
			
			scores.player1 = leftPlayer.score;
			scores.player2 = rightPlayer.score;
			
			winner = leftPlayer.score > rightPlayer.score ? currentMatch.player1 : currentMatch.player2;
		} else if (gameData.winner) {
			// Fallback si winner est directement fourni
			winner = gameData.winner === 'left' ? currentMatch.player1 : currentMatch.player2;
		}
			
		// Enregistrer le résultat du match
		tournamentState.completeCurrentMatch(winner, scores);
		
		// Vérifier s'il y a un prochain match
		const nextMatch = tournamentState.getNextMatch();
		
		if (nextMatch) {
			// Il y a encore des matchs à jouer
			setTimeout(() => {
				showMatchTransition(nextMatch, { ...currentMatch, winner, score: scores });
			}, 2000); // Attendre 2 secondes avant de montrer la transition
		} else {
			// Tournoi terminé
			setTimeout(() => {
				showTournamentResults();
			}, 3000); // Attendre 3 secondes avant de montrer les résultats
		}
		
	} catch (e) {
		// console.error('Erreur lors du traitement de la fin de match de tournoi:', e);
	}
}

// function handleRegularGameOver(gameData: any) {
// 	console.log('🎮 Fin de partie normale:', gameData);
// 	// Pour les modes local, ai, remote - comportement existant
// 	// Ici on peut ajouter la logique de fin de partie normale si nécessaire
// }