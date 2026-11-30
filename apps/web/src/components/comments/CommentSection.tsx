import { useEffect, useState, type JSX } from 'react';
import { loadCurrentUser, type CurrentUser } from '../auth/AccountPanel';
import { CommentForm } from './CommentForm';
import { CommentList } from './CommentList';
import type { Comment } from './types.ts';

interface CommentSectionProps {
  searchTerm: string;
  bearId: string;
}

async function getErrorDetail(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const problem: { detail?: string } = await response.json();
    return problem.detail || fallback;
  } catch {
    return fallback;
  }
}

export function CommentSection({
  searchTerm,
  bearId,
}: CommentSectionProps): JSX.Element {
  const [comments, setComments] = useState<Comment[]>([]);
  const [showComments, setShowComments] = useState(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const commentsUrl = `/api/bears/${encodeURIComponent(bearId)}/comments`;

  useEffect(() => {
    if (!showComments) return;

    const controller = new AbortController();
    const { signal } = controller;

    setError(null);
    setCurrentUser(null);
    setComments([]);

    async function checkSession(): Promise<void> {
      try {
        const user = await loadCurrentUser(signal);
        if (!signal.aborted) setCurrentUser(user);
      } catch {
        if (!signal.aborted) {
          setError('Der Anmeldestatus konnte nicht geladen werden.');
        }
      }
    }

    async function loadComments(): Promise<void> {
      try {
        const response = await fetch(commentsUrl, { signal });

        if (!response.ok) {
          throw new Error(
            await getErrorDetail(response, 'Comments could not be loaded.')
          );
        }

        const data: Comment[] = await response.json();
        if (!signal.aborted) setComments(data);
      } catch (error) {
        if (!signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : 'Comments could not be loaded.'
          );
        }
      }
    }

    void checkSession();
    void loadComments();

    return () => controller.abort();
  }, [commentsUrl, showComments]);

  async function addComment(author: string, text: string): Promise<void> {
    const response = await fetch(commentsUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, text }),
    });

    if (response.status === 401) {
      setCurrentUser(null);
      setError('Bitte melde dich erneut an, um zu kommentieren.');
      return;
    }

    if (!response.ok) {
      throw new Error(
        await getErrorDetail(response, 'Comment could not be created.')
      );
    }

    const newComment: Comment = await response.json();
    setComments((current) => [...current, newComment]);
  }

  async function removeComment(commentId: string): Promise<void> {
    try {
      setError(null);

      const response = await fetch(
        `/api/comments/${encodeURIComponent(commentId)}`,
        { method: 'DELETE' }
      );

      if (response.status === 401) {
        setCurrentUser(null);
      }

      if (!response.ok) {
        throw new Error(
          await getErrorDetail(response, 'Comment could not be deleted.')
        );
      }

      setComments((current) =>
        current.filter((comment) => comment.id !== commentId)
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Comment could not be deleted.'
      );
    }
  }

  return (
    <section>
      <button
        type="button"
        aria-expanded={showComments}
        onClick={() => setShowComments((visible) => !visible)}
      >
        {showComments ? 'Hide comment' : 'Show comment'}
      </button>

      {showComments && (
        <div className="comment-wrapper">
          {error && <p role="alert">{error}</p>}

          {currentUser && <CommentForm onAddComment={addComment} />}

          <CommentList
            comments={comments}
            searchTerm={searchTerm}
            currentUser={currentUser}
            onDelete={removeComment}
          />
        </div>
      )}
    </section>
  );
}
