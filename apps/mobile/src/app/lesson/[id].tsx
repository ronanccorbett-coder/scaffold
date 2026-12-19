/** A lesson, full screen. The lesson comes from the release stored on the phone (src/content). */
import { findLesson } from '@scaffold/content-schema';
import { router, useLocalSearchParams } from 'expo-router';

import { LessonPlayer } from '@/components/lesson/LessonPlayer';
import { StatusScreen } from '@/components/StatusScreen';
import { useContent } from '@/content/useContent';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bundle, loading, refresh } = useContent();
  if (loading) return <StatusScreen kind="loading" />;
  const found = findLesson(bundle, String(id));
  if (!found) {
    return (
      <StatusScreen
        kind="error"
        message="This lesson isn't available right now. It may have been updated. Go back and pick it again."
        onRetry={refresh}
        onSecondary={{ label: 'Back', onPress: () => router.back() }}
      />
    );
  }
  // Keyed by lesson ID: if new content arrives mid-lesson, the lesson in progress carries on unchanged.
  return <LessonPlayer key={found.lesson.id} lesson={found.lesson} onExit={() => router.back()} />;
}
