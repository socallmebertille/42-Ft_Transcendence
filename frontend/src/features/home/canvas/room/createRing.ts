import { MeshBuilder, StandardMaterial, Color3, Scene } from '@babylonjs/core'

export function createSelectionRing(scene: Scene, position = { x: 0, y: 0.05, z: 0 }) {
	const ring = MeshBuilder.CreateTorus('selectionRing', {
		diameter: 3.5,
		thickness: 0.08,
		tessellation: 128
	}, scene)

	ring.rotation.x = Math.PI
	ring.position.set(position.x, position.y, position.z)

	const mat = new StandardMaterial('ringMat', scene)
	mat.emissiveColor = new Color3(0, 1, 1) // Cyan fluo
	ring.material = mat

	return ring
}
