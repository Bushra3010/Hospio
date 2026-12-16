import React, { useState } from 'react';
import {
  Linking, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { useLocalSearchParams } from 'expo-router';
import { Avatar, Btn, Card, Empty, ErrorBox, Loading, Meta, Screen, StatusBadge, s } from '@/components/ui';
import { ChipRow } from '@/components/FilterModal';
import { useFetch } from '@/lib/hooks';
import { api, BASE_URL } from '@/lib/api';
import { notify } from '@/lib/notify';
import { ago } from '@/lib/format';

interface Applicant {
  id: string; status: string; cover_note?: string; created_at: string; user_id: string; name: string; email: string; phone?: string;
  headline?: string; specialization?: string; qualification?: string; experience_years?: number; city?: string;
  skills?: string; about?: string; has_resume: number;
}

const FILTERS = [
  { value: 'all', label: 'All' }, { value: 'applied', label: 'New' }, { value: 'reviewed', label: 'Reviewed' },
  { value: 'shortlisted', label: 'Shortlisted' }, { value: 'hired', label: 'Hired' }, { value: 'rejected', label: 'Rejected' },
] as const;

export default function Applicants() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const list = useFetch<Applicant[]>(`/jobs/${jobId}/applications`);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('all');
  const [open, setOpen] = useState<string | null>(null);

  const setStatus = async (a: Applicant, status: string) => {
    try {
      await api.patch(`/applications/${a.id}`, { status });
      list.setData((l) => l?.map((x) => (x.id === a.id ? { ...x, status } : x)) ?? null);
    } catch (e: any) { notify('Could not update', e.message); }
  };

  const expand = (a: Applicant) => {
    setOpen(open === a.id ? null : a.id);
    if (a.status === 'applied') setStatus(a, 'reviewed');
  };

  const resume = async (a: Applicant) => {
    try {
      const { url } = await api.get<{ url: string }>(`/users/${a.user_id}/resume-link`);
      Linking.openURL(BASE_URL + url);
    } catch (e: any) { notify('Could not open resume', e.message); }
  };

  if (list.loading && !list.data) return <Loading />;
  const shown = list.data?.filter((a) => filter === 'all' || a.status === filter) ?? [];

  return (
    <Screen refreshing={list.loading} onRefresh={list.reload}>
      <ChipRow options={FILTERS as any} value={filter} onChange={setFilter} />
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.data && shown.length === 0 && <Empty icon="people-outline" title="No applicants here yet" />}
      {shown.map((a) => (
        <Card key={a.id} style={{ gap: 10 }} onPress={() => expand(a)}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Avatar name={a.name} />
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>{a.name}</Text>
              <Text style={s.muted}>{a.headline || a.specialization || 'Healthcare professional'}</Text>
            </View>
            <StatusBadge status={a.status} />
          </View>
          <View style={[s.wrap, { gap: 12 }]}>
            {a.qualification ? <Meta icon="school-outline" text={a.qualification} /> : null}
            <Meta icon="briefcase-outline" text={`${a.experience_years ?? 0} yrs`} />
            {a.city ? <Meta icon="location-outline" text={a.city} /> : null}
            <Meta icon="time-outline" text={ago(a.created_at)} />
          </View>
          {open === a.id && (
            <View style={{ gap: 8 }}>
              {a.cover_note ? <Text style={s.body}>“{a.cover_note}”</Text> : null}
              {a.skills ? <Text style={s.muted}>Skills: {a.skills}</Text> : null}
              {a.about ? <Text style={s.muted}>{a.about}</Text> : null}
              <Text style={s.body}>{a.email}{a.phone ? ` · ${a.phone}` : ''}</Text>
              <View style={s.wrap}>
                {a.phone ? <Btn small variant="secondary" icon="call-outline" title="Call" onPress={() => Linking.openURL(`tel:${a.phone}`)} /> : null}
                <Btn small variant="secondary" icon="mail-outline" title="Email" onPress={() => Linking.openURL(`mailto:${a.email}`)} />
                {a.has_resume ? <Btn small variant="secondary" icon="document-outline" title="Resume" onPress={() => resume(a)} /> : null}
              </View>
              <View style={s.wrap}>
                <Btn small title="Shortlist" icon="star-outline" onPress={() => setStatus(a, 'shortlisted')} />
                <Btn small variant="secondary" title="Hire" icon="checkmark-done-outline" onPress={() => setStatus(a, 'hired')} />
                <Btn small variant="danger" title="Reject" icon="close-outline" onPress={() => setStatus(a, 'rejected')} />
              </View>
            </View>
          )}
        </Card>
      ))}
    </Screen>
  );
}
