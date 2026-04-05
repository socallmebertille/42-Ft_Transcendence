// src/infrastructure/metrics.ts
import client from 'prom-client';

export const register = new client.Registry();

// 🔹 Collecte les métriques système (CPU, mémoire, etc.)
client.collectDefaultMetrics({
  register,
  prefix: 'pong_',
});

// 🔹 Requêtes HTTP totales
export const httpRequestCounter = new client.Counter({
  name: 'pong_http_requests_total',
  help: 'Total des requêtes HTTP',
});
register.registerMetric(httpRequestCounter);

// 🔹 Utilisateurs créés
export const usersCreatedCounter = new client.Counter({
  name: 'pong_users_created_total',
  help: 'Nombre total d’utilisateurs créés',
});
register.registerMetric(usersCreatedCounter);

// 🔹 Parties lancées
export const gamesStartedCounter = new client.Counter({
  name: 'pong_games_started_total',
  help: 'Nombre total de parties lancées',
});
register.registerMetric(gamesStartedCounter);
