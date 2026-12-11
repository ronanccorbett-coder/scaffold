/**
 * Crash and error reporting (Sentry). Does nothing until EXPO_PUBLIC_SENTRY_DSN
 * is set, so local development works without an account.
 */
import * as Sentry from '@sentry/react-native';

import { env } from './env';
import { scrubText } from './privacy';

export const monitoringEnabled = Boolean(env.sentryDsn);

export function initMonitoring(): void {
  if (!env.sentryDsn) return;
  Sentry.init({
    dsn: env.sentryDsn,
    environment: env.appEnv,
    sendDefaultPii: false,
    beforeSend(event) {
      // Keep only the anonymous user id; never names or emails.
      if (event.user) event.user = event.user.id ? { id: event.user.id } : undefined;
      if (event.message) event.message = scrubText(event.message);
      for (const ex of event.exception?.values ?? []) {
        if (ex.value) ex.value = scrubText(ex.value);
      }
      return event;
    },
    beforeBreadcrumb(crumb) {
      if (crumb.message) crumb.message = scrubText(crumb.message);
      return crumb;
    },
  });
}

export function reportError(error: unknown, context?: Record<string, string>): void {
  if (!monitoringEnabled) {
    console.error(error, context);
    return;
  }
  Sentry.captureException(error, context ? { extra: context } : undefined);
}

export const wrapRoot = Sentry.wrap;
