import { Vector3 } from 'babylonjs'

let camera: any = null
let ball: any = null
let paddle1: any = null
let paddle2: any = null

let isAutoFramingEnabled = true
let framingPadding = 1.5

export const cameraFraming = {
	initialize(_camera: any, _scene: any, _ball: any, _paddle1: any, _paddle2: any) {
		camera = _camera
		ball = _ball
		paddle1 = _paddle1
		paddle2 = _paddle2
	},

	updateCamera() {
		if (isAutoFramingEnabled) {
			this.frameGame(true)
		}
	},

	frameGame(smooth = true) {
		if (!camera || !isAutoFramingEnabled) return

		const bounds = this.calculateBounds()
		if (!bounds) return

		const size = bounds.max.subtract(bounds.min)
		const maxSize = Math.max(size.x, size.z)
		const distance = maxSize * 1.8
		const target = bounds.center.clone()

		smooth
			? this.smoothTransition(target, distance)
			: this.setCamera(target, distance)
	},

	calculateBounds() {
		if (!ball || !paddle1 || !paddle2) return null

		const positions = [ball.position, paddle1.position, paddle2.position]
		const fieldBounds = [
			new Vector3(-5.5, 0, -5.5),
			new Vector3(5.5, 0, 5.5)
		]

		const all = [...positions, ...fieldBounds]
		let minX = Infinity, maxX = -Infinity
		let minY = Infinity, maxY = -Infinity
		let minZ = Infinity, maxZ = -Infinity

		for (const pos of all) {
			minX = Math.min(minX, pos.x)
			maxX = Math.max(maxX, pos.x)
			minY = Math.min(minY, pos.y)
			maxY = Math.max(maxY, pos.y)
			minZ = Math.min(minZ, pos.z)
			maxZ = Math.max(maxZ, pos.z)
		}

		const pad = framingPadding

		return {
			min: new Vector3(minX - pad, minY, minZ - pad),
			max: new Vector3(maxX + pad, maxY + 2, maxZ + pad),
			center: new Vector3((minX + maxX) / 2, (minY + maxY) / 2 + 1, (minZ + maxZ) / 2)
		}
	},

	smoothTransition(target: Vector3, radius: number, duration = 1000) {
		if (!camera) return

		const startTime = Date.now()
		const startTarget = camera.target.clone()
		const startRadius = camera.radius

		const animate = () => {
			const elapsed = Date.now() - startTime
			const t = Math.min(elapsed / duration, 1)
			const ease = 1 - Math.pow(1 - t, 3)

			camera.target = Vector3.Lerp(startTarget, target, ease)
			camera.radius = startRadius + (radius - startRadius) * ease

			if (t < 1) requestAnimationFrame(animate)
		}

		animate()
	},

	setCamera(center: Vector3, distance: number) {
		if (!camera) return
		camera.target = center
		camera.radius = distance
	},

	zoomIn() {
		if (!camera) return;
		this.disableAutoFraming();
		const newRadius = Math.max(camera.radius - 4, 6);
		camera.radius = newRadius;
	},

	zoomOut() {
		if (!camera) return;
		isAutoFramingEnabled = false;
		const oldR = camera.radius;
		camera.radius += 1;
	},

	moveLeft() {
		if (!camera) return
		const t = camera.target.clone()
		t.x = Math.max(t.x - 2, -5)
		this.smoothTransition(t, camera.radius, 400)
	},

	moveRight() {
		if (!camera) return
		const t = camera.target.clone()
		t.x = Math.min(t.x + 2, 4)
		this.smoothTransition(t, camera.radius, 400)
	},

	centerView() {
		this.smoothTransition(new Vector3(0, 1, 0), 16, 500)
	},

	resetToDefaultView() {
		if (!camera) return
		camera.alpha = Math.PI / 2
		camera.beta = Math.PI / 4
		this.centerView()
	},

	enableAutoFraming() {
		isAutoFramingEnabled = true
	},

	disableAutoFraming() {
		isAutoFramingEnabled = false
	},

	manualCameraControl(deltaAlpha: number, deltaBeta: number) {
		if (!camera) return
			camera.alpha += deltaAlpha
			camera.beta = Math.max(
			Math.PI / 6,  // 30 degrés minimum
			Math.min(
				Math.PI / 2,  // 90 degrés maximum
				camera.beta + deltaBeta
			)
		)
	},

	setFramingPadding(value: number) {
		framingPadding = value
	},

	get isAutoFramingEnabled() {
		return isAutoFramingEnabled
	},

	get framingPadding() {
		return framingPadding
	}
}
