import { useState, type FormEvent, type JSX } from 'react';

export function RegisterForm(): JSX.Element {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();
    setError('');
    setSuccess('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (response.status === 409) {
        setError('Diese E-Mail-Adresse ist bereits registriert.');
        return;
      }

      if (response.status === 400) {
        setError('Prüfe deine E-Mail-Adresse und die Passwortlänge.');
        return;
      }

      if (response.status !== 201) {
        setError('Die Registrierung ist fehlgeschlagen. Versuche es erneut.');
        return;
      }

      setPassword('');
      setSuccess('Dein Konto wurde erstellt.');
    } catch {
      setError('Die API ist gerade nicht erreichbar.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="register-heading">
      <h2 id="register-heading">Konto erstellen</h2>

      <form className="comment-form" onSubmit={handleSubmit}>
        <label htmlFor="register-email">E-Mail-Adresse</label>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <label htmlFor="register-password">Passwort (12–128 Zeichen)</label>
        <input
          id="register-password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={12}
          maxLength={128}
          required
        />

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Wird registriert …' : 'Registrieren'}
        </button>

        {error && <p role="alert">{error}</p>}
        {success && <p role="status">{success}</p>}
      </form>
    </section>
  );
}
