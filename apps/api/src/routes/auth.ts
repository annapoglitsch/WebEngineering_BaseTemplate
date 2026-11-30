import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { argon2id, hash } from 'argon2';
import { z } from 'zod';

import { ApiError } from '../errors/upStreamErrors.js';
import { RegisterBodySchema } from '../schemas/auth.js';
import { ProblemDetailsSchema } from '../schemas/problem.js';

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/api/auth/register',
    {
      schema: {
        body: RegisterBodySchema,
        response: {
          201: z.object({ id: z.uuid() }),
          400: ProblemDetailsSchema,
          409: ProblemDetailsSchema,
          500: ProblemDetailsSchema,
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      const passwordHash = await hash(password, { type: argon2id });
      const user = await app.repos.users.create(email, passwordHash);

      if (user === null) {
        throw new ApiError(
          'Email address is already registered.',
          409,
          'Conflict'
        );
      }

      return reply.code(201).send(user);
    }
  );
};
