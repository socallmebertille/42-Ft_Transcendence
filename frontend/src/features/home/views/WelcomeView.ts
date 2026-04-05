import '../../../styles/views/Home.css'
import { renderLoginForm, setupLoginFormButtons } from '@/features/auth/views/LoginView'
import { renderRegisterForm, setupRegisterFormButtons } from '@/features/auth/views/RegisterView'
import { HomeAnimation } from '../views/WelcomeAnimation'
import { getSelectedLanguage, TRANSLATIONS } from '@/features/translations/translations'

interface WelcomeViewOptions {
	onLogin?: () => void
	onRegister?: () => void
}

export function renderWelcomeView(options: WelcomeViewOptions = {}) {
	const { onLogin, onRegister } = options

	const html = `
		<div class="page-wrapper center-content">
		<canvas id="welcome-bg-canvas" class="welcome-bg-canvas"></canvas>
			<div class="welcome-menu">
				<div class="welcome-content">
					<h1 class="game-title">${TRANSLATIONS[getSelectedLanguage()].home.game_title}</h1>
					<div class="action-buttons">
						<span class="btn" id="welcome-login-btn">${TRANSLATIONS[getSelectedLanguage()].main_auth_menu.login_btn}</span>
						<span class="btn" id="welcome-register-btn">${TRANSLATIONS[getSelectedLanguage()].main_auth_menu.signup_btn}</span>
					</div>
				</div>
			</div>
		</div>
	`

const page = document.getElementById('page-content')

	if (page) {
		page.innerHTML = html
	let animation: HomeAnimation | undefined

	if (page) {
		page.innerHTML = html

		const canvas = document.getElementById('welcome-bg-canvas') as HTMLCanvasElement
		if (canvas) {
			animation = new HomeAnimation(canvas)
			animation.start()
		}

		// Listeners
		const content = document.getElementById('page-content')
		document.getElementById('welcome-login-btn')?.addEventListener('click', () => {
			if (content) {
				if (animation) animation.stop()
				content.innerHTML = renderLoginForm()
				setupLoginFormButtons()
			}
		})
		document.getElementById('welcome-register-btn')?.addEventListener('click', () => {
			if (content) {
				if (animation) animation.stop()
				content.innerHTML = renderRegisterForm()
				setupRegisterFormButtons()
			}
		})
	}
	} else {
		// console.error('#page-content not found in index.html')
	}
}
