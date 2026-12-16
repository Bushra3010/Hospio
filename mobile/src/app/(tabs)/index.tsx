import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/Text';
import { Btn, Card, ErrorBox, IconTile, Loading, SafeTop, Screen, StatCard, s } from '@/components/ui';
import { HeroBanner } from '@/components/HeroBanner';
import { PostCard } from '@/components/cards';
import { LANGS, useI18n } from '@/lib/i18n';
import { useFetch } from '@/lib/hooks';
import { colors, radius } from '@/lib/theme';
import { ROLES, ROLE_ICONS } from '@/lib/locum';
import type { Post, Stats } from '@/lib/types';

export default function Home() {
  const { t, lang, setLang } = useI18n();
  const stats = useFetch<Stats>('/stats');
  const posts = useFetch<Post[]>('/posts', { sort: 'latest', limit: 5 });

  return (
    <SafeTop crumb={t('home')} right={
      <View style={{ flexDirection: 'row', gap: 2 }}>
        {LANGS.map((l) => (
          <Pressable key={l.code} onPress={() => setLang(l.code)}
            style={{ paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10, backgroundColor: lang === l.code ? colors.primary : 'transparent' }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: lang === l.code ? '#fff' : colors.muted }}>{l.label}</Text>
          </Pressable>
        ))}
      </View>
    }>
      <Screen refreshing={posts.loading && !!posts.data} onRefresh={() => { posts.reload(); stats.reload(); }}>
        <HeroBanner />

        <View style={{ gap: 6 }}>
          <Text style={[s.h1, { fontSize: 26 }]}>{t('heroTitle')}</Text>
          <Text style={[s.muted, { fontSize: 15 }]}>{t('heroSub')}</Text>
        </View>

        {/* The two sides of the app: post a requirement, or find work. */}
        <Pressable onPress={() => router.push('/post')} accessibilityRole="button"
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18 }, pressed && { opacity: 0.9 }]}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="add" size={28} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>{t('postCta')}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>{t('postCtaSub')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#fff" />
        </Pressable>
        <Card onPress={() => router.push('/find')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <IconTile icon="search" size={48} />
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{t('findCta')}</Text>
            <Text style={s.muted}>{t('findCtaSub')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.placeholder} />
        </Card>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <StatCard compact icon="briefcase-outline" label={t('statsOpen')} value={stats.data?.open ?? '–'} onPress={() => router.push('/find')} />
          </View>
          <View style={{ flex: 1 }}>
            <StatCard compact icon="flash-outline" fg={colors.accent} bg={colors.accentSoft} label={t('statsToday')} value={stats.data?.today ?? '–'}
              onPress={() => router.push({ pathname: '/find', params: { date: 'today' } })} />
          </View>
        </View>

        <Text style={[s.h2, { marginTop: 4 }]}>{t('whoNeeded')}</Text>
        <View style={[s.wrap, { gap: 10 }]}>
          {ROLES.map((r) => (
            <Pressable key={r} onPress={() => router.push({ pathname: '/find', params: { role: r } })}
              style={({ pressed }) => [s.card, { width: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', padding: 10, gap: 10 }, pressed && { opacity: 0.85 }]}>
              <IconTile icon={ROLE_ICONS[r]} size={38} />
              <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: colors.text }} numberOfLines={2}>{t(`role_${r}` as any)}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <Text style={[s.h2, { flex: 1 }]}>{t('latest')}</Text>
          <Btn small variant="ghost" title={t('viewAll')} onPress={() => router.push('/find')} />
        </View>
        {posts.error ? <ErrorBox message={posts.error} onRetry={posts.reload} /> : null}
        {posts.loading && !posts.data ? <Loading /> : posts.data?.map((p) => <PostCard key={p.id} post={p} />)}

        <Text style={[s.h2, { marginTop: 4 }]}>{t('howItWorks')}</Text>
        {([['how1', 'how1Sub', 'create-outline'], ['how2', 'how2Sub', 'eye-outline'], ['how3', 'how3Sub', 'call-outline']] as const)
          .map(([title, sub, ic], i) => (
            <Card key={title} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <IconTile icon={ic} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={[s.metaText, { fontWeight: '700' }]}>{i + 1}</Text>
                <Text style={s.h3}>{t(title)}</Text>
                <Text style={s.muted}>{t(sub)}</Text>
              </View>
            </Card>
          ))}
      </Screen>
    </SafeTop>
  );
}
