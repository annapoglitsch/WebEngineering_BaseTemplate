import { useEffect, useState, type FormEvent, type JSX } from 'react';
import { RegisterForm } from './RegisterForm';

export interface CurrentUser {
  id: string;
  email: string;
  role: string;
}

export async function loadCurrentUser(
  signal?: AbortSignal
): Promise<CurrentUser | null> {
  const response = await fetch('/api/auth/me', {
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
  });

  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Das Konto konnte nicht geladen werden.');

  return (await response.json()) as CurrentUser;
}

export function AccountPanel(): JSX.Element {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function checkSession(): Promise<void> {
      try {
        const currentUser = await loadCurrentUser(controller.signal);
        if (!controller.signal.aborted) setUser(currentUser);
      } catch {
        if (!controller.signal.aborted) {
          setError('Der Anmeldestatus konnte nicht geladen werden.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void checkSession();
    return () => controller.abort();
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (response.status === 401) {
        setError('E-Mail-Adresse oder Passwort ist falsch.');
        return;
      }

      if (!response.ok) throw new Error('Login fehlgeschlagen.');

      setPassword('');
      const currentUser = await loadCurrentUser();

      if (!currentUser) {
        setError('Die Sitzung wurde beim Abruf des Kontos nicht erkannt.');
        return;
      }

      setUser(currentUser);
    } catch {
      setError('Die Anmeldung konnte nicht abgeschlossen werden.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout(): Promise<void> {
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });

      if (response.status !== 204) throw new Error('Logout fehlgeschlagen.');

      setUser(null);
      setPassword('');
    } catch {
      setError('Die Abmeldung konnte nicht bestätigt werden.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p role="status">Anmeldestatus wird geladen …</p>;

  return (
    <section aria-labelledby="account-heading">
      <h2 id="account-heading">Mein Konto</h2>

      {user ? (
        <>
          <p>
            Angemeldet als <strong>{user.email}</strong>
          </p>
          <button type="button" onClick={handleLogout} disabled={busy}>
            {busy ? 'Wird abgemeldet …' : 'Abmelden'}
          </button>
        </>
      ) : (
        <>
          <form className="comment-form" onSubmit={handleLogin}>
            <label htmlFor="login-email">E-Mail-Adresse</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="login-password">Passwort</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button type="submit" disabled={busy}>
              {busy ? 'Wird angemeldet …' : 'Anmelden'}
            </button>
          </form>

          <details>
            <summary>Neues Konto registrieren</summary>
            <RegisterForm />
          </details>
        </>
      )}

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
