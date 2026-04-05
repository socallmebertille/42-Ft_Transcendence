import { FastifyInstance } from "fastify";
import { WebSocket } from "ws";

const onlineUsers = new Set<number>();

const connectedSockets = new Set<WebSocket>();

function broadcastOnlineUsers() {
  const payload = JSON.stringify({
    type: "contacts-status",
    onlineUserIds: Array.from(onlineUsers),
  });

  for (const sock of connectedSockets) {
    if (sock.readyState === sock.OPEN) {
      sock.send(payload);
    }
  }
}

export function registerOnlineSocket(app: FastifyInstance) {
  app.get("/online", { websocket: true }, (socket, req) => {
    try {
      const url = new URL(req.url || "", `http://${req.headers.host}`);
      const token = url.searchParams.get("token");

      if (!token) {
        socket.socket.close();
        return;
      }

      const decoded = app.jwt.verify(token);
      const userId = decoded.id;

      if (!userId) {
        socket.socket.close();
        return;
      }

      onlineUsers.add(userId);
      connectedSockets.add(socket.socket);
      console.log(`🟢 User ${userId} connected via WebSocket`);
      broadcastOnlineUsers();

      socket.socket.on("close", () => {
        onlineUsers.delete(userId);
        connectedSockets.delete(socket.socket);
        console.log(`🔴 User ${userId} disconnected`);
        broadcastOnlineUsers();
      });
    } catch (err) {
      console.error("❌ WebSocket auth error:", err);
      socket.socket.close();
    }
  });
}

export function isUserOnline(userId: number): boolean {
  return onlineUsers.has(userId);
}
