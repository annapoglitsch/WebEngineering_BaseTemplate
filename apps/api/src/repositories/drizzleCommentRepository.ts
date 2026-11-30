import { eq } from 'drizzle-orm';
import type { db } from '../db.js';
import { comments } from '../db/schema.js';
import { CommentSchema } from '../schemas/comment.js';
import type { CommentRepository } from './commentRepository.js';

const commentFields = {
  id: comments.id,
  bearId: comments.bearId,
  author: comments.author,
  authorId: comments.authorId,
  text: comments.text,
};

export function createDrizzleCommentRepository(
  database: typeof db
): CommentRepository {
  return {
    async listByBear(bearId) {
      const rows = await database
        .select(commentFields)
        .from(comments)
        .where(eq(comments.bearId, bearId))
        .orderBy(comments.createdAt, comments.id);

      return rows.map((row) => CommentSchema.parse(row));
    },

    async create(bearId, authorId, input) {
      const [row] = await database
        .insert(comments)
        .values({
          bearId,
          authorId,
          author: input.author,
          text: input.text,
        })
        .returning(commentFields);

      return CommentSchema.parse(row);
    },
    async findById(commentId) {
      const [row] = await database
        .select(commentFields)
        .from(comments)
        .where(eq(comments.id, commentId))
        .limit(1);

      return row ? CommentSchema.parse(row) : null;
    },
    async deleteById(commentId) {
      const deleted = await database
        .delete(comments)
        .where(eq(comments.id, commentId))
        .returning({ id: comments.id });

      return deleted.length > 0;
    },
  };
}
