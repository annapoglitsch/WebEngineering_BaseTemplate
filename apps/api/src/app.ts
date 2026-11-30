import Fastify from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import {
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from '@fastify/type-provider-zod';
import type { z } from 'zod';
import fastifyCookie from '@fastify/cookie';
import fastifySession from '@fastify/session';
import type { createSessionStore } from './sessionStore.js';
import { ApiError, NotFoundError } from './errors/upStreamErrors.js';
import type { BearRepository } from './repositories/bearRepository.js';
import type { CommentRepository } from './repositories/commentRepository.js';
import type { UserRepository } from './repositories/userRepository.js';
import { authRoutes } from './routes/auth.js';
import { bearRoutes } from './routes/bears.js';
import { commentRoutes } from './routes/comments.js';
import type { ProblemDetailsSchema } from './schemas/problem.js';

interface Repositories {
  bears: BearRepository;
  comments: CommentRepository;
  users: UserRepository;
}

declare module 'fastify' {
  interface FastifyInstance {
    repos: Repositories;
  }
  interface Session {
    userId?: string;
  }
}

interface BuildAppOptions {
  repos: Repositories;
  allowedOrigins: string[];
  checkReadiness: () => Promise<void>;
  logger?: boolean;
  sessionStore: ReturnType<typeof createSessionStore>;
  sessionSecret: string;
  secureCookies: boolean;
}

function createProblem(
  request: { id: string; url: string },
  status: number,
  title: string,
  detail: string,
  errors?: ApiError['errors']
): z.infer<typeof ProblemDetailsSchema> {
  return {
    type: 'about:blank',
    title,
    status,
    detail,
    instance: `${request.url}#${request.id}`,
    requestId: request.id,
    ...(errors ? { errors } : {}),
  };
}

export async function buildApp({
  repos,
  allowedOrigins,
  checkReadiness,
  sessionStore,
  sessionSecret,
  secureCookies,
  logger = false,
}: BuildAppOptions) {
  const fastify = Fastify({
    logger,
    requestIdHeader: 'x-request-id',
  });

  fastify.decorate('repos', repos);

  await fastify.register(fastifyCookie);

  await fastify.register(fastifySession, {
    secret: sessionSecret,
    cookieName: 'sid',
    store: sessionStore,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: secureCookies,
      path: '/',
      maxAge: 8 * 60 * 60 * 1000,
    },
  });

  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  await fastify.register(cors, {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-request-id'],
    exposedHeaders: ['location', 'x-request-id'],
    credentials: false,
    maxAge: 600,
  });

  await fastify.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Bear API',
        version: '0.1.0',
      },
      components: {
        schemas: {},
      },
    },
    transform: jsonSchemaTransform,
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/api/docs',
  });

  fastify.addHook('onRequest', async (request, reply) => {
    reply.header('x-request-id', request.id);
  });

  fastify.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error, requestId: request.id }, 'Request failed');

    if (hasZodFastifySchemaValidationErrors(error)) {
      const errors = error.validation.map((issue) => ({
        field: issue.instancePath || 'body',
        message: issue.message ?? 'Invalid value',
      }));

      const problem = createProblem(
        request,
        400,
        'Bad Request',
        'Request validation failed.',
        errors
      );

      return reply.code(400).type('application/problem+json').send(problem);
    }

    if (error instanceof ApiError) {
      const problem = createProblem(
        request,
        error.statusCode,
        error.title,
        error.message,
        error.errors
      );

      return reply
        .code(error.statusCode)
        .type('application/problem+json')
        .send(problem);
    }

    const problem = createProblem(
      request,
      500,
      'Internal Server Error',
      'An unexpected error occurred.'
    );

    return reply.code(500).type('application/problem+json').send(problem);
  });

  fastify.setNotFoundHandler((request, reply) => {
    const error = new NotFoundError('The requested resource was not found.');
    const problem = createProblem(
      request,
      error.statusCode,
      error.title,
      error.message
    );

    return reply
      .code(error.statusCode)
      .type('application/problem+json')
      .send(problem);
  });

  fastify.get('/health', async () => ({
    statusCode: 200,
    status: 'ok',
    version: '1.0.0',
    uptime: process.uptime(),
  }));

  fastify.get('/health/ready', async (request, reply) => {
    try {
      await checkReadiness();
    } catch {
      return reply.code(503).type('application/problem+json').send({
        type: 'about:blank',
        title: 'Service Unavailable',
        status: 503,
        detail: 'The database is temporarily unavailable.',
        instance: request.url,
      });
    }

    return { status: 'ready' };
  });

  await fastify.register(bearRoutes);
  await fastify.register(commentRoutes);
  await fastify.register(authRoutes);

  return fastify;
}
