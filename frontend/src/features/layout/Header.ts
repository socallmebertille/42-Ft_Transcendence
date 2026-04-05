import "../../styles/components/Header.css";
import { fetchCurrentUser } from "@/features/auth/utils/auth";
import { getSelectedLanguage,TRANSLATIONS } from "@/features/translations/translations";
import { gameState } from '@/features/game/state/gameState'
import { leaveGame } from '@/services/gameService'
import { socketWS } from '@/features/game/net/socket'
import { cleanupPreviousGame } from '@/features/game/setupGame'

export function renderHeader(): string {
return `
		<header class="header header-default">
		<div class="header-content">
			<div class="header-brand">
				<a href="/" class="brand-link" id="logo-link" style="cursor: pointer;">
					<img src="/assets/img/logo1.png" alt="Logo-Transcendence" class="brand-logo" />
				</a>
			</div>
			<nav class="main-nav" id="main-nav">
			</nav>
			<div class="header-actions" id="header-actions">
				<div class="language-selector">
					<button id="language-btn" class="language-button">
						<span id="current-language">EN</span>
						<span class="dropdown-arrow">⏷</span>
					</button>
					<div class="language-dropdown" id="language-dropdown" style="display: none;">
						<button class="language-item" data-lang="en">English</button>
						<button class="language-item" data-lang="fr">Français</button>
						<button class="language-item" data-lang="es">Español</button>
						<button class="language-item" data-lang="pt">Português</button>
						<button class="language-item" data-lang="qc">Québécois</button>
					</div>
				</div>
			</div>
		</div>
	</header>
	`;
}

