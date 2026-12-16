import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Btn, ErrorBox, Field, Loading, Screen, Select } from '@/components/ui';
import { useMeta } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { goBack } from '@/lib/nav';
import { isoDate, niceDate } from '@/lib/format';
import type { Shift } from '@/lib/types';

const blank = {
  title: '', specialization: '', location: '', date: isoDate(1), timing: 'Morning', start_time: '08:00', end_time: '14:00',
  pay: '', slots: '1', description: '',
};

export default function ShiftForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const nav = useNavigation();
  const { org } = useAuth();
  const meta = useMeta();
  const [f, setF] = useState({ ...blank, location: org?.city ?? '' });
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { nav.setOptions({ title: id ? 'Edit shift' : 'Post a locum shift' }); }, [id, nav]);
  useEffect(() => {
    if (!id) return;
    api.get<Shift>(`/shifts/${id}`).then((sh) => setF({
      title: sh.title, specialization: sh.specialization, location: sh.location, date: sh.date, timing: sh.timing,
      start_time: sh.start_time ?? '', end_time: sh.end_time ?? '', pay: String(sh.pay), slots: String(sh.slots), description: sh.description ?? '',
    })).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [id]);

  const set = (k: keyof typeof blank) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? '' }));
  const days = Array.from({ length: 30 }, (_, i) => isoDate(i)).map((d) => ({ value: d, label: niceDate(d) }));
  if (f.date && !days.some((d) => d.value === f.date)) days.unshift({ value: f.date, label: niceDate(f.date) });

  const save = async () => {
    setError(null); setBusy(true);
    try {
      if (id) await api.put(`/shifts/${id}`, f); else await api.post('/shifts', f);
      notify(id ? 'Shift updated' : 'Shift posted');
      goBack();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  if (loading) return <Loading />;
  return (
    <Screen>
      {error && <ErrorBox message={error} />}
      <Field label="Shift title *" value={f.title} onChangeText={set('title')} placeholder="e.g. Night duty – ICU Nurse" />
      <Select label="Specialization *" value={f.specialization} options={meta?.specializations ?? []} onChange={set('specialization')} placeholder="Choose" allowClear={false} />
      <Select label="Location *" value={f.location} options={meta?.locations ?? []} onChange={set('location')} placeholder="Choose" allowClear={false} />
      <Select label="Date *" value={f.date} options={days} onChange={set('date')} allowClear={false} />
      <Select label="Timing *" value={f.timing} options={meta?.shiftTimings ?? []} onChange={set('timing')} allowClear={false} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Start (HH:MM)" value={f.start_time} onChangeText={set('start_time')} /></View>
        <View style={{ flex: 1 }}><Field label="End (HH:MM)" value={f.end_time} onChangeText={set('end_time')} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Pay per shift (₹) *" value={f.pay} onChangeText={set('pay')} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Slots" value={f.slots} onChangeText={set('slots')} keyboardType="number-pad" /></View>
      </View>
      <Field label="Description" value={f.description} onChangeText={set('description')} multiline />
      <Btn title={id ? 'Save changes' : 'Publish shift'} onPress={save} loading={busy} />
    </Screen>
  );
}
