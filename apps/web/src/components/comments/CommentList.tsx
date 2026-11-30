import type { JSX } from 'react';
import type { CurrentUser } from '../auth/AccountPanel';
import type { Comment } from './types.ts';
import { CommentItem } from './CommentItem.tsx';

interface CommentListProps {
  comments: Comment[];
  searchTerm: string;
  currentUser: CurrentUser | null;
  onDelete: (commentId: string) => void;
}

export function CommentList({
  comments,
  searchTerm,
  currentUser,
  onDelete,
}: CommentListProps): JSX.Element {
  return (
    <ul className="comment-container">
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          searchTerm={searchTerm}
          canDelete={
            currentUser !== null &&
            (currentUser.id === comment.authorId ||
              currentUser.role === 'moderator')
          }
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
