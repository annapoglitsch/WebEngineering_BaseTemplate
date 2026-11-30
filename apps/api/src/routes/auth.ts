import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { argon2id, hash, verify } from 'argon2';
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
  app.post(
    '/api/auth/login',
    {
      schema: {
        body: z.object({
          email: z.email(),
          password: z.string().min(1).max(128),
        }),
        response: {
          200: z.object({ id: z.uuid() }),
          400: ProblemDetailsSchema,
          401: ProblemDetailsSchema,
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      const user = await app.repos.users.findByEmail(email);

      if (!user || !(await verify(user.passwordHash, password))) {
        throw new ApiError('Invalid email or password.', 401, 'Unauthorized');
      }

      await request.session.regenerate();
      request.session.userId = user.id;
      await request.session.save();

      return reply.code(200).send({ id: user.id });
    }
  );
  app.get(
    '/api/auth/me',
    {
      schema: {
        response: {
          200: z.object({
            id: z.uuid(),
            email: z.email(),
            role: z.string(),
          }),
          401: ProblemDetailsSchema,
        },
      },
    },
    async (request) => {
      const userId = request.session.userId;

      if (!userId) {
        throw new ApiError('Login required.', 401, 'Unauthorized');
      }

      const user = await app.repos.users.findById(userId);

      if (!user) {
        throw new ApiError('Login required.', 401, 'Unauthorized');
      }

      return user;
    }
  );
  app.post(
    '/api/auth/logout',
    {
      schema: {
        response: {
          204: z.void(),
        },
      },
    },
    async (request, reply) => {
      await request.session.destroy();
      reply.clearCookie('sid', { path: '/' });

      return reply.code(204).send();
    }
  );
};
