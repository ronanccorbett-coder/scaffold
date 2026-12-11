/**
 * Removes anything that could identify a person before data leaves the phone
 * for Sentry or PostHog (prompt §11: no names or emails in analytics or crash reports).
 */
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const BLOCKED_KEYS = /(^|_)(email|name|first_name|firstname|phone|token|password)$/i;

export function scrubText(text: string): string {
  return text.replace(EMAIL, '[email]');
}

export type SafeProps = Record<string, string | number | boolean | null>;

export function scrubProps(props: SafeProps): SafeProps {
  const clean: SafeProps = {};
  for (const [key, value] of Object.entries(props)) {
    if (BLOCKED_KEYS.test(key)) continue;
    clean[key] = typeof value === 'string' ? scrubText(value) : value;
  }
  return clean;
}
