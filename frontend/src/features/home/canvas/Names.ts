import {
	DynamicTexture,
	StandardMaterial,
	MeshBuilder,
	ActionManager,
	ExecuteCodeAction
} from '@babylonjs/core';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Scene } from '@babylonjs/core/scene';
import { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';



export function NeonSign2(scene: Scene){
	//panneau neon interieur rose
	const neonInterior = new StandardMaterial("neonMat", scene)
	neonInterior.emissiveColor = new Color3(0.9, 0.4, 1)
	neonInterior.disableLighting = true

	const neonLeft = MeshBuilder.CreateBox("neonLineBack", {
		width: 0.05,
		height: 3,
		depth: 0.08
	}, scene)
	neonLeft.position.z = -4.72
	neonLeft.position.y = 2.5
	neonLeft.position._x = -1
	neonLeft.material = neonInterior
	// Ligne néon a droite
	const neonRight = MeshBuilder.CreateBox("neonLineFront", {
		width: 0.05,
		height: 3,
		depth: 0.08
	}, scene)
	neonRight.position.z = -4.72
	neonRight.position.y = 2.5
	neonRight.position._x = 3
	neonRight.material = neonInterior
	// Ligne néon en haut
	const neonTop = MeshBuilder.CreateBox("neonLineFront", {
		width: 4.05,
		height: 0.05,
		depth: 0.08
	}, scene)
	neonTop.position.z = -4.72
	neonTop.position.y = 4
	neonTop.position._x = 1
	neonTop.material = neonInterior
	// Ligne néon en bas
	const neonBack = MeshBuilder.CreateBox("neonLineFront", {
		width: 4.05,
		height: 0.05,
		depth: 0.08
	}, scene)
	neonBack.position.z = -4.72
	neonBack.position.y = 1
	neonBack.position._x = 1
	neonBack.material = neonInterior
/**********************EXTERIEUR EN PLUS************************ */
	//panneau neon exterieur
	const neonExterior = new StandardMaterial("neonMat", scene)
	neonExterior.emissiveColor = new Color3(0.5, 5, 3)
	neonExterior.disableLighting = true

	const neonLeftExt = MeshBuilder.CreateBox("neonLineBack", {
		width: 0.05,
		height: 3.4,
		depth: 0.08
	}, scene)
	neonLeftExt.position.z = -4.72
	neonLeftExt.position.y = 2.5
	neonLeftExt.position._x = -1.2
	neonLeftExt.material = neonExterior

	// Ligne néon a droite
	const neonRightExt = MeshBuilder.CreateBox("neonLineFront", {
		width: 0.05,
		height: 3.4,
		depth: 0.08
	}, scene)
	neonRightExt.position.z = -4.72
	neonRightExt.position.y = 2.5
	neonRightExt.position._x = 3.2
	neonRightExt.material = neonExterior

	// Ligne néon en haut
	const neonTopExt = MeshBuilder.CreateBox("neonLineFront", {
		width: 4.45,
		height: 0.05,
		depth: 0.08
	}, scene)
	neonTopExt.position.z = -4.72
	neonTopExt.position.y = 4.2
	neonTopExt.position._x = 1
	neonTopExt.material = neonExterior

	// Ligne néon en bas
	const neonBackExt = MeshBuilder.CreateBox("neonLineFront", {
		width: 4.45,
		height: 0.05,
		depth: 0.08
	}, scene)
	neonBackExt.position.z = -4.72
	neonBackExt.position.y = 0.8
	neonBackExt.position._x = 1
	neonBackExt.material = neonExterior
}


export function createClickableTextPlane2(
	scene: Scene,
	parent: AbstractMesh | null,
	text: string,
	worldScale: number,
	position: Vector3,
	onClick: () => void
): AbstractMesh {

const font = "24px 'Press Start 2P'";

// mesure du texte
const tmp = document.createElement("canvas");
const tmpCtx = tmp.getContext("2d")!;
tmpCtx.font = font;
const metrics = tmpCtx.measureText(text);
const txtPxW = Math.ceil(metrics.width);
const txtPxH = Math.ceil(
	(metrics.actualBoundingBoxAscent || 24) +
	(metrics.actualBoundingBoxDescent || 0)
);

// texture dynamique
const dt = new DynamicTexture(text, { width: txtPxW, height: txtPxH }, scene, false);
dt.hasAlpha = true;
dt.drawText(
	text,
	0,
	metrics.actualBoundingBoxAscent,
	font,
	"white",
	"transparent",
	true
);

// dimensions dans le monde
const worldW = txtPxW * worldScale;
const worldH = txtPxH * worldScale;

// matériel
const mat = new StandardMaterial("mat-" + text, scene);
mat.diffuseTexture = dt;
mat.emissiveColor = new Color3(0.2, 1, 1); // par défaut un cyan néon
mat.disableLighting = true;

// création du plan
const plane = MeshBuilder.CreatePlane("plane-" + text, {
	width:  worldW,
	height: worldH
}, scene);

// on rend le plan toujours face à la caméra
plane.billboardMode = Mesh.BILLBOARDMODE_ALL;

plane.material   = mat;
plane.isPickable = true;

// interactions
// plane.actionManager = new ActionManager(scene);
// plane.actionManager.registerAction(
// 	new ExecuteCodeAction(ActionManager.OnPointerOverTrigger, () => {
// 	scene.getEngine().getRenderingCanvas()!.style.cursor = 'pointer';
// 	mat.emissiveColor = new Color3(1, 0.2, 0.6);
// 	})
// );
// plane.actionManager.registerAction(
// 	new ExecuteCodeAction(ActionManager.OnPointerOutTrigger, () => {
// 	scene.getEngine().getRenderingCanvas()!.style.cursor = 'default';
// 	mat.emissiveColor = new Color3(0.2, 1, 1);
// 	})
// );
// plane.actionManager.registerAction(
// 	new ExecuteCodeAction(ActionManager.OnPickTrigger, () => {
// 	onClick();
// 	})
// );

// positionnement et parentage
if (parent) {
	plane.parent   = parent;
	plane.position = position.clone();
} else {
	plane.position = position.clone();
}

return plane;
}
