import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Btn, ErrorBox, Field, Loading, Screen, Select } from '@/components/ui';
import { useMeta } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { goBack } from '@/lib/nav';
import { isoDate } from '@/lib/format';
import type { Job } from '@/lib/types';

const blank = {
  title: '', specialization: '', location: '', exp_min: '0', exp_max: '2', salary_min: '', salary_max: '', openings: '1',
  job_type: 'Full-time', description: '', requirements: '', benefits: '', apply_by: isoDate(30),
};

export default function JobForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const nav = useNavigation();
  const { org } = useAuth();
  const meta = useMeta();
  const [f, setF] = useState({ ...blank, location: org?.city ?? '' });
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { nav.setOptions({ title: id ? 'Edit job' : 'Post a job' }); }, [id, nav]);
  useEffect(() => {
    if (!id) return;
    api.get<Job>(`/jobs/${id}`).then((j) => {
      setF({
        title: j.title, specialization: j.specialization, location: j.location, exp_min: String(j.exp_min), exp_max: String(j.exp_max),
        salary_min: j.salary_min?.toString() ?? '', salary_max: j.salary_max?.toString() ?? '', openings: String(j.openings),
        job_type: j.job_type, description: j.description ?? '', requirements: j.requirements.join('\n'), benefits: j.benefits.join('\n'),
        apply_by: j.apply_by ?? '',
      });
    }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [id]);

  const set = (k: keyof typeof blank) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? '' }));

  const save = async () => {
    setError(null); setBusy(true);
    try {
      if (id) await api.put(`/jobs/${id}`, f); else await api.post('/jobs', f);
      notify(id ? 'Job updated' : 'Job posted', id ? undefined : 'Your vacancy is now live.');
      goBack();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  if (loading) return <Loading />;
  return (
    <Screen>
      {error && <ErrorBox message={error} />}
      <Field label="Job title *" value={f.title} onChangeText={set('title')} placeholder="e.g. Staff Nurse – ICU" />
      <Select label="Specialization *" value={f.specialization} options={meta?.specializations ?? []} onChange={set('specialization')} placeholder="Choose" allowClear={false} />
      <Select label="Location *" value={f.location} options={meta?.locations ?? []} onChange={set('location')} placeholder="Choose" allowClear={false} />
      <Select label="Job type" value={f.job_type} options={meta?.jobTypes ?? []} onChange={set('job_type')} allowClear={false} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Min exp (yrs)" value={f.exp_min} onChangeText={set('exp_min')} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Max exp (yrs)" value={f.exp_max} onChangeText={set('exp_max')} keyboardType="number-pad" /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Min salary (LPA)" value={f.salary_min} onChangeText={set('salary_min')} keyboardType="decimal-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Max salary (LPA)" value={f.salary_max} onChangeText={set('salary_max')} keyboardType="decimal-pad" /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Openings" value={f.openings} onChangeText={set('openings')} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Apply by" value={f.apply_by} onChangeText={set('apply_by')} placeholder="YYYY-MM-DD" /></View>
      </View>
      <Field label="Job description" value={f.description} onChangeText={set('description')} multiline />
      <Field label="Requirements" value={f.requirements} onChangeText={set('requirements')} multiline hint="One per line" />
      <Field label="Benefits" value={f.benefits} onChangeText={set('benefits')} multiline hint="One per line" />
      <Btn title={id ? 'Save changes' : 'Publish job'} onPress={save} loading={busy} />
    </Screen>
  );
}
