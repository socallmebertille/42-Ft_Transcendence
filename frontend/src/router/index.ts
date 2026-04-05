import { renderHome } from "../features/home/views/HomeView";
import { setupHome } from "../features/home/setup/setupHome";
import { renderNotFound } from "../features/errors/views/404View";
import { renderGame } from "@/features/game/views/GameView";
import { renderUserView, setupUserView } from "@/features/user/views/UserView";
import { setupGame } from "../features/game/setupGame";
import {
  renderContactView,
  setupContactView,
} from "@/features/user/views/ContactView";
import {
  fetchCurrentUser,
  setupOnlineSocket,
} from "@/features/auth/utils/auth";
import { renderLoginForm } from "@/features/auth/views/LoginView";
import { renderRegisterForm } from "@/features/auth/views/RegisterView";
import { setupLoginFormButtons } from "@/features/auth/views/LoginView";
import { setupRegisterFormButtons } from "@/features/auth/views/RegisterView";
import { renderWelcomeView } from "@/features/home/views/WelcomeView";
import { gameState } from "@/features/game/state/gameState";
import { leaveGame } from "@/services/gameService";
import { socketWS } from "@/features/game/net/socket";
import { cleanupPreviousGame } from "@/features/game/setupGame";
import { api } from "@/services/api";

// Fonction pour setup le jeu selon la route
export function setupGameFromRoute(mode?: "local" | "ai" | "remote") {
  if (mode) localStorage.setItem("gameMode", mode);
  setupGame("");
}

const routes: Record<string, () => string> = {
  "/": renderHome,
  "/home": () => {
    renderWelcomeView();
    return "";
  },
  "/game": renderGame,
  "/game/local": renderGame,
  "/game/ai": renderGame,
  "/game/remote": renderGame,
  "/user": renderUserView,
  "/contact": renderContactView,
  "/login": renderLoginForm,
  "/register": renderRegisterForm,
};

// Store cleanup functions
let currentCleanup: (() => void) | null = null;

const setupByRoute: Record<string, () => void | Promise<void | (() => void)> | (() => void)> = {
  "/": setupHome,
  "/home": () => renderWelcomeView(),
  "/game": () => setupGameFromRoute(),
  "/game/local": () => setupGameFromRoute("local"),
  "/game/ai": () => setupGameFromRoute("ai"),
  "/game/remote": () => setupGameFromRoute("remote"),
  "/user": setupUserView,
  "/contact": setupContactView,
  "/login": setupLoginFormButtons,
  "/register": setupRegisterFormButtons,
};

// ROUTES protégées (toutes sauf login et register)
const unprotectedRoutes = ["/login", "/register", "/home"];

// Middleware d'auth
async function authGuard(path: string): Promise<boolean> {
  const user = await fetchCurrentUser();

  if (user && unprotectedRoutes.includes(path)) {
    history.replaceState({}, "", "/");
    await renderRoute("/");
    return false;
  }

  if (!user && !unprotectedRoutes.includes(path)) {
    history.pushState({}, "", "/home");
    await renderRoute("/home");
    return false;
  }

  return true;
}

// Cleanup game before route change
function cleanupGameBeforeRouteChange(path: string) {
  // Don't cleanup if we're staying in game routes
  if (path.startsWith('/game') || !gameState.gameId) return;
  
  
  const gameId = gameState.gameId;
  const playerId = gameState.playerId;
  
  // Use the updated leaveGame function that prioritizes sendBeacon
  leaveGame(gameId, playerId).catch(error => {
    // console.warn('⚠️ Leave game failed during navigation:', error);
  });
  
  try {
    socketWS.disconnect();
  } catch (error) {
    // console.warn('Failed to disconnect WebSocket:', error);
  }
  
  cleanupPreviousGame();
  gameState.reset();
}

// Routeur
export async function renderRoute(path: string) {
  const allowed = await authGuard(path);
  if (!allowed) return;

  // Cleanup game before changing routes
  cleanupGameBeforeRouteChange(path);

  // Call cleanup function from previous route if it exists
  if (currentCleanup) {
    currentCleanup();
    currentCleanup = null;
  }

  const view = routes[path] || renderNotFound;
  const pageContent = document.getElementById("page-content");

  if (pageContent) {
    pageContent.innerHTML = view();
    const setup = setupByRoute[path];
    if (setup) {
      setTimeout(async () => {
        try {
          const result = setup();
          // Store cleanup function if setup returns one
          if (typeof result === 'function') {
            currentCleanup = result;
          } else if (result && typeof result === 'object' && 'then' in result) {
            // Handle async setup functions
            const asyncResult = await result;
            if (typeof asyncResult === 'function') {
              currentCleanup = asyncResult;
            }
          }
        } catch (error) {
          console.error('Error in route setup:', error);
        }
      }, 10);
    }
  }

  setupLinks();
}

// Liens SPA
function setupLinks() {
  document.querySelectorAll("a[data-link]")?.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const href = (e.currentTarget as HTMLAnchorElement).getAttribute("href")!;
      history.pushState({}, "", href);
      renderRoute(href);
    });
  });
}

// Initialisation
export async function setupRouter() {
  const user = await fetchCurrentUser();
  if (user) setupOnlineSocket();

  window.addEventListener("popstate", () => {
    renderRoute(location.pathname);
  });

  renderRoute(location.pathname);
}
