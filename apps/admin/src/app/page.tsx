/**
 * Phase 1 holding page. The real admin panel (sign-in with MFA, content editing,
 * review, publish, rollback) is built in phase 3; until then this page says so
 * plainly instead of pretending.
 */
export default function Home() {
  return (
    <main className="page">
      <h1>Scaffold admin</h1>
      <p>
        The admin panel isn&apos;t built yet. Content editing, review and publishing arrive in phase
        3 of the build.
      </p>
    </main>
  );
}
