import React from 'react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { ErrorBox, Loading, Screen } from '@/components/ui';
import { PostForm } from '@/components/PostForm';
import { useFetch } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import type { Post } from '@/lib/types';

export default function EditPost() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const post = useFetch<Post>(`/posts/${id}`);
  return (
    <Screen>
      <Stack.Screen options={{ title: t('editTitle') }} />
      {post.error ? <ErrorBox message={post.error} onRetry={post.reload} />
        : !post.data ? <Loading />
          : <PostForm initial={post.data} onSaved={() => router.back()} />}
    </Screen>
  );
}
