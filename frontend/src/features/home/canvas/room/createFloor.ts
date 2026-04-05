import { Scene } from '@babylonjs/core/scene'
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder'
import { GridMaterial } from '@babylonjs/materials/grid'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { StandardMaterial } from '@babylonjs/core'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'

export function createMirrorFloor(scene: Scene): void {
	const floor = MeshBuilder.CreateGround("floor", {
		width: 10,
		height: 10,
	}, scene)
	floor.position.y = 0

	const gridMat = new GridMaterial("floorGridMat", scene)
	gridMat.majorUnitFrequency = 1
	gridMat.minorUnitVisibility = 0.8
	gridMat.gridRatio = 1
	gridMat.lineColor = new Color3(0.0, 0.8, 1)
	gridMat.mainColor = new Color3(0.01, 0.01, 0.08)

	floor.material = gridMat

	gridMat.alpha = 0.4
	gridMat.transparencyMode = 2
	gridMat.backFaceCulling = false
	gridMat.needDepthPrePass = true
}
