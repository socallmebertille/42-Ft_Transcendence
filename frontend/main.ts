// import '@babylonjs/loaders'

import './src/styles/main.css'
import { setupRouter } from './src/router/index'
import { renderHome } from './src/features/home/views/HomeView'
import { renderHeader, setupHeader  } from './src/features/layout/Header'
import { renderGame } from '@/features/game/views/GameView'
// import { isLoggedIn, getUserInfo } from './src/views/auth/LoginView'

const app = document.getElementById('app')
if (app) {
	app.innerHTML = `
		${renderHeader()}
		<main id="page-content"></main>
	`
	setupHeader()
}
setupRouter()
