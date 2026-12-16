import React, { useState } from 'react';
import {
  Pressable, ScrollView, View,
} from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Btn, Card, Chip, ErrorBox, IconTile, Loading, SafeTop, Screen, StatCard, TableCard, s } from '@/components/ui';
import { JobCard } from '@/components/cards';
import { LANGS, useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { useFetch } from '@/lib/hooks';
import { colors } from '@/lib/theme';
import type { Job } from '@/lib/types';

const FEATURED = ['Cardiology', 'Nursing', 'Pediatrics', 'Radiology', 'Physiotherapy', 'Pathology & Laboratory', 'Pharmacy', 'Orthopedics'];

export default function Home() {
  const { t, lang, setLang } = useI18n();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const stats = useFetch<{ liveJobs: number; verifiedHospitals: number; specializations: number }>('/stats');
  const jobs = useFetch<Job[]>('/jobs', { limit: 5 });
  const allJobs = useFetch<Job[]>('/jobs');
  const bySpec = Object.entries((allJobs.data ?? []).reduce<Record<string, number>>((acc, j) => {
    acc[j.specialization] = (acc[j.specialization] ?? 0) + 1; return acc;
  }, {})).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
  const today = new Date().toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { weekday: 'long', day: 'numeric', month: 'long' });

  const search = (params: Record<string, string>) => router.push({ pathname: '/jobs', params });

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
      <Screen refreshing={jobs.loading} onRefresh={() => { jobs.reload(); stats.reload(); allJobs.reload(); }}>
        <View style={{ gap: 10, paddingTop: 6 }}>
          <View style={{ flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6, backgroundColor: colors.successSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
            <Ionicons name="medkit-outline" size={13} color={colors.success} />
            <Text style={{ color: colors.success, fontSize: 12, fontWeight: '600' }}>{t('tagline')}</Text>
          </View>
          <Text style={[s.muted, { fontSize: 15 }]}>{today}</Text>
          <Text style={s.h1}>{t('heroTitle')}</Text>
          <Text style={s.muted}>{t('heroSub')}</Text>
        </View>

        <Card style={{ flexDirection: 'row', gap: 8, padding: 8, alignItems: 'center' }}>
          <Ionicons name="search" size={18} color={colors.muted} style={{ marginLeft: 6 }} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => search({ q })}
            placeholder={t('searchPlaceholder')}
            placeholderTextColor={colors.placeholder}
            returnKeyType="search"
            style={{ flex: 1, fontSize: 15, minHeight: 40, color: colors.text }}
          />
          <Btn small title={t('search')} onPress={() => search({ q })} />
        </Card>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {FEATURED.map((sp) => <Chip key={sp} label={sp} onPress={() => search({ specialization: sp })} />)}
        </ScrollView>

        <StatCard icon="briefcase-outline" label={t('liveVacancies')} value={stats.data?.liveJobs ?? '–'} note={t('liveNote')}
          onPress={() => router.push('/jobs')} />
        <StatCard icon="shield-checkmark-outline" fg={colors.purple} bg={colors.purpleSoft} label={t('verifiedHospitals')}
          value={stats.data?.verifiedHospitals ?? '–'} note={t('hospNote')} />
        <StatCard icon="medkit-outline" fg={colors.accent} bg={colors.accentSoft} label={t('specializations')}
          value={stats.data?.specializations ?? '–'} note={t('specNote')} />
        {bySpec.length > 0 && (
          <TableCard title={t('bySpec')} columns={[t('colSpec'), t('colJobs')]} rows={bySpec}
            onRowPress={(sp) => search({ specialization: sp })} />
        )}

        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>{t('latestVacancies')}</Text>
            <Text style={s.muted}>{t('latestSub')}</Text>
          </View>
          <Btn small variant="ghost" title={t('viewAll')} onPress={() => router.push('/jobs')} />
        </View>
        {jobs.error ? <ErrorBox message={jobs.error} onRetry={jobs.reload} /> : null}
        {jobs.loading && !jobs.data ? <Loading /> : jobs.data?.map((j) => <JobCard key={j.id} job={j} />)}

        <Card onPress={() => router.push('/locum')} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <IconTile icon="calendar-outline" />
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{t('locumTitle')}</Text>
            <Text style={s.muted}>{t('locumSub')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#A0AEC0" />
        </Card>
        <Card onPress={() => router.push('/marketplace')} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <IconTile icon="storefront-outline" fg={colors.teal} bg={colors.tealSoft} />
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{t('marketTitle')}</Text>
            <Text style={s.muted}>{t('marketSub')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#A0AEC0" />
        </Card>

        <Text style={[s.h2, { marginTop: 6 }]}>{t('howItWorks')}</Text>
        {([['step1', 'step1Sub', 'person-add-outline'], ['step2', 'step2Sub', 'search-outline'], ['step3', 'step3Sub', 'stats-chart-outline']] as const)
          .map(([title, sub, ic], i) => (
            <Card key={title} style={{ flexDirection: 'row', gap: 12 }}>
              <IconTile icon={ic} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={[s.metaText, { fontWeight: '700' }]}>Step {i + 1}</Text>
                <Text style={s.h3}>{t(title)}</Text>
                <Text style={s.muted}>{t(sub)}</Text>
              </View>
            </Card>
          ))}

        {!user && (
          <>
            <Card style={{ gap: 8 }}>
              <Text style={s.h3}>{t('forSeekers')}</Text>
              <Text style={s.muted}>{t('forSeekersSub')}</Text>
              <Btn title={t('joinSeeker')} onPress={() => router.push({ pathname: '/register', params: { role: 'seeker' } })} />
            </Card>
            <Card style={{ gap: 8, backgroundColor: colors.navy, borderColor: colors.navy }}>
              <Text style={[s.h3, { color: '#fff' }]}>{t('forHospitals')}</Text>
              <Text style={[s.muted, { color: colors.navyMuted }]}>{t('forHospitalsSub')}</Text>
              <Btn title={t('registerHospital')} variant="secondary" onPress={() => router.push({ pathname: '/register', params: { role: 'recruiter' } })} />
            </Card>
          </>
        )}
      </Screen>
    </SafeTop>
  );
}
