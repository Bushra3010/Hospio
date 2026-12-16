import React, { useState } from 'react';
import {
  Switch, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Btn, ErrorBox, Empty, Field, Loading, SafeTop, Screen, Select, s } from '@/components/ui';
import { ShiftCard } from '@/components/cards';
import { ChipRow, FilterModal, SearchBar } from '@/components/FilterModal';
import { useFetch, useMeta } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { isoDate, niceDate } from '@/lib/format';
import type { Shift } from '@/lib/types';

const EMPTY = { specialization: '', location: '', org_id: '', date: '', timing: '', min_pay: '', sort: 'soonest', open_only: '' };

export default function LocumScreen() {
  const { t } = useI18n();
  const { user } = useAuth();
  const meta = useMeta();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [f, setF] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const shifts = useFetch<Shift[]>('/shifts', { q: query, ...f });
  const set = (k: keyof typeof EMPTY) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? '' }));
  const active = Object.entries(f).filter(([k, v]) => k !== 'sort' && v).length;
  const nextDays = Array.from({ length: 14 }, (_, i) => isoDate(i)).map((d) => ({ value: d, label: niceDate(d) }));

  return (
    <SafeTop crumb={t('locum')}>
      <Screen refreshing={shifts.loading && !!shifts.data} onRefresh={shifts.reload}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={s.h1}>{t('locum')}</Text>
            <Text style={s.muted}>Find temporary healthcare shifts by specialty, location, date, timing and pay.</Text>
          </View>
        </View>
        {user?.role === 'recruiter' && (
          <Btn icon="add-circle-outline" title="Post a locum shift" onPress={() => router.push('/recruiter/shift-form')} />
        )}
        <SearchBar value={q} onChange={setQ} onSubmit={() => setQuery(q)} onOpenFilters={() => setOpen(true)}
          activeCount={active} placeholder="Shift or hospital" />
        <ChipRow value={f.sort as 'soonest' | 'pay' | 'latest'} onChange={set('sort')}
          options={[{ value: 'soonest', label: 'Soonest' }, { value: 'pay', label: 'Highest pay' }, { value: 'latest', label: 'Latest' }]} />
        <Text style={s.metaText}>{shifts.data ? `${shifts.data.length} ${t('shiftsFound')}` : ' '}</Text>
        {shifts.error ? <ErrorBox message={shifts.error} onRetry={shifts.reload} /> : null}
        {shifts.loading && !shifts.data ? <Loading /> : shifts.data?.length === 0 ? (
          <Empty icon="calendar-outline" title="No shifts match your search" subtitle={t('noResultsSub')} />
        ) : shifts.data?.map((sh) => <ShiftCard key={sh.id} shift={sh} />)}
      </Screen>

      <FilterModal visible={open} onClose={() => { setOpen(false); setQuery(q); }} onClear={() => setF(EMPTY)}>
        <Select label="Specialization" value={f.specialization} options={meta?.specializations ?? []} onChange={set('specialization')} placeholder="All" />
        <Select label="Location" value={f.location} options={meta?.locations ?? []} onChange={set('location')} placeholder="All" />
        <Select label="Hospital" value={f.org_id} options={(meta?.hospitals ?? []).map((h) => ({ value: h.id, label: h.name }))}
          onChange={set('org_id')} placeholder="All" />
        <Select label="Date" value={f.date} options={nextDays} onChange={set('date')} placeholder="Any date" />
        <Select label="Shift timing" value={f.timing} options={meta?.shiftTimings ?? []} onChange={set('timing')} />
        <Field label="Min. pay (₹)" value={f.min_pay} onChangeText={set('min_pay')} keyboardType="number-pad" placeholder="e.g. 2000" />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.label}>Only shifts with open slots</Text>
          <Switch value={f.open_only === '1'} onValueChange={(v) => set('open_only')(v ? '1' : '')} trackColor={{ true: colors.primary }} />
        </View>
      </FilterModal>
    </SafeTop>
  );
}
