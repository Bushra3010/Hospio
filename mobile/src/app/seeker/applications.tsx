import React from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Btn, Card, Empty, ErrorBox, Loading, Screen, StatusBadge, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { api } from '@/lib/api';
import { confirm, notify } from '@/lib/notify';
import { ago } from '@/lib/format';
import { colors } from '@/lib/theme';

interface App {
  id: string; status: string; created_at: string; updated_at: string; job_id: string; title: string;
  location: string; job_type: string; job_status: string; org_name: string;
}

const STEPS = ['applied', 'reviewed', 'shortlisted', 'hired'];

export default function Applications() {
  const apps = useFetch<App[]>('/me/applications');

  const withdraw = async (a: App) => {
    if (!(await confirm('Withdraw application?', `Your application for ${a.title} will be removed.`, 'Withdraw'))) return;
    try { await api.del(`/applications/${a.id}`); apps.reload(); } catch (e: any) { notify('Could not withdraw', e.message); }
  };

  if (apps.loading && !apps.data) return <Loading />;
  return (
    <Screen refreshing={apps.loading} onRefresh={apps.reload}>
      {apps.error && <ErrorBox message={apps.error} onRetry={apps.reload} />}
      {apps.data?.length === 0 && (
        <Empty icon="document-text-outline" title="No applications yet" subtitle="Find a job and apply in minutes."
          action={<Btn small title="Browse jobs" onPress={() => router.push('/jobs')} />} />
      )}
      {apps.data?.map((a) => {
        const stepIndex = STEPS.indexOf(a.status);
        return (
          <Card key={a.id} style={{ gap: 10 }} onPress={() => router.push(`/jobs/${a.job_id}`)}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>{a.title}</Text>
                <Text style={s.muted}>{a.org_name} · {a.location}</Text>
              </View>
              <StatusBadge status={a.status} />
            </View>
            {a.status !== 'rejected' ? (
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {STEPS.map((st, i) => (
                  <View key={st} style={{ flex: 1, gap: 4 }}>
                    <View style={{ height: 5, borderRadius: 3, backgroundColor: i <= stepIndex ? colors.success : colors.border }} />
                    <Text style={{ fontSize: 11, color: i <= stepIndex ? colors.success : colors.muted }}>{st[0].toUpperCase() + st.slice(1)}</Text>
                  </View>
                ))}
              </View>
            ) : <Text style={[s.muted, { color: colors.danger }]}>The hospital did not move forward with this application.</Text>}
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[s.metaText, { flex: 1 }]}>Applied {ago(a.created_at)} · updated {ago(a.updated_at)}</Text>
              {(a.status === 'applied' || a.status === 'reviewed') && (
                <Btn small variant="danger" title="Withdraw" onPress={() => withdraw(a)} />
              )}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
