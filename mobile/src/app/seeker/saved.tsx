import React from 'react';
import { router } from 'expo-router';
import { Btn, Empty, ErrorBox, Loading, Screen } from '@/components/ui';
import { JobCard } from '@/components/cards';
import { useFetch } from '@/lib/hooks';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import type { Job } from '@/lib/types';

export default function Saved() {
  const jobs = useFetch<Job[]>('/me/saved');
  const unsave = async (job: Job) => {
    try {
      await api.del(`/jobs/${job.id}/save`);
      jobs.setData((l) => l?.filter((j) => j.id !== job.id) ?? null);
    } catch (e: any) { notify('Could not update', e.message); }
  };
  if (jobs.loading && !jobs.data) return <Loading />;
  return (
    <Screen refreshing={jobs.loading} onRefresh={jobs.reload}>
      {jobs.error && <ErrorBox message={jobs.error} onRetry={jobs.reload} />}
      {jobs.data?.length === 0 && (
        <Empty icon="bookmark-outline" title="No saved jobs" subtitle="Tap the bookmark on any job to save it for later."
          action={<Btn small title="Browse jobs" onPress={() => router.push('/jobs')} />} />
      )}
      {jobs.data?.map((j) => <JobCard key={j.id} job={j} onToggleSave={unsave} />)}
    </Screen>
  );
}
