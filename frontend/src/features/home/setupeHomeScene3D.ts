import '@babylonjs/loaders/glTF'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { SceneLoader } from '@babylonjs/core/Loading/sceneLoader'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { setupCamera } from './canvas/setupCamera'
import { createMirrorFloor } from './canvas/room/createFloor'
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer'
import { createWalls } from './canvas/room/createWalls'
import { createCeiling } from './canvas/room/createCeiling'
import { NeonSign, createClickableTextPlane } from './canvas/Menu';
import { AdvancedDynamicTexture, Button, Control } from "@babylonjs/gui";
import { Animation } from "@babylonjs/core";
import { NeonSign2, createClickableTextPlane2 } from './canvas/Names';
import { getSelectedLanguage, TRANSLATIONS } from '../translations/translations';

async function loadModel(
	scene: Scene,
	filename: string,
	position: Vector3,
	scaling: Vector3,
	rotation: Vector3
) {
	try {
		const result = await SceneLoader.ImportMeshAsync(null, '/assets/models/', filename, scene)
		const meshes = result.meshes
		if (meshes.length > 0) {
			const root = meshes[0]
			root.scaling = scaling
			root.rotation = rotation
			const minY = root.getBoundingInfo().boundingBox.minimum.y * root.scaling.y
			root.position = new Vector3(position.x, -minY + position.y, position.z)
			root.checkCollisions = true
		}
	} catch (error) {
		// console.error(`Erreur lors du chargement de ${filename} :`, error)
	}
}

export function setupHomeScene3D() {
	const element = document.getElementById('render-canvas-home3D')
	if (!(element instanceof HTMLCanvasElement)) throw new Error('Canvas not found or is not a canvas element')
	const canvas = element

	const engine = new Engine(canvas, true)
	const scene = new Scene(engine)
	scene.hoverCursor = 'default';
	scene.collisionsEnabled = true
	scene.clearColor = new Color4(0, 0, 0)

	new HemisphericLight('light', new Vector3(0, 1, 0), scene)

	const glowLayer = new GlowLayer('glow', scene)
	glowLayer.intensity = 0.7
	createMirrorFloor(scene)
	createWalls(scene)
	createCeiling(scene)
	const camera = setupCamera(scene, canvas)
	const cameraStart = {
		alpha: camera.alpha,
		beta: camera.beta,
		radius: camera.radius,
		target: camera.target.clone()
	}
	loadModel(scene, 'arcade_pink_neon.glb', new Vector3(-3.5, 0, 3.5), new Vector3(0.7, 0.7, 0.7), new Vector3(0, -9, 0))
	loadModel(scene, 'pong2.glb', new Vector3(-3, 2.6, 2.9), new Vector3(0.071, 0.071, 0.071), new Vector3(0, -1.3, 0))

	//Menu
	NeonSign(scene)
	createClickableTextPlane(
		scene,
		null,
		TRANSLATIONS[getSelectedLanguage()].main_menu.online_match,
		0.0095,
			new Vector3(0.9, 3.2, 4),
		() => {
			localStorage.setItem('gameMode', 'remote');
			window.history.pushState({}, '', '/game');
			window.dispatchEvent(new PopStateEvent('popstate'));
		}
	);
	createClickableTextPlane(
		scene,
		null,
		TRANSLATIONS[getSelectedLanguage()].main_menu.local_duel,
		0.0095,
			new Vector3(0.9, 2.7, 4.2),
		() => {
			localStorage.setItem('gameMode', 'local');
			window.history.pushState({}, '', '/game');
			window.dispatchEvent(new PopStateEvent('popstate'));
		}
	);
	createClickableTextPlane(
		scene,
		null,
		TRANSLATIONS[getSelectedLanguage()].main_menu.bot_battle,
		0.0095,
			new Vector3(0.9, 2.2, 4.3),
		() => {
			localStorage.setItem('gameMode', 'ai');
			window.history.pushState({}, '', '/game');
			window.dispatchEvent(new PopStateEvent('popstate'));
		}
	);
	createClickableTextPlane(
		scene,
		null,
		TRANSLATIONS[getSelectedLanguage()].main_menu.tournament,
		0.0095,
			new Vector3(0.9, 1.7, 4.5),
		() => {
			// Marquer qu'on veut un nouveau tournoi
			sessionStorage.setItem('newTournamentRequested', 'true');
			localStorage.setItem('gameMode', 'tournament');
			window.history.pushState({}, '', '/game');
			window.dispatchEvent(new PopStateEvent('popstate'));
		}
	);

	// 	//2eme panneau nom equipe
	NeonSign2(scene)
	createClickableTextPlane2(
		scene,
		null,
		"Ismail",
		0.0095,
			new Vector3(0.9, 3.7, -4),
		() => {

		}
	);

	createClickableTextPlane2(
		scene,
		null,
		"Sarah",
		0.0095,
			new Vector3(0.9, 3.1, -4.2),
		() => {

		}
	);
	createClickableTextPlane2(
		scene,
		null,
		"Saif",
		0.0095,
			new Vector3(0.9, 2.5, -4.3),
		() => {

		}
	);
	createClickableTextPlane2(
		scene,
		null,
		"Melina",
		0.0095,
			new Vector3(0.9, 1.9, -4.5),
		() => {
			// window.location.href = 'https://www.linkedin.com/in/melina-motylewski/'
		}
	);

	createClickableTextPlane2(
		scene,
		null,
		"Stann",
		0.0095,
			new Vector3(0.9, 1.3, -4.5),
		() => {

		}
	);

	const gui = AdvancedDynamicTexture.CreateFullscreenUI("UI");
	const planetBtn = Button.CreateImageOnlyButton("resetCamBtn", "/assets/img/resetCam.png");
	planetBtn.width = "150px";
	planetBtn.height = "150px";
	planetBtn.thickness = 0;
	planetBtn.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
	planetBtn.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
	planetBtn.left = "-130px";
	planetBtn.top = "130px";

	planetBtn.onPointerUpObservable.add(() => {
		const fps = 60;
		const duration = 40;
		const makeAnim = (
			property: string,
			from: number,
			to: number
		): Animation => {
			const anim: Animation = new Animation(
				`anim${property}`,
				property,
				fps,
				Animation.ANIMATIONTYPE_FLOAT,
				Animation.ANIMATIONLOOPMODE_CONSTANT
			);
			anim.setKeys([
				{ frame: 0, value: from },
				{ frame: duration, value: to }
			]);
			return anim;
		};
		const anims = [
			makeAnim("alpha", camera.alpha, cameraStart.alpha),
			makeAnim("beta", camera.beta, cameraStart.beta),
			makeAnim("radius", camera.radius, cameraStart.radius)
		];
		camera.animations = anims;
		scene.beginAnimation(camera, 0, duration, false);
	});

	planetBtn.onPointerEnterObservable.add(() => {
		const renderingCanvas = scene.getEngine().getRenderingCanvas();
		if (renderingCanvas) {
			renderingCanvas.style.cursor = 'pointer';
		}
	});
	planetBtn.onPointerOutObservable.add(() => {
		const renderingCanvas = scene.getEngine().getRenderingCanvas();
		if (renderingCanvas) {
			renderingCanvas.style.cursor = 'default';
		}
	});

	gui.addControl(planetBtn);
	engine.runRenderLoop(() => scene.render())
	window.addEventListener('resize', () => engine.resize())
}
