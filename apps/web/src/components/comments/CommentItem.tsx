import type { JSX } from 'react';
import type { Comment } from './types.ts';
import { highlightText } from '../search/HighlightText.tsx';

interface CommentItemProps {
  comment: Comment;
  searchTerm: string;
  canDelete: boolean;
  onDelete: (commentId: string) => void;
}

export function CommentItem({
  comment,
  searchTerm,
  canDelete,
  onDelete,
}: CommentItemProps): JSX.Element {
  return (
    <li>
      <p>{highlightText(comment.author, searchTerm)}</p>
      <p>{highlightText(comment.text, searchTerm)}</p>
      {canDelete && (
        <button type="button" onClick={() => onDelete(comment.id)}>
          Delete
        </button>
      )}
    </li>
  );
}
