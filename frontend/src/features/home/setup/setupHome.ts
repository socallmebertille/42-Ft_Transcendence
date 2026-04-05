import { renderWelcomeView } from '../views/WelcomeView'
import { setupHomeScene3D } from '../setupeHomeScene3D'

let stopAnimation: (() => void) | null = null

export function setupHome() {
	const token = localStorage.getItem('token')

	if (!token) {
		renderWelcomeView({
			onLogin: () => (window.location.href = '/login'),
			onRegister: () => (window.location.href = '/register'),
		})
		return
	}
	setupHomeScene3D()
}
