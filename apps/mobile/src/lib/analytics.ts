/**
 * Product analytics (PostHog). Events only; no names or emails (prompt §11).
 * The full event list and what each property means lives in
 * docs/how-it-works/analytics.md; add events there first, then here.
 * Does nothing until EXPO_PUBLIC_POSTHOG_KEY is set.
 */
import PostHog from 'posthog-react-native';

import { env } from './env';
import { scrubProps, type SafeProps } from './privacy';

export type AnalyticsEvent =
  | 'app_open'
  | 'lesson_start'
  | 'exercise_answer'
  | 'lesson_complete'
  | 'lesson_quit'
  | 'streak_extended'
  | 'streak_freeze_used'
  | 'streak_lost'
  | 'signup_prompt_shown'
  | 'signup_completed'
  | 'reminder_opened'
  | 'paywall_viewed'
  | 'chest_earned'
  | 'chest_opened'
  | 'shop_viewed'
  | 'item_purchased'
  | 'freeze_purchased'
  | 'streak_repaired'
  | 'purchase_blocked_insufficient';

let client: PostHog | null = null;

export function initAnalytics(): void {
  if (!env.posthogKey || client) return;
  client = new PostHog(env.posthogKey, {
    host: env.posthogHost,
    captureAppLifecycleEvents: false,
    personProfiles: 'identified_only',
  });
  client.register({ app_env: env.appEnv });
}

export function track(event: AnalyticsEvent, props: SafeProps = {}): void {
  client?.capture(event, scrubProps(props));
}
