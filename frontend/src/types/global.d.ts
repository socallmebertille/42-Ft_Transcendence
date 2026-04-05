export {};

declare global {
	interface GlobalThis {
		onlineSocket: WebSocket | null;
	}
}
