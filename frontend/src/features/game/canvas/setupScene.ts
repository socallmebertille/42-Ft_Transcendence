import '@babylonjs/loaders/glTF'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { SceneLoader } from '@babylonjs/core/Loading/sceneLoader'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { ParticleSystem } from '@babylonjs/core/Particles/particleSystem'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
// Import séparé pour GridMaterial pour éviter les conflits
import { GridMaterial } from '@babylonjs/materials/grid'
import { Plane } from '@babylonjs/core/Maths/math.plane'
import { MirrorTexture } from '@babylonjs/core/Materials/Textures/mirrorTexture'
import { FresnelParameters } from '@babylonjs/core/Materials/fresnelParameters'

import {
	GAME_WIDTH, GAME_HEIGHT, PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_OFFSET, BALL_RADIUS
} from '../../../shared/gameConstants'

export let arcadeBotMeshPromise: Promise<any> | null = null;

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
			return root;
		}
		return null;
	} catch (error) {
		// console.error(`Erreur lors du chargement de ${filename} :`, error)
		return null;
	}
}

export function setupScene(canvas: HTMLCanvasElement) {
	const engine = new Engine(canvas, true)
	const scene = new Scene(engine)
	scene.clearColor = new Color4(0, 0, 0, 0)

	// Centrage caméra sur le centre logique du terrain
	const camera = new ArcRotateCamera('camera', Math.PI / 2, Math.PI / 4, Math.max(GAME_WIDTH, GAME_HEIGHT) * 1.5, new Vector3(0, 0, 0), scene)
	camera.attachControl(canvas, true)

	camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput")
	camera.lowerBetaLimit = Math.PI / 6
	camera.upperBetaLimit = Math.PI / 2
	camera.lowerRadiusLimit = Math.min(GAME_WIDTH, GAME_HEIGHT) * 0.5
	camera.upperRadiusLimit = Math.max(GAME_WIDTH, GAME_HEIGHT) * 2

	const light = new DirectionalLight('dirLight', new Vector3(-1, -3, -1), scene)
	light.intensity = 1.0

	// Sol
	const floor = MeshBuilder.CreateGround("floor", {
		width: GAME_WIDTH,
		height: GAME_HEIGHT,
	}, scene)
	floor.position.y = -BALL_RADIUS
	// --- Sol dégradé néon (violet vers bleu) ---
	const gradMat = new StandardMaterial("floorGradientMat", scene);
	const gradTexture = new DynamicTexture("floorGradient", {width: 512, height: 512}, scene, false);
	const ctx = gradTexture.getContext();
	const gradient = ctx.createLinearGradient(0, 0, 0, 512);
	gradient.addColorStop(0, "#3a1c71"); // violet
	gradient.addColorStop(0.5, "#ff3c6e"); // rose
	gradient.addColorStop(1, "#007cf0"); // bleu
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, 512, 512);
	gradTexture.update();
	gradMat.diffuseTexture = gradTexture;
	gradMat.emissiveColor = new Color3(0.07, 0.03, 0.13); // néon violet très atténué
	gradMat.alpha = 0.8;
	floor.material = gradMat;

	// --- Effet Glow Neon ---
	const glowLayer = new GlowLayer('glow', scene);
	glowLayer.intensity = 0.1;
	// Glow sur le sol
	glowLayer.addIncludedOnlyMesh(floor as import('@babylonjs/core').Mesh);

	// Ligne de démarcation centrale en pointillés
	const dashCount = 20;
	const dashLength = GAME_HEIGHT / dashCount / 1.5;
	const dashSpacing = GAME_HEIGHT / dashCount;
	const dashWidth = 2;
	const dashHeight = 1;
