import React from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Btn, Card, Empty, ErrorBox, Loading, Meta, Screen, StatusBadge, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { api } from '@/lib/api';
import { confirm, notify } from '@/lib/notify';
import { niceDate, rupees } from '@/lib/format';

interface Booking {
  id: string; status: string; shift_id: string; title: string; date: string; timing: string;
  start_time?: string; end_time?: string; pay: number; location: string; org_name: string;
}

export default function Bookings() {
  const list = useFetch<Booking[]>('/me/bookings');
  const cancel = async (b: Booking) => {
    if (!(await confirm('Cancel this shift?', `${b.title} on ${niceDate(b.date)}`, 'Cancel shift'))) return;
    try { await api.patch(`/bookings/${b.id}`, { status: 'cancelled' }); list.reload(); } catch (e: any) { notify('Could not cancel', e.message); }
  };
  if (list.loading && !list.data) return <Loading />;
  return (
    <Screen refreshing={list.loading} onRefresh={list.reload}>
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.data?.length === 0 && (
        <Empty icon="calendar-outline" title="No locum shifts yet" subtitle="Pick up extra shifts at hospitals near you."
          action={<Btn small title="Find shifts" onPress={() => router.push('/locum')} />} />
      )}
      {list.data?.map((b) => (
        <Card key={b.id} style={{ gap: 8 }} onPress={() => router.push(`/shifts/${b.shift_id}`)}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>{b.title}</Text>
              <Text style={s.muted}>{b.org_name}</Text>
            </View>
            <StatusBadge status={b.status} />
          </View>
          <View style={[s.wrap, { gap: 12 }]}>
            <Meta icon="calendar-outline" text={niceDate(b.date)} />
            <Meta icon="time-outline" text={`${b.timing}${b.start_time ? ` ${b.start_time}–${b.end_time ?? ''}` : ''}`} />
            <Meta icon="cash-outline" text={rupees(b.pay)} />
            <Meta icon="location-outline" text={b.location} />
          </View>
          {(b.status === 'requested' || b.status === 'confirmed') && (
            <Btn small variant="danger" title="Cancel" onPress={() => cancel(b)} style={{ alignSelf: 'flex-start' }} />
          )}
        </Card>
      ))}
    </Screen>
  );
}