export function setupHeader() {
	let isUserMenuOpen = true;
	let isLanguageMenuOpen = false;
	const $ = (id: string) => document.getElementById(id)!;

	const isLoggedIn = (): boolean => {
		return !!localStorage.getItem("token");
	};

	// Initialize current language display
	const currentLang = getSelectedLanguage();
	const langDisplayMap: Record<string, string> = {
		en: "EN",
		fr: "FR",
		es: "ES",
		pt: "PT",
		qc: "QC",
	};
	const getUsername = async (): Promise<string> => {
		const user = await fetchCurrentUser();
		return user?.pseudo || TRANSLATIONS[getSelectedLanguage()].game.default_player_name;
	};

	function renderMenus() {
		const mainNav = $("main-nav");
		mainNav.innerHTML = isLoggedIn()
		? `
				<h1 class="game-title neon-title"><span data-text="TEAM PONG">TEAM PONG</span></h1>
				`
		: `
				<h1 class="game-title">${TRANSLATIONS[getSelectedLanguage()].home.welcome}</h1>
				`;

	const actions = $("header-actions");
	actions.innerHTML = `
			<div class="language-selector">
				<button id="language-btn" class="language-button">
					<span id="current-language">${langDisplayMap[currentLang] || "EN"}</span>
					<span class="dropdown-arrow">⏷</span>
				</button>
				<div class="language-dropdown" id="language-dropdown" style="display: none;">
					<button class="language-item" data-lang="en">${TRANSLATIONS['en'].languages.english}</button>
					<button class="language-item" data-lang="fr">${TRANSLATIONS['fr'].languages.french}</button>
					<button class="language-item" data-lang="es">${TRANSLATIONS['es'].languages.spanish}</button>
					<button class="language-item" data-lang="pt">${TRANSLATIONS['pt'].languages.portuguese}</button>
					<button class="language-item" data-lang="qc">${TRANSLATIONS['qc'].languages.quebecois}</button>
				</div>
			</div>
			${
		isLoggedIn()
		? `
				<div class="user-menu" id="user-menu">
					<button id="user-button" class="user-button">${TRANSLATIONS[getSelectedLanguage()].game_ui.loading_user}</button>
					<div class="dropdown-menu" id="dropdown-menu" style="display: none;">
						<a href="/user" class="dropdown-item" data-link>${
			TRANSLATIONS[getSelectedLanguage()].user.my_account
			}</a>
						<a href="/contact" class="dropdown-item" data-link>Contacts</a>
						<button id="logout-btn" class="dropdown-item logout">${
			TRANSLATIONS[getSelectedLanguage()].user.disconnect
			}</button>
					</div>
				</div>
			`
		: ``
	}
		`;
	if (isLoggedIn()) {
		getUsername().then((pseudo) => {
			const btn = document.getElementById("user-button");
			if (btn) btn.textContent = `${pseudo} ⏷`;
		});
	}
	}

	function addEvents() {
		// Language selector events
		$("language-btn")?.addEventListener("click", () => {
		isLanguageMenuOpen = !isLanguageMenuOpen;
		$("language-dropdown").style.display = isLanguageMenuOpen
			? "block"
			: "none";
		});

	// Language selection events
	document.querySelectorAll(".language-item").forEach((item) => {
	item.addEventListener("click", (e) => {
		const target = e.target as HTMLElement;
		const selectedLang = target.getAttribute("data-lang");
		if (selectedLang) {
			localStorage.setItem("lang", selectedLang);
			$("current-language").textContent =
				langDisplayMap[selectedLang] || "EN";
			$("language-dropdown").style.display = "none";
			isLanguageMenuOpen = false;
			// Reload page to apply new language
			location.reload();
		}
		});
	});

	// User menu events
	$("logout-btn")?.addEventListener("click", () => {
	// Cleanup any active game before logout
	if (gameState.gameId) {
		
		leaveGame(gameState.gameId, gameState.playerId).catch(error => {
			// console.warn('⚠️ Leave game failed during logout:', error);
		});
		
		try {
			socketWS.disconnect();
		} catch (error) {
			// console.warn('Failed to disconnect WebSocket during logout:', error);
		}
		
		cleanupPreviousGame();
		gameState.reset();
	}

	localStorage.removeItem("token");

	if (globalThis.onlineSocket) {
		globalThis.onlineSocket.close();
		globalThis.onlineSocket = undefined;
	}

	history.pushState({}, "", "/home");
	import("@/router/index").then((module) => module.renderRoute("/home"));

	renderMenus();
	addEvents();
	});
	// Toggle du menu utilisateur
	$("user-button")?.addEventListener("click", () => {
	const menu = $("dropdown-menu");
	if (menu.style.display === "none") {
		menu.style.display = "block";
	} else {
		menu.style.display = "none";
	}
	});

	// Close dropdowns when clicking outside
	document.addEventListener("click", (e) => {
		const target = e.target as HTMLElement;
		if (!target.closest(".language-selector")) {
			$("language-dropdown").style.display = "none";
			isLanguageMenuOpen = false;
		}
		if (!target.closest(".user-menu")) {
			const dropdownMenu = $("dropdown-menu");
			if (dropdownMenu) {
			dropdownMenu.style.display = "none";
			isUserMenuOpen = false;
			}
		}
		const menu = $("dropdown-menu");
		const button = $("user-button");

		if (menu && button && !menu.contains(target) && target !== button) {
			menu.style.display = "none";
		}
	});
	}
	renderMenus();
	addEvents();

	const logo = document.getElementById('logo-link');
	if (logo) {
		logo.addEventListener('click', async (e) => {
		if (!gameState.gameId) return;
		e.preventDefault();
		const timeout = (ms: number) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
		const leave = (async () => {
			try { await leaveGame(gameState.gameId, gameState.playerId); } catch {}
		})();

		try { await Promise.race([leave, timeout(800)]); } catch {
			try {
			const payload = JSON.stringify({ gameId: gameState.gameId, playerId: gameState.playerId, reason: 'logo-click' });
			navigator.sendBeacon('/api/games/leave-beacon', new Blob([payload], { type: 'application/json' }));
			} catch {}
		}

		try { socketWS.disconnect(); } catch {}
		cleanupPreviousGame();
		sessionStorage.setItem('intentionalModeSwitch', 'true');
		gameState.reset();

		// window.location.href = '/';
		// Si tu utilises ton router SPA:
		history.pushState({}, '', '/home');
		(await import('@/router/index')).renderRoute('/home');
		}, { once: false });
	}
}

