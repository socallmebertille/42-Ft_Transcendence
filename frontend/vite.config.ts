// vite.config.ts
import { defineConfig } from 'vite'
import path from 'path'
// import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
	server: {
		host: '0.0.0.0', // accès réseau (LAN)
		port: 5173, // port par défaut
		https: false,
		open: false
	},
	base: '/',
	resolve: {
		alias: {
			'@views': path.resolve(__dirname, './src/views'),
			'@css': path.resolve(__dirname, './src/styles'),
			'@types': path.resolve(__dirname, './src/types'),
			'@services': path.resolve(__dirname, './src/services'),
			'@components': path.resolve(__dirname, './src/components'),
			'@utils': path.resolve(__dirname, './src/utils'),
			'@': path.resolve(__dirname, './src')
		}
	},
	build: {
		target: 'esnext',
		outDir: 'dist'
	},
	esbuild: {
		target: 'esnext'
	}
})