const centerMat = new StandardMaterial("centerLineMat", scene);
centerMat.emissiveColor = new Color3(0, 0.8, 1); // cyan néon (même couleur que le contour)
centerMat.diffuseColor = new Color3(0.2, 5.9, 1); // cyan pur (même que borderMat)
centerMat.alpha = 0.9;
	for (let i = 0; i < dashCount; i++) {
		const z = -GAME_HEIGHT / 2 + dashSpacing / 2 + i * dashSpacing;
		const dash = MeshBuilder.CreateBox(`centerDash${i}`, {
			width: dashWidth,
			height: dashHeight,
			depth: dashLength,
		}, scene);
		dash.position.set(0, -4, z); // aligné avec le sol
		dash.material = centerMat;
		glowLayer.addIncludedOnlyMesh(dash as import('@babylonjs/core').Mesh);
	}

	// Bordures (murs)
	const borderMat = new StandardMaterial('borderMat', scene)
	borderMat.diffuseColor = new Color3(0.2, 5.9, 1)      // cyan pur
	borderMat.emissiveColor = new Color3(0, 0.8, 1)       // cyan émissif
	borderMat.alpha = 0.9

	const borderThickness = 2, borderHeight = 10

	const borderMeshes: import('@babylonjs/core').Mesh[] = [];
	const createBorder = (name: string, x: number, z: number, width: number, depth: number) => {
		const b = MeshBuilder.CreateBox(name, { width, height: borderHeight, depth }, scene)
		b.position.set(x, 0, z)
		b.material = borderMat
		borderMeshes.push(b as import('@babylonjs/core').Mesh);
		return b
	}
	// Haut (top)
	createBorder('front', 0, (GAME_HEIGHT / 2) + borderThickness / 2, GAME_WIDTH + borderThickness, borderThickness)
	// Bas (bottom)
	createBorder('back', 0, -(GAME_HEIGHT / 2) - borderThickness / 2, GAME_WIDTH + borderThickness, borderThickness)
	// Gauche (left)
	createBorder('left', -(GAME_WIDTH / 2) - borderThickness / 2, 0, borderThickness, GAME_HEIGHT)
	// Droite (right)
	createBorder('right', (GAME_WIDTH / 2) + borderThickness / 2, 0, borderThickness, GAME_HEIGHT)

	// Glow sur les bordures
	borderMeshes.forEach(mesh => glowLayer.addIncludedOnlyMesh(mesh));

	// Calcule taille max du terrain
	const terrainDiagonal = Math.sqrt(GAME_WIDTH * GAME_WIDTH + GAME_HEIGHT * GAME_HEIGHT);

	// Balle (relief sphérique)
	const ball = MeshBuilder.CreateSphere("ball", { diameter: BALL_RADIUS * 2 }, scene)
	ball.position.set(0, 0, 0) // posée sur le sol
	const ballMat = new StandardMaterial("ballMat", scene)
ballMat.emissiveColor = new Color3(1.0, 0.95, 0.0); // jaune vif
ballMat.diffuseColor = new Color3(1.0, 0.95, 0.0); // jaune vif
ballMat.alpha = 1.0;
	ballMat.disableLighting = true;
	ball.material = ballMat;
	// Pas d'effet glow pour une balle nette

	// Raquettes (paddles) positionnées selon la logique du jeu
	const PADDLE_THICKNESS = 10
	const createPaddle = (name: string, x: number) => {
		const paddle = MeshBuilder.CreateBox(name, {
			width: PADDLE_WIDTH,
			height: PADDLE_THICKNESS,
			depth: PADDLE_HEIGHT,
		}, scene)
		paddle.position.set(x, 0, 0) // posé sur le sol
		const mat = new StandardMaterial(`${name}Mat`, scene)
		// Couleur néon harmonisée : vert plus doux pour toutes les raquettes
		mat.emissiveColor = new Color3(0.08, 0.85, 0.32); // vert néon adouci
		mat.diffuseColor = new Color3(0.08, 0.85, 0.32); // vert néon adouci
		mat.alpha = 1.0;
		mat.disableLighting = true;
		paddle.material = mat;
		// Pas d'effet glow pour une raquette nette
		return paddle;
	}

	const paddle1 = createPaddle("paddle1", -(GAME_WIDTH / 2) + PADDLE_OFFSET)
	const paddle2 = createPaddle("paddle2", (GAME_WIDTH / 2) - PADDLE_OFFSET)
	arcadeBotMeshPromise = loadModel(scene, 'bot2.glb', new Vector3(GAME_WIDTH / 2 + 250, 0, 0), new Vector3(100, 100, 100), new Vector3(0, 0, 0));
	const cameraFraming = {
		initialize: () => {}
	};
	cameraFraming.initialize();
	return { engine, scene, ball, paddle1, paddle2, camera }
}
