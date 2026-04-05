const VITE_WS_URL = import.meta.env.VITE_WS_URL;
const VITE_API_URL = import.meta.env.VITE_API_URL;

// Extend globalThis interface for WebSocket
declare global {
  var onlineSocket: WebSocket | undefined;
}

export async function fetchCurrentUser() {
  const token = localStorage.getItem("token");

  if (!token) return null;

  try {
    const response = await fetch(`${VITE_API_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) return null;

    const data = await response.json();
    return data.user;
  } catch (err) {
    // console.error("Erreur lors de la récupération du user :", err);
    return null;
  }
}

// Callback for contact status updates
let onlineStatusCallback: ((onlineUserIds: number[]) => void) | null = null;

export function setupOnlineSocket() {
  const token = localStorage.getItem("token");
  if (!token) return;

  // Close existing connection if any
  if (globalThis.onlineSocket) {
    globalThis.onlineSocket.close();
  }

  const ws = new WebSocket(`${VITE_WS_URL}/online?token=${token}`);

  ws.onopen = () => {
    // console.log("✅ Online WebSocket connected");
  };

  ws.onmessage = (event) => {
    try {
      const message = JSON.parse(event.data);
      
      if (message.type === 'contacts-status' && message.onlineUserIds) {
        onlineStatusCallback?.(message.onlineUserIds);
      }
    } catch (error) {
      // console.error('❌ Error parsing WebSocket message:', error);
    }
  };

  ws.onerror = (err) => {
    // console.error("❌ Erreur WebSocket:", err);
  };

  ws.onclose = () => {
    // console.log("🔴 Online WebSocket closed");
  };

  globalThis.onlineSocket = ws;
}

export function setOnlineStatusCallback(callback: (onlineUserIds: number[]) => void) {
  onlineStatusCallback = callback;
}

export function clearOnlineStatusCallback() {
  onlineStatusCallback = null;
}
