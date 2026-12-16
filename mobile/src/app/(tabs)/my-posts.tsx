import React from 'react';
import { router } from 'expo-router';
import { Btn, Empty, ErrorBox, Loading, PageTitle, SafeTop, Screen } from '@/components/ui';
import { PostCard } from '@/components/cards';
import { useAuth } from '@/lib/auth';
import { useFetch } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import type { Post } from '@/lib/types';

export default function MyPostsScreen() {
  const { user } = useAuth();
  const { t } = useI18n();
  const posts = useFetch<Post[]>(user ? '/posts/mine' : null);

  return (
    <SafeTop crumb={t('myPosts')}>
      <Screen refreshing={posts.loading && !!posts.data} onRefresh={posts.reload}>
        <PageTitle title={t('myPosts')} subtitle={t('myPostsSub')} />
        {!user ? (
          <Empty icon="lock-closed-outline" title={t('loginToSee')}
            action={<Btn small title={t('login')} onPress={() => router.push('/login')} />} />
        ) : posts.error ? <ErrorBox message={posts.error} onRetry={posts.reload} />
          : posts.loading && !posts.data ? <Loading />
            : posts.data?.length === 0 ? (
              <Empty icon="document-text-outline" title={t('noPosts')} subtitle={t('noPostsSub')}
                action={<Btn small icon="add" title={t('postCta')} onPress={() => router.push('/post')} />} />
            ) : posts.data?.map((p) => <PostCard key={p.id} post={p} />)}
      </Screen>
    </SafeTop>
  );
}
