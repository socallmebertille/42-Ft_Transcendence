import { cameraFraming } from '../canvas/camera'

export class ArcadeController {
	private joystickStick: HTMLElement | null = null
	private joystickBase: HTMLElement | null = null
	private isDragging = false
	private baseRect: DOMRect | null = null
	private centerX = 0
	private centerY = 0
	private maxDistance = 18  // Distance réduite pour le joystick plus petit

	constructor() {
		this.init()
	}

	private init() {
		this.joystickStick = document.getElementById('joystick-stick')
		this.joystickBase = document.querySelector('.joystick-base')

		if (!this.joystickStick || !this.joystickBase) return

		this.setupEventListeners()
		this.updateBaseRect()
	}

	private setupEventListeners() {
		// Boutons + et - pour le zoom
		const zoomInBtn = document.getElementById('zoom-in')
		const zoomOutBtn = document.getElementById('zoom-out')
		// Correction stricte : '-' doit éloigner (zoomOut), '+' doit rapprocher (zoomIn)
		if (zoomInBtn) {
			zoomInBtn.addEventListener('click', () => cameraFraming.zoomIn())
		}
		if (zoomOutBtn) {
			zoomOutBtn.addEventListener('click', () => cameraFraming.zoomOut())
		}
		if (!this.joystickStick || !this.joystickBase) return

		// Mouse events
		this.joystickBase.addEventListener('mousedown', this.handleStart.bind(this))
		document.addEventListener('mousemove', this.handleMove.bind(this))
		document.addEventListener('mouseup', this.handleEnd.bind(this))

		// Touch events pour mobile
		this.joystickBase.addEventListener('touchstart', this.handleStart.bind(this), { passive: false })
		document.addEventListener('touchmove', this.handleMove.bind(this), { passive: false })
		document.addEventListener('touchend', this.handleEnd.bind(this))

		// Resize listener
		window.addEventListener('resize', () => {
			this.updateBaseRect()
		})
	}

	private updateBaseRect() {
		if (!this.joystickBase) return
		this.baseRect = this.joystickBase.getBoundingClientRect()
		this.centerX = this.baseRect.left + this.baseRect.width / 2
		this.centerY = this.baseRect.top + this.baseRect.height / 2
	}

	private handleStart(event: MouseEvent | TouchEvent) {
		event.preventDefault()
		this.isDragging = true
		this.updateBaseRect()

		if (this.joystickBase) {
			this.joystickBase.classList.add('dragging')
		}

		if (this.joystickStick) {
			this.joystickStick.classList.add('dragging')
		}
	}

	private handleMove(event: MouseEvent | TouchEvent) {
		if (!this.isDragging || !this.joystickStick || !this.baseRect) return

		event.preventDefault()

		let clientX: number
		let clientY: number

		if (event instanceof MouseEvent) {
			clientX = event.clientX
			clientY = event.clientY
		} else {
			if (event.touches.length === 0) return
			clientX = event.touches[0].clientX
			clientY = event.touches[0].clientY
		}

		// Calculer la distance depuis le centre
		const deltaX = clientX - this.centerX
		const deltaY = clientY - this.centerY
		const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)

		// Limiter le mouvement dans le cercle
		let x = deltaX
		let y = deltaY

		if (distance > this.maxDistance) {
			const angle = Math.atan2(deltaY, deltaX)
			x = Math.cos(angle) * this.maxDistance
			y = Math.sin(angle) * this.maxDistance
		}

		// Appliquer la position avec effet de rebond et perspective 3D
		const transition = distance > this.maxDistance * 0.8 ? 'transform 0.1s ease-out' : 'transform 0.05s ease'
		this.joystickStick.style.transition = transition

		// Ajouter un effet de profondeur basé sur la position - adapté pour la taille réduite
		const depthZ = Math.min(distance / this.maxDistance * 4, 4)
		this.joystickStick.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) translateZ(${8 + depthZ}px)`

		// Convertir en valeurs de contrôle (-1 à 1)
		const normalizedX = x / this.maxDistance
		const normalizedY = y / this.maxDistance

		// Appliquer les contrôles de caméra avec courbe de sensibilité
		this.applyCameraControls(normalizedX, normalizedY)
	}

	private handleEnd() {
		if (!this.isDragging) return

		this.isDragging = false

		if (this.joystickStick) {
			// Retour au centre avec animation élastique et perspective
			this.joystickStick.style.transition = 'transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55)'
			this.joystickStick.style.transform = 'translate(-50%, -50%) translateZ(8px)'
			this.joystickStick.classList.remove('dragging')
		}

		if (this.joystickBase) {
			this.joystickBase.classList.remove('dragging')
		}

		// Arrêter les mouvements de caméra
		this.applyCameraControls(0, 0)

	}

	private applyCameraControls(x: number, y: number) {
// sanity checks
// @ts-ignore
// console.log('[joystick] cameraFraming?', cameraFraming);
// console.log('[joystick] manualCameraControl type:', typeof (cameraFraming as any)?.manualCameraControl);
// console.log('[cam]', cameraFraming, typeof (cameraFraming as any).manualCameraControl, Object.keys(cameraFraming || {}));


		// Sensibilité avec courbe exponentielle pour plus de contrôle
		const baseSensitivity = 0.015
		const intensity = Math.sqrt(x * x + y * y)
		const dynamicSensitivity = baseSensitivity * (1 + intensity * 0.5)

		if (Math.abs(x) > 0.1 || Math.abs(y) > 0.1) {
			// Appliquer une courbe non-linéaire pour plus de précision au centre
			const smoothX = Math.sign(x) * Math.pow(Math.abs(x), 1.5)
			const smoothY = Math.sign(y) * Math.pow(Math.abs(y), 1.5)

			// Contrôler la caméra avec les valeurs lissées
			// x contrôle la rotation horizontale (alpha)
			// y contrôle la rotation verticale (beta)
			const deltaAlpha = smoothX * dynamicSensitivity
			const deltaBeta = -smoothY * dynamicSensitivity  // Inversé pour que haut = haut

			// Utiliser la nouvelle méthode de contrôle manuel
			cameraFraming.manualCameraControl(deltaAlpha, deltaBeta)
		}
	}

	public destroy() {
		// Nettoyer les event listeners si nécessaire
		if (this.joystickBase) {
			this.joystickBase.removeEventListener('mousedown', this.handleStart.bind(this))
			this.joystickBase.removeEventListener('touchstart', this.handleStart.bind(this))
		}
	}
}

// Instance globale pour pouvoir la contrôler depuis d'autres fichiers
export let arcadeController: ArcadeController | null = null

export function initArcadeController() {
	if (arcadeController) {
		arcadeController.destroy()
	}
	arcadeController = new ArcadeController()
	return arcadeController
}

export function destroyArcadeController() {
	if (arcadeController) {
		arcadeController.destroy()
		arcadeController = null
	}
}
