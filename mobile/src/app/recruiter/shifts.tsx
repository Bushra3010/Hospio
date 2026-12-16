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
import { niceDate, rupees } from '@/lib/format';
import type { Shift } from '@/lib/types';

export default function RecruiterShifts() {
  const list = useFetch<Shift[]>('/recruiter/shifts');
  const toggle = async (sh: Shift) => {
    try { await api.patch(`/shifts/${sh.id}/status`, { status: sh.status === 'open' ? 'closed' : 'open' }); list.reload(); }
    catch (e: any) { notify('Could not update', e.message); }
  };
  if (list.loading && !list.data) return <Loading />;
  return (
    <Screen refreshing={list.loading} onRefresh={list.reload}>
      <Btn icon="add" title="Post a locum shift" onPress={() => router.push('/recruiter/shift-form')} />
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.data?.length === 0 && <Empty icon="calendar-outline" title="No shifts yet" subtitle="Fill a vacant shift in hours." />}
      {list.data?.map((sh) => (
        <Card key={sh.id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>{sh.title}</Text>
              <Text style={s.muted}>{niceDate(sh.date)} · {sh.timing} · {rupees(sh.pay)}</Text>
            </View>
            <StatusBadge status={sh.status} />
          </View>
          <View style={[s.wrap, { alignItems: 'center' }]}>
            <Meta icon="people-outline" text={`${sh.filled}/${sh.slots} confirmed`} />
            {!!sh.pending && <Badge label={`${sh.pending} pending`} fg="#fff" bg={colors.accent} />}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn small title="Requests" icon="people-outline" style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/recruiter/shift-bookings', params: { shiftId: sh.id } })} />
            <Btn small variant="secondary" title="Edit" icon="create-outline"
              onPress={() => router.push({ pathname: '/recruiter/shift-form', params: { id: sh.id } })} />
            <Btn small variant={sh.status === 'open' ? 'danger' : 'secondary'} title={sh.status === 'open' ? 'Close' : 'Reopen'} onPress={() => toggle(sh)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
