import type { z } from 'zod';
import type { CommentSchema, CreateCommentSchema } from '../schemas/comment.js';

type Comment = z.infer<typeof CommentSchema>;
type CreateComment = z.infer<typeof CreateCommentSchema>;

export interface CommentRepository {
  listByBear(bearId: string): Promise<Comment[]>;
  create(
    bearId: string,
    authorId: string,
    input: CreateComment
  ): Promise<Comment>;
  deleteById(commentId: string): Promise<boolean>;
  findById(commentId: string): Promise<Comment | null>;
}
