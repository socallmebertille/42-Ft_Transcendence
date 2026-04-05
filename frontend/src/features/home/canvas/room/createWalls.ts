import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder'
import { Scene } from '@babylonjs/core/scene'
import { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import { GridMaterial } from '@babylonjs/materials/grid'
import { Color3, Vector3 } from '@babylonjs/core/Maths/math'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'

export function createWalls(scene: Scene): AbstractMesh[] {
	const wallWidth = 10
	const wallHeight = 5
	const wallThickness = 0.5

	// Matériau grille néon bleu
	const wallMaterial = new GridMaterial("wallMat", scene)
	wallMaterial.majorUnitFrequency = 1
	wallMaterial.minorUnitVisibility = 0.8
	wallMaterial.gridRatio = 1
	wallMaterial.lineColor = new Color3(0.0, 0.8, 1)
	wallMaterial.mainColor = new Color3(0.01, 0.01, 0.08)
	wallMaterial.alpha = 0.3
	wallMaterial.opacity = 0.9


	// Mur arrière
	const backWall = MeshBuilder.CreateBox("backWall", {
		width: wallWidth - wallThickness,
		height: wallHeight,
		depth: wallThickness
	}, scene)
	backWall.position.z = -5
	backWall.position.y = wallHeight / 2
	backWall.material = wallMaterial
	backWall.checkCollisions = true

	// Ligne néon à la base du mur arrière
	const neonMat = new StandardMaterial("neonMat", scene)
	neonMat.emissiveColor = new Color3(0.5, 0.9, 1)
	neonMat.disableLighting = true

	const neonLineBack = MeshBuilder.CreateBox("neonLineBack", {
		width: wallWidth - wallThickness,
		height: 0.09,
		depth: 0.12
	}, scene)
	neonLineBack.position.z = -4.7
	neonLineBack.position.y = 0.08
	neonLineBack.material = neonMat

	const frontWall = MeshBuilder.CreateBox("frontWall", {
		width: wallWidth - wallThickness,
		height: wallHeight,
		depth: wallThickness
	}, scene)
	frontWall.position.z = 5
	frontWall.position.y = wallHeight / 2
	frontWall.material = wallMaterial
	frontWall.checkCollisions = true

	// Ligne néon à la base du mur avant
	const neonLineFront = MeshBuilder.CreateBox("neonLineFront", {
		width: wallWidth - wallThickness,
		height: 0.09,
		depth: 0.12
	}, scene)
	neonLineFront.position.z = 4.7
	neonLineFront.position.y = 0.08
	neonLineFront.material = neonMat

	// Mur gauche
	const leftWall = MeshBuilder.CreateBox("leftWall", {
		width: wallThickness,
		height: wallHeight,
		depth: wallWidth - wallThickness
	}, scene)
	leftWall.position.x = -5
	leftWall.position.y = wallHeight / 2
	leftWall.material = wallMaterial
	leftWall.checkCollisions = true

	// Ligne néon à la base du mur gauche
	const neonLineLeft = MeshBuilder.CreateBox("neonLineLeft", {
		width: 0.12,
		height: 0.09,
		depth: wallWidth - wallThickness
	}, scene)
	neonLineLeft.position.x = -4.7
	neonLineLeft.position.y = 0.08
	neonLineLeft.material = neonMat

	// Mur droit
	const rightWall = leftWall.clone("rightWall")
	rightWall.position.x = 5
	rightWall.position.y = wallHeight / 2
	rightWall.material = wallMaterial
	rightWall.checkCollisions = true

	// Ligne néon à la base du mur droit
	const neonLineRight = MeshBuilder.CreateBox("neonLineRight", {
		width: 0.12,
		height: 0.09,
		depth: wallWidth - wallThickness
	}, scene)
	neonLineRight.position.x = 4.7
	neonLineRight.position.y = 0.08
	neonLineRight.material = neonMat

	// Effet "étoiles" façon createCeiling sur chaque mur
	const starCount = 30
	for (let i = 0; i < starCount; i++) {
		// Mur arrière
		const starBack = MeshBuilder.CreateSphere(`starBack_${i}`, {
			diameter: 0.05,
			segments: 2,
		}, scene)
		starBack.position = new Vector3(
			(Math.random() - 0.5) * 20,
			Math.random() * 5 + 0.05,
			-9.74
		)
		const starMat = new StandardMaterial(`starMatBack_${i}`, scene)
		starMat.emissiveColor = new Color3(1, 1, 1)
		starBack.material = starMat

		// Mur avant
		const starFront = MeshBuilder.CreateSphere(`starFront_${i}`, {
			diameter: 0.05,
			segments: 2,
		}, scene)
		starFront.position = new Vector3(
			(Math.random() - 0.5) * 20,
			Math.random() * 5 + 0.05,
			9.74
		)
		const starMatF = new StandardMaterial(`starMatFront_${i}`, scene)
		starMatF.emissiveColor = new Color3(1, 1, 1)
		starFront.material = starMatF

		// Mur gauche
		const starLeft = MeshBuilder.CreateSphere(`starLeft_${i}`, {
			diameter: 0.05,
			segments: 2,
		}, scene)
		starLeft.position = new Vector3(
			-9.74,
			Math.random() * 5 + 0.05,
			(Math.random() - 0.5) * 20
		)
		const starMatL = new StandardMaterial(`starMatLeft_${i}`, scene)
		starMatL.emissiveColor = new Color3(1, 1, 1)
		starLeft.material = starMatL

		// Mur droit
		const starRight = MeshBuilder.CreateSphere(`starRight_${i}`, {
			diameter: 0.05,
			segments: 2,
		}, scene)
		starRight.position = new Vector3(
			9.74,
			Math.random() * 5 + 0.05,
			(Math.random() - 0.5) * 20
		)
		const starMatR = new StandardMaterial(`starMatRight_${i}`, scene)
		starMatR.emissiveColor = new Color3(1, 1, 1)
		starRight.material = starMatR
	}

	return [backWall, frontWall, leftWall, rightWall]
}
