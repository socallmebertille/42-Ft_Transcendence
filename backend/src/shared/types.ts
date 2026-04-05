// src/app/types.ts
import 'fastify';
import '@fastify/jwt';
import { PublicUser } from '../features/auth/models/user';
import { RouteGenericInterface } from 'fastify';

//Auth types
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: {
      id: number;
      pseudo: string;
    };

    user: {
      id: number;
      pseudo: string;
    };
  }
}

declare module 'fastify' {
  interface FastifyRequestWithIdParam extends FastifyRequest {
    params: { id: string; };
  }
}


//Contact types
export type PublicContact = Pick<PublicUser, 'id' | 'pseudo' | 'avatar_url'> & {
  online: boolean;
};

export interface AddContactRoute extends RouteGenericInterface {
  Body: {
    pseudo: string;
  };
}

export interface BlockContactRoute extends RouteGenericInterface {
  Body: {
    pseudo: string;
  };
}