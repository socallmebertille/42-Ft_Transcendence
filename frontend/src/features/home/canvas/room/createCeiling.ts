
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder'
import { Scene } from '@babylonjs/core/scene'
import { GridMaterial } from '@babylonjs/materials/grid'
import { Color3, Vector3 } from '@babylonjs/core/Maths/math'
import { StandardMaterial } from '@babylonjs/core'


export function createCeiling(scene: Scene): void {
	const ceiling = MeshBuilder.CreateGround("ceilingPlane", {
		width: 10,
		height: 10,
	}, scene)
	ceiling.rotation.x = Math.PI
	ceiling.position.y = 5 // hauteur du plafond
	ceiling.checkCollisions = true // empêche la caméra de passer au travers

	const gridMaterial = new GridMaterial("ceilingGridMat", scene)
	gridMaterial.majorUnitFrequency = 1
	gridMaterial.minorUnitVisibility = 0.8
	gridMaterial.gridRatio = 1
	gridMaterial.lineColor = new Color3(0.0, 0.8, 1)
	gridMaterial.mainColor = new Color3(0.01, 0.01, 0.08)
	ceiling.material = gridMaterial

	// étoiles sur le plafond
	const starCount = 100
	for (let i = 0; i < starCount; i++) {
		const star = MeshBuilder.CreateSphere(`star_${i}`, {
			diameter: 0.05,
			segments: 2,
		}, scene)
		star.position = new Vector3(
			(Math.random() - 0.5) * 20,
			4.99,
			(Math.random() - 0.5) * 20
		)
		const starMat = new StandardMaterial(`starMat_${i}`, scene)
		const colors = [
			new Color3(1, 0.2, 0.6), // rose néon
			new Color3(0.3, 0.9, 1), // bleu cyan
			new Color3(1, 1, 0.2),   // jaune
			new Color3(0.4, 1, 0.5), // vert clair
		]
		const randomColor = colors[Math.floor(Math.random() * colors.length)]
		starMat.emissiveColor = randomColor
		star.material = starMat
	}
}
