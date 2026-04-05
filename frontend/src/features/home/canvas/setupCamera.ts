// home3d/canvas/setupCamera.ts
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import { AdvancedDynamicTexture, Button, Control } from "@babylonjs/gui";

export function setupCamera(scene: Scene, canvas: HTMLCanvasElement) {
	const camera = new ArcRotateCamera('MainCamera', Math.PI / 2, Math.PI / 2, 10, new Vector3(0, 2.5, 0), scene)

	scene.activeCamera = camera
	camera.setPosition(new Vector3(0, 2.5, -4))
	camera.attachControl(canvas, true)
	camera.lowerRadiusLimit = 2
	camera.upperRadiusLimit = 100
	camera.wheelDeltaPercentage = 0.01
	camera.panningSensibility = 50
	camera.angularSensibilityX = 1000
	camera.angularSensibilityY = 1000
	scene.activeCamera = camera
	camera.panningSensibility = 0;

	return camera;
}
