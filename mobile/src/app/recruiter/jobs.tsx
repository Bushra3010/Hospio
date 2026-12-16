import React from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Badge, Btn, Card, Empty, ErrorBox, Loading, Meta, Screen, StatusBadge, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { colors } from '@/lib/theme';
import { ago, plural } from '@/lib/format';
import type { Job } from '@/lib/types';

export default function RecruiterJobs() {
  const jobs = useFetch<Job[]>('/recruiter/jobs');
  const toggle = async (j: Job) => {
    try { await api.patch(`/jobs/${j.id}/status`, { status: j.status === 'open' ? 'closed' : 'open' }); jobs.reload(); }
    catch (e: any) { notify('Could not update', e.message); }
  };
  if (jobs.loading && !jobs.data) return <Loading />;
  return (
    <Screen refreshing={jobs.loading} onRefresh={jobs.reload}>
      <Btn icon="add" title="Post a new job" onPress={() => router.push('/recruiter/job-form')} />
      {jobs.error && <ErrorBox message={jobs.error} onRetry={jobs.reload} />}
      {jobs.data?.length === 0 && <Empty icon="briefcase-outline" title="No job posts yet" subtitle="Post your first vacancy to start receiving applications." />}
      {jobs.data?.map((j) => (
        <Card key={j.id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.h3} onPress={() => router.push(`/jobs/${j.id}`)}>{j.title}</Text>
              <Text style={s.muted}>{j.specialization} · {j.location} · {ago(j.created_at)}</Text>
            </View>
            <StatusBadge status={j.status} />
          </View>
          <View style={[s.wrap, { alignItems: 'center' }]}>
            <Meta icon="people-outline" text={plural(j.applicant_count ?? 0, 'applicant')} />
            {!!j.new_count && <Badge label={`${j.new_count} new`} fg="#fff" bg={colors.accent} />}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn small title="Applicants" icon="people-outline" style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/recruiter/applicants', params: { jobId: j.id } })} />
            <Btn small variant="secondary" title="Edit" icon="create-outline"
              onPress={() => router.push({ pathname: '/recruiter/job-form', params: { id: j.id } })} />
            <Btn small variant={j.status === 'open' ? 'danger' : 'secondary'} title={j.status === 'open' ? 'Close' : 'Reopen'} onPress={() => toggle(j)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
