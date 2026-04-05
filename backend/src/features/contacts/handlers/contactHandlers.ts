import { FastifyRequest, FastifyReply } from 'fastify';
import { db } from '../../../infrastructure/db';
import { isUserOnline } from '../ws';
import { PublicUser } from '../../auth/models/user';
import { AddContactRoute, BlockContactRoute, PublicContact } from '../../../shared/types';



export function addContactHandler(req: FastifyRequest<AddContactRoute>, reply: FastifyReply) {
    const { pseudo } = req.body;
    const ownerId = req.user.id;

    if (!pseudo || typeof pseudo !== 'string') {
        return reply.status(400).send({ error: 'Invalid pseudo.' });
    }

  try {
    const userStmt = db.prepare(`SELECT id FROM users WHERE pseudo = ?`);
    const user = userStmt.get(pseudo) as { id: number } | undefined;
    
    if (!user) {
        return reply.status(404).send({ error: 'User not found.' });
    }
    
    const contactId = user.id;
        
    const blockedMeStmt = db.prepare(`
    SELECT 1 FROM contacts 
    WHERE owner_id = ? 
        AND contact_id = ? 
        AND status = 'blocked'
    `);
    const hasBlockedMe = blockedMeStmt.get(contactId, ownerId);

    if (hasBlockedMe) {
    return reply.status(404).send({ error: 'User not found.' });
    }
    if (contactId === ownerId) {
        return reply.status(400).send({ error: 'You cannot add yourself.' });
    }

    const checkStmt = db.prepare(`SELECT * FROM contacts WHERE owner_id = ? AND contact_id = ?`);
    const existing = checkStmt.get(ownerId, contactId) as { status: string } | undefined;

    if (existing) {
    if (existing.status === 'blocked') {
        return reply.status(409).send({ error: 'You must unblock the user before adding them as a contact.' });
    }
    return reply.status(409).send({ error: 'Contact already exists.' });
    }


    const insertStmt = db.prepare(`INSERT INTO contacts (owner_id, contact_id, status) VALUES (?, ?, ?)`);
    insertStmt.run(ownerId, contactId, 'added');

    return reply.send({ success: true, message: 'Contact added successfully.' });
    } catch (err) {
        console.error(err);
        return reply.status(500).send({ error: 'internal server error.' });
    }
}


export function blockContactHandler(req: FastifyRequest<BlockContactRoute>, reply: FastifyReply) {
    const { pseudo } = req.body;
    const ownerId = req.user.id;

    if (!pseudo || typeof pseudo !== 'string') {
        return reply.status(400).send({ error: 'Invalid pseudo.' });
    }

    try {
        const userStmt = db.prepare(`SELECT id FROM users WHERE pseudo = ?`);
        const user = userStmt.get(pseudo) as { id: number } | undefined;

        if (!user) {
            return reply.status(404).send({ error: 'User not found.' });
        }

        const contactId = user.id;

        if (contactId === ownerId) {
            return reply.status(400).send({ error: 'You cannot block yourself.' });
        }

        const existingStmt = db.prepare(`SELECT * FROM contacts WHERE owner_id = ? AND contact_id = ?`);
        const existing = existingStmt.get(ownerId, contactId) as { status: string } | undefined;

        if (existing) {
            if (existing.status === 'blocked') {
                return reply.status(409).send({ error: 'User is already blocked.' });
            }
            const updateStmt = db.prepare(`UPDATE contacts SET status = 'blocked' WHERE owner_id = ? AND contact_id = ?`);
            updateStmt.run(ownerId, contactId);
            return reply.send({ success: true, message: 'User has been blocked.' });
        }

        const insertStmt = db.prepare(`
        INSERT INTO contacts (owner_id, contact_id, status) 
        VALUES (?, ?, ?)
        `);
        insertStmt.run(ownerId, contactId, 'blocked');
        const deleteStmt = db.prepare(`
        DELETE FROM contacts 
        WHERE owner_id = ? AND contact_id = ? AND status = 'added'
        `);
        deleteStmt.run(contactId, ownerId); // inverse
        return reply.send({ success: true, message: 'User has been blocked.' });
    } catch (err) {
        console.error(err);
        return reply.status(500).send({ error: 'Internal server error.' });
    }
}

export function getContactsHandler(req: FastifyRequest, reply: FastifyReply) {
  const ownerId = req.user.id;

  try {
    const rawContacts = db.prepare(`
      SELECT u.id, u.pseudo, u.avatar_url
      FROM contacts c
      JOIN users u ON c.contact_id = u.id
      WHERE c.owner_id = ? AND c.status = 'added'
    `).all(ownerId) as Pick<PublicUser, 'id' | 'pseudo' | 'avatar_url'>[];

    const contacts = rawContacts.map(user => ({
        ...user,
        online: isUserOnline(user.id),
    }));

    return reply.send({ contacts });
  } catch (err) {
    console.error(err);
    return reply.status(500).send({ error: 'Internal server error.' });
  }
}


export async function deleteContactHandler(req: FastifyRequest<{ Body: { contactId: number } }>, reply: FastifyReply) {
  const ownerId = req.user.id;
  const { contactId } = req.body || {};
  if (!Number.isInteger(contactId)) return reply.status(400).send({ error: 'Missing contactId' });

  try {
    const res = db.prepare(
      "DELETE FROM contacts WHERE owner_id = ? AND contact_id = ? AND status = 'added'"
    ).run(ownerId, contactId);

    if (res.changes === 0) return reply.status(404).send({ error: 'Contact not found' });
    return reply.send({ success: true });
  } catch (e) {
    console.error(e);
    return reply.status(500).send({ error: 'Internal server error.' });
  }
}