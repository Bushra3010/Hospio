import React from 'react';
import {
  Linking, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { useLocalSearchParams } from 'expo-router';
import { Avatar, Btn, Card, Empty, ErrorBox, Loading, Screen, StatusBadge, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';

interface Req {
  id: string; status: string; note?: string; user_id: string; name: string; phone?: string; email: string;
  specialization?: string; qualification?: string; experience_years?: number;
}

export default function ShiftBookings() {
  const { shiftId } = useLocalSearchParams<{ shiftId: string }>();
  const list = useFetch<Req[]>(`/shifts/${shiftId}/bookings`);
  const setStatus = async (r: Req, status: 'confirmed' | 'declined') => {
    try { await api.patch(`/bookings/${r.id}`, { status }); list.reload(); } catch (e: any) { notify('Could not update', e.message); }
  };
  if (list.loading && !list.data) return <Loading />;
  return (
    <Screen refreshing={list.loading} onRefresh={list.reload}>
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.data?.length === 0 && <Empty icon="people-outline" title="No requests yet" subtitle="Professionals who request this shift appear here." />}
      {list.data?.map((r) => (
        <Card key={r.id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Avatar name={r.name} />
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>{r.name}</Text>
              <Text style={s.muted}>{[r.qualification, r.specialization, `${r.experience_years ?? 0} yrs`].filter(Boolean).join(' · ')}</Text>
            </View>
            <StatusBadge status={r.status} />
          </View>
          {r.note ? <Text style={s.body}>“{r.note}”</Text> : null}
          <View style={s.wrap}>
            {r.phone ? <Btn small variant="secondary" icon="call-outline" title="Call" onPress={() => Linking.openURL(`tel:${r.phone}`)} /> : null}
            {r.status === 'requested' && (
              <>
                <Btn small title="Confirm" icon="checkmark" onPress={() => setStatus(r, 'confirmed')} />
                <Btn small variant="danger" title="Decline" onPress={() => setStatus(r, 'declined')} />
              </>
            )}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
