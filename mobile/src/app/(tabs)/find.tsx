import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/Text';
import { Btn, Empty, ErrorBox, Loading, PageTitle, SafeTop, Screen, Select, s } from '@/components/ui';
import { PostCard } from '@/components/cards';
import { ChipRow, FilterModal, SearchBar } from '@/components/FilterModal';
import { useFetch } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { CITIES, ROLES } from '@/lib/locum';
import type { Post } from '@/lib/types';

const EMPTY = { role: '', city: '', date: '', sort: 'soonest' };

export default function FindScreen() {
  const params = useLocalSearchParams<{ role?: string; date?: string }>();
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [f, setF] = useState({ ...EMPTY, role: params.role ?? '', date: params.date ?? '' });
  const [open, setOpen] = useState(false);

  // Arriving from the home screen with a role or day: adopt it during render
  // (React's recommended way to reset state when an input changes).
  const [seen, setSeen] = useState({ role: params.role, date: params.date });
  if (seen.role !== params.role || seen.date !== params.date) {
    setSeen({ role: params.role, date: params.date });
    setF((x) => ({ ...x, role: params.role ?? x.role, date: params.date ?? x.date }));
  }

  const posts = useFetch<Post[]>('/posts', { q: query, ...f });
  const set = (k: keyof typeof EMPTY) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? '' }));
  const active = [f.role, f.city].filter(Boolean).length;

  return (
    <SafeTop crumb={t('find')}>
      <Screen refreshing={posts.loading && !!posts.data} onRefresh={posts.reload}>
        <PageTitle title={t('findTitle')} subtitle={t('findSub')} />
        <SearchBar value={q} onChange={setQ} onSubmit={() => setQuery(q)} onOpenFilters={() => setOpen(true)}
          activeCount={active} placeholder={t('searchPlaceholder')} />
        <ChipRow value={f.date} onChange={set('date')}
          options={[{ value: '', label: t('anyDay') }, { value: 'today', label: t('today') }, { value: 'tomorrow', label: t('tomorrow') }, { value: 'week', label: t('thisWeek') }]} />
        <ChipRow value={f.role} onChange={set('role')}
          options={[{ value: '', label: t('allRoles') }, ...ROLES.map((r) => ({ value: r, label: t(`role_${r}` as any) }))]} />
        <ChipRow value={f.sort} onChange={set('sort')}
          options={[{ value: 'soonest', label: t('sortSoonest') }, { value: 'pay', label: t('sortPay') }, { value: 'latest', label: t('sortLatest') }]} />
        <Text style={s.metaText}>{posts.data ? `${posts.data.length} ${t('found')}` : ' '}</Text>
        {posts.error ? <ErrorBox message={posts.error} onRetry={posts.reload} /> : null}
        {posts.loading && !posts.data ? <Loading /> : posts.data?.length === 0 ? (
          <Empty icon="calendar-outline" title={t('noResults')} subtitle={t('noResultsSub')}
            action={<Btn small variant="secondary" title={t('clearFilters')} onPress={() => { setF(EMPTY); setQ(''); setQuery(''); }} />} />
        ) : posts.data?.map((p) => <PostCard key={p.id} post={p} />)}
      </Screen>

      <FilterModal visible={open} onClose={() => { setOpen(false); setQuery(q); }} onClear={() => setF(EMPTY)}>
        <Select label={t('role')} value={f.role} placeholder={t('allRoles')} onChange={set('role')}
          options={ROLES.map((r) => ({ value: r, label: t(`role_${r}` as any) }))} />
        <Select label={t('city')} value={f.city} placeholder={t('allCities')} onChange={set('city')} options={CITIES} />
      </FilterModal>
    </SafeTop>
  );
}
