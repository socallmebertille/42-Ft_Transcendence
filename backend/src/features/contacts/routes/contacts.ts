import { FastifyInstance } from 'fastify';
import { addContactHandler, blockContactHandler, getContactsHandler, deleteContactHandler } from '../handlers/contactHandlers';



export default async function contactRoutes(app: FastifyInstance) {
  app.post('/contacts/add', { preHandler: [app.authenticate] }, addContactHandler);
  app.post('/contacts/block', { preHandler: [app.authenticate] }, blockContactHandler);
  app.delete<{ Body: { contactId: number } }>('/contacts/delete', { preHandler: app.authenticate }, deleteContactHandler);
  app.get('/contacts', { preHandler: [app.authenticate] }, getContactsHandler);

}