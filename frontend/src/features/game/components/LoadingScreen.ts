// Système de loading screen global pour masquer le chargement de la scène
import { getSelectedLanguage, TRANSLATIONS } from '../../translations/translations';

let loadingScreen: HTMLElement | null = null;
let loadingProgress = 0;
let currentStep = 0;
let progressSimTimeout: number | null = null;

function getLoadingSteps() {
	const t = TRANSLATIONS[getSelectedLanguage()];
	return [
		t.loading.initializing_engine,
		t.loading.loading_scene,
		t.loading.loading_models,
		t.loading.setting_camera,
		t.loading.preparing_rules,
		t.loading.ready_to_play
	];
}

export const LoadingManager = {
	show() {
		// Nettoyer un éventuel ancien loader résiduel pour éviter tout conflit d'ID
		const oldLoader = document.getElementById('game-loading-screen');
		if (oldLoader && oldLoader.parentNode) oldLoader.parentNode.removeChild(oldLoader);

		// On n'affiche qu'une seule fois
		if (loadingScreen) return;

		loadingScreen = document.createElement('div');
		loadingScreen.id = 'game-loading-screen';

		loadingScreen.innerHTML = `
			<div class="loading-content">
				<div class="loading-bar-container">
					<div class="loading-bar" id="loading-bar"></div>
				</div>
				<div class="loading-text" id="loading-text">${getLoadingSteps()[0]}</div>
				<div class="loading-dots">
					<span>.</span>
					<span>.</span>
					<span>.</span>
				</div>
			</div>
		`;

		// Ajout : bloque le scroll et force le curseur
		document.body.style.overflow = 'hidden';
		document.body.style.cursor = 'wait';

		document.body.appendChild(loadingScreen);
		this.startProgressSimulation();
	},

	hide() {
		if (!loadingScreen) return;

		loadingScreen.classList.add('loading-fadeout');
		setTimeout(() => {
			if (loadingScreen && loadingScreen.parentNode) {
				loadingScreen.parentNode.removeChild(loadingScreen);
			}
			loadingScreen = null;
			loadingProgress = 0;
			currentStep = 0;
			// Ajout : rétablit le scroll et le curseur
			document.body.style.overflow = '';
			document.body.style.cursor = '';
			// Annule la simulation si elle tourne encore
			if (progressSimTimeout) clearTimeout(progressSimTimeout);
			progressSimTimeout = null;
		}, 800);
	},

	updateProgress(progress: number, step?: string) {
		if (!loadingScreen) return;

		loadingProgress = Math.min(100, Math.max(0, progress));

		const loadingBar = document.getElementById('loading-bar');
		const loadingText = document.getElementById('loading-text');

		if (loadingBar) {
			loadingBar.style.width = `${loadingProgress}%`;
		}

		if (step && loadingText) {
			loadingText.textContent = step;
		}
	},

	nextStep(customMessage?: string) {
		const steps = getLoadingSteps();
		if (currentStep < steps.length - 1) {
			currentStep++;
			const progress = (currentStep / (steps.length - 1)) * 100;
			const message = customMessage || steps[currentStep];
			this.updateProgress(progress, message);
		}
	},

	startProgressSimulation() {
		if (progressSimTimeout) clearTimeout(progressSimTimeout);
		const simulate = () => {
			if (!loadingScreen) return;
			// Progression automatique lente pour remplir le temps
			if (loadingProgress < 90) {
				loadingProgress += Math.random() * 2;
				this.updateProgress(loadingProgress);
				// progressSimTimeout = setTimeout(simulate, 100 + Math.random() * 200);
			}
		};
		simulate();
	},

	setComplete() {
		const steps = getLoadingSteps();
		this.updateProgress(100, steps[steps.length - 1]);
		setTimeout(() => {
			this.hide();
		}, 500);
	}
};

// Fonction helper pour attendre que tout soit chargé
export async function waitForSceneReady(
	sceneInitialized: () => boolean,
	modelsLoaded: () => boolean,
	maxWaitTime = 10000
): Promise<void> {
	return new Promise((resolve) => {
		const startTime = Date.now();

		const checkReady = () => {
			const elapsed = Date.now() - startTime;

			// Timeout de sécurité
			if (elapsed > maxWaitTime) {
				// console.warn('Loading timeout - proceeding anyway');
				resolve();
				return;
			}
			if (sceneInitialized() && modelsLoaded()) {
				resolve();
			} else {
				setTimeout(checkReady, 100);
			}
		};

		checkReady();
	});
}
