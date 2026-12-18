import { LoginButton } from './LoginButton';

export const metadata = { title: 'Log in · Scaffold admin' };

export default function LoginPage() {
  return (
    <main className="narrow">
      <h1>Scaffold admin</h1>
      <p>For lesson authors, reviewers and publishers only.</p>
      <LoginButton />
      <p className="muted">
        After Google, you&apos;ll enter a 6-digit code from your authenticator app.
      </p>
    </main>
  );
}
