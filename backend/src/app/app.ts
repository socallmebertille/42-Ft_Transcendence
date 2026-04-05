/*----------------------------------------------------------------------------------------------*/
/*                                            Import                                            */
/*----------------------------------------------------------------------------------------------*/
import fastify from 'fastify';
import jwt from '@fastify/jwt';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import multipart from '@fastify/multipart';
import staticPlugin from '@fastify/static';
import { FastifyRequest, FastifyReply } from 'fastify';
import { fileURLToPath } from 'url';
import path from 'path';
import '../shared/types';


import authRoutes from '../features/auth/routes/auth.js';
import gameRoutes from '../features/game/api/routes.js';
import { registerGameWebSocket } from '../infrastructure/ws-server.js';
import contactRoutes from '../features/contacts/routes/contacts';
import { registerOnlineSocket } from '../features/contacts/ws.js';
import { register, httpRequestCounter, usersCreatedCounter, gamesStartedCounter } from '../infrastructure/metrics.js';

/*----------------------------------------------------------------------------------------------*/
/*                                         Configuration                                        */
/*----------------------------------------------------------------------------------------------*/

const app = fastify({
  logger: false  // Activer les logs pour le développement
});

const PORT = Number(process.env.PORT);
const HOST = process.env.HOST;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Activer CORS pour autoriser les requêtes depuis le frontend
// app.register(cors);
app.register(cors, {
  origin: true, // Pour le développement. À restreindre en production.
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true // Pour permettre les cookies et l'authentification
});
app.register(jwt, { secret: process.env.JWT_SECRET! });
await app.register(websocket);
app.register(multipart);
app.register(staticPlugin, {
  root: path.resolve('public'),
  prefix: '/static/',
});


/*----------------------------------------------------------------------------------------------*/
/*                                        Middleware Auth                                       */
/*----------------------------------------------------------------------------------------------*/
app.get('/metrics', async (req: FastifyRequest, reply: FastifyReply) => {
  reply.header('Content-Type', register.contentType);
  const metrics = await register.metrics();
  return reply.send(metrics);
});

app.decorate('authenticate', async function (req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify();
  } catch (err) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
});

//routes
app.register(gameRoutes, { prefix: '/api/game' });
app.register(authRoutes, { prefix: '/api' });
app.register(contactRoutes, { prefix: '/api' });

//websocket


registerGameWebSocket(app);

registerOnlineSocket(app);


app.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
  httpRequestCounter.inc();
});


const start = async () => {
  try {
    await app.listen({ port: PORT, host: HOST });
    // app.log.info(`🚀 Server listening on http://localhost:${PORT}`);
    // app.log.info(`🔌 WebSocket server is attached and running.`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
