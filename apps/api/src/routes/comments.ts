import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { BearId } from '../schemas/bear.js';
import { CreateCommentSchema, CommentSchema } from '../schemas/comment.js';
import { ProblemDetailsSchema } from '../schemas/problem.js';
import { ApiError, NotFoundError } from '../errors/upStreamErrors.js';

export const commentRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/api/bears/:id/comments',
    {
      schema: {
        params: z.object({
          id: BearId,
        }),
        response: {
          200: z.array(CommentSchema),
          404: ProblemDetailsSchema,
          500: ProblemDetailsSchema,
        },
      },
    },
    async (request) => {
      const bear = await app.repos.bears.findById(request.params.id);

      if (!bear) {
        throw new NotFoundError('Bear not found');
      }

      return app.repos.comments.listByBear(request.params.id);
    }
  );

  app.post(
    '/api/bears/:id/comments',
    {
      schema: {
        params: z.object({
          id: BearId,
        }),
        body: CreateCommentSchema,
        response: {
          201: CommentSchema,
          400: ProblemDetailsSchema,
          401: ProblemDetailsSchema,
          404: ProblemDetailsSchema,
          500: ProblemDetailsSchema,
        },
      },
    },
    async (request, reply) => {
      const authorId = request.session.userId;

      if (!authorId) {
        throw new ApiError('Login required.', 401, 'Unauthorized');
      }

      const bear = await app.repos.bears.findById(request.params.id);

      if (!bear) {
        throw new NotFoundError('Bear not found');
      }

      const comment = await app.repos.comments.create(
        request.params.id,
        authorId,
        request.body
      );

      return reply
        .code(201)
        .header('Location', `/api/comments/${comment.id}`)
        .send(comment);
    }
  );

  app.delete(
    '/api/comments/:commentId',
    {
      schema: {
        params: z.object({
          commentId: z.string().uuid(),
        }),
        response: {
          204: z.void(),
          401: ProblemDetailsSchema,
          403: ProblemDetailsSchema,
          404: ProblemDetailsSchema,
          500: ProblemDetailsSchema,
        },
      },
    },
    async (request, reply) => {
      const userId = request.session.userId;
      if (!userId) {
        throw new ApiError('Login required.', 401, 'Unauthorized');
      }

      const user = await app.repos.users.findById(userId);
      if (!user) {
        throw new ApiError('Login required.', 401, 'Unauthorized');
      }

      const { commentId } = request.params;
      const comment = await app.repos.comments.findById(commentId);
      if (!comment) {
        throw new NotFoundError('Comment not found');
      }

      const isAuthor = comment.authorId === user.id;
      const isModerator = user.role === 'moderator';

      if (!isAuthor && !isModerator) {
        throw new ApiError(
          'Only the author or a moderator can delete this comment.',
          403,
          'Forbidden'
        );
      }

      const deleted = await app.repos.comments.deleteById(commentId);
      if (!deleted) {
        throw new NotFoundError('Comment not found');
      }

      return reply.code(204).send();
    }
  );
};
