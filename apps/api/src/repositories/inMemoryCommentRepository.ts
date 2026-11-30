import { randomUUID } from 'node:crypto';
import { CommentSchema, type Comment } from '../schemas/comment.js';
import type { CommentRepository } from './commentRepository.js';

export function createInMemoryCommentRepository(): CommentRepository {
  const comments = new Map<string, Comment>();

  return {
    async listByBear(bearId) {
      return Array.from(comments.values()).filter(
        (comment) => comment.bearId === bearId
      );
    },

    async create(bearId, input) {
      const comment = CommentSchema.parse({
        id: randomUUID(),
        bearId,
        author: input.author,
        text: input.text,
      });

      comments.set(comment.id, comment);
      return comment;
    },

    async deleteById(commentId) {
      return comments.delete(commentId);
    },
  };
}
