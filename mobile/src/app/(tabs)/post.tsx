import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/components/Text';
import { Btn, Card, IconTile, PageTitle, SafeTop, Screen, s } from '@/components/ui';
import { PostForm } from '@/components/PostForm';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export default function PostScreen() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [formKey, setFormKey] = useState(0);

  return (
    <SafeTop crumb={t('post')}>
      <Screen>
        <PageTitle title={t('postTitle')} subtitle={t('postSub')} />
        {user ? (
          <PostForm key={formKey} onSaved={(p) => {
            setFormKey((k) => k + 1); // blank form for the next post
            router.push({ pathname: '/posts/[id]', params: { id: p.id, created: '1' } });
          }} />
        ) : (
          <Card style={{ gap: 12, alignItems: 'center', paddingVertical: 28 }}>
            <IconTile icon="person-add-outline" size={56} />
            <Text style={[s.h2, { textAlign: 'center' }]}>{t('loginToPost')}</Text>
            <Text style={[s.muted, { textAlign: 'center' }]}>{t('loginToPostSub')}</Text>
            <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 6 }}>
              <Btn title={t('createAccount')} onPress={() => router.push('/register')} />
              <Btn title={t('login')} variant="secondary" onPress={() => router.push('/login')} />
            </View>
          </Card>
        )}
      </Screen>
    </SafeTop>
  );
}
