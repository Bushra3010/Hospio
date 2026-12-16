import React, { useState } from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { ErrorBox, Empty, Field, Loading, SafeTop, Screen, Select, Btn, s } from '@/components/ui';
import { JobCard } from '@/components/cards';
import { ChipRow, FilterModal, SearchBar } from '@/components/FilterModal';
import { useFetch, useMeta } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import type { Job } from '@/lib/types';

const EMPTY = { specialization: '', location: '', org_id: '', experience: '', min_salary: '', job_type: '', sort: 'latest' };

export default function JobsScreen() {
  const params = useLocalSearchParams<{ q?: string; specialization?: string }>();
  const { t } = useI18n();
  const { user } = useAuth();
  const meta = useMeta();
  const [q, setQ] = useState(params.q ?? '');
  const [query, setQuery] = useState(params.q ?? '');
  const [f, setF] = useState({ ...EMPTY, specialization: params.specialization ?? '' });
  const [open, setOpen] = useState(false);

  // Arriving from the home screen with a new search or specialization: adopt it during render
  // (React's recommended way to reset state when an input changes).
  const [seen, setSeen] = useState({ q: params.q, sp: params.specialization });
  if (seen.q !== params.q || seen.sp !== params.specialization) {
    setSeen({ q: params.q, sp: params.specialization });
    if (params.q !== undefined) { setQ(params.q); setQuery(params.q); }
    if (params.specialization !== undefined) setF((x) => ({ ...x, specialization: params.specialization ?? '' }));
  }

  const jobs = useFetch<Job[]>('/jobs', { q: query, ...f });
  const set = (k: keyof typeof EMPTY) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? '' }));
  const active = Object.entries(f).filter(([k, v]) => k !== 'sort' && v).length;

  const toggleSave = async (job: Job) => {
    if (!user) return router.push('/login');
    if (user.role !== 'seeker') return notify('Only job seekers can save jobs');
    try {
      if (job.is_saved) await api.del(`/jobs/${job.id}/save`);
      else await api.post(`/jobs/${job.id}/save`);
      jobs.setData((list) => list?.map((j) => (j.id === job.id ? { ...j, is_saved: !j.is_saved } : j)) ?? null);
    } catch (e: any) { notify('Could not save', e.message); }
  };

  return (
    <SafeTop crumb={t('jobs')}>
      <Screen refreshing={jobs.loading && !!jobs.data} onRefresh={jobs.reload}>
        <View>
          <Text style={s.h1}>{t('findJobs')}</Text>
          <Text style={s.muted}>{t('findJobsSub')}</Text>
        </View>
        <SearchBar value={q} onChange={setQ} onSubmit={() => setQuery(q)} onOpenFilters={() => setOpen(true)}
          activeCount={active} placeholder={t('searchPlaceholder')} />
        <ChipRow
          value={f.sort as 'latest' | 'salary' | 'experience'}
          onChange={set('sort')}
          options={[{ value: 'latest', label: 'Latest' }, { value: 'salary', label: 'Highest salary' }, { value: 'experience', label: 'Least experience' }]}
        />
        <Text style={s.metaText}>{jobs.data ? `${jobs.data.length} ${t('jobsFound')}` : ' '}</Text>
        {jobs.error ? <ErrorBox message={jobs.error} onRetry={jobs.reload} /> : null}
        {jobs.loading && !jobs.data ? <Loading /> : jobs.data?.length === 0 ? (
          <Empty title={t('noResults')} subtitle={t('noResultsSub')}
            action={<Btn small variant="secondary" title={t('clearFilters')} onPress={() => { setF(EMPTY); setQ(''); setQuery(''); }} />} />
        ) : jobs.data?.map((j) => <JobCard key={j.id} job={j} onToggleSave={toggleSave} />)}
      </Screen>

      <FilterModal visible={open} onClose={() => { setOpen(false); setQuery(q); }} onClear={() => setF(EMPTY)}>
        <Select label="Specialization" value={f.specialization} options={meta?.specializations ?? []} onChange={set('specialization')} placeholder="All" />
        <Select label="Location" value={f.location} options={meta?.locations ?? []} onChange={set('location')} placeholder="All" />
        <Select label="Hospital" value={f.org_id} options={(meta?.hospitals ?? []).map((h) => ({ value: h.id, label: h.name }))}
          onChange={set('org_id')} placeholder="All" />
        <Select label="Experience" value={f.experience} onChange={set('experience')}
          options={[{ value: '0-2', label: '0–2 years' }, { value: '3-5', label: '3–5 years' }, { value: '6-10', label: '6–10 years' }, { value: '10+', label: '10+ years' }]} />
        <Field label="Min. salary (LPA)" value={f.min_salary} onChangeText={set('min_salary')} keyboardType="decimal-pad" placeholder="e.g. 4" />
        <Select label="Job type" value={f.job_type} options={meta?.jobTypes ?? []} onChange={set('job_type')} />
      </FilterModal>
    </SafeTop>
  );
}
