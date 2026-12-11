/** Friendly, plain-English sign-in errors (prompt §4.2). */
export class FriendlyError extends Error {
  constructor(
    public readonly friendly: string,
    cause?: unknown,
  ) {
    super(friendly, { cause });
  }
}

export const NOT_CONNECTED =
  "The app isn't connected to its server yet. If you're the developer, check apps/mobile/.env.";

export function toFriendlyMessage(
  error: unknown,
  fallback = 'Something went wrong signing in. Give it another go.',
): string {
  if (error instanceof FriendlyError) return error.friendly;
  const text = error instanceof Error ? error.message : String(error);
  if (/network|fetch|timed? ?out|offline/i.test(text)) {
    return "Can't reach the server. Check your signal and try again.";
  }
  return fallback;
}
