import React, { useState } from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Badge, Btn, Card, ErrorBox, Field, Loading, Screen, StatusBadge, VerifiedBadge, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { colors } from '@/lib/theme';
import { niceDate, rupees } from '@/lib/format';
import type { Shift } from '@/lib/types';

export default function ShiftDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useI18n();
  const shift = useFetch<Shift>(`/shifts/${id}`);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (shift.loading && !shift.data) return <Loading />;
  if (shift.error || !shift.data) return <Screen><ErrorBox message={shift.error ?? 'Not found'} onRetry={shift.reload} /></Screen>;
  const sh = shift.data;
  const booked = sh.booking && sh.booking.status !== 'cancelled';

  const book = async () => {
    setBusy(true);
    try {
      await api.post(`/shifts/${sh.id}/book`, { note });
      await shift.reload();
      notify('Shift requested', `${sh.org_name} will confirm your shift. Track it under Account → My locum shifts.`);
    } catch (e: any) { notify('Could not request shift', e.message); } finally { setBusy(false); }
  };

  const rows: [keyof typeof Ionicons.glyphMap, string, string][] = [
    ['calendar-outline', 'Date', niceDate(sh.date)],
    ['time-outline', 'Timing', `${sh.timing}${sh.start_time ? ` (${sh.start_time}–${sh.end_time ?? ''})` : ''}`],
    ['location-outline', 'Location', sh.location],
    ['cash-outline', 'Pay', `${rupees(sh.pay)} per shift`],
    ['people-outline', 'Slots', `${sh.open_slots} open of ${sh.slots}`],
  ];

  return (
    <Screen refreshing={shift.loading} onRefresh={shift.reload}>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Avatar name={sh.org_name} size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.h2}>{sh.title}</Text>
            <Text style={s.muted}>{sh.org_name}</Text>
            {sh.org_verified && <VerifiedBadge label="Verified hospital" />}
          </View>
        </View>
        <Badge label={sh.specialization} />
        {rows.map(([icon, label, value]) => (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name={icon} size={18} color={colors.primary} />
            <Text style={[s.muted, { width: 80 }]}>{label}</Text>
            <Text style={{ fontWeight: '600', color: colors.text, flex: 1 }}>{value}</Text>
          </View>
        ))}
      </Card>

      {sh.is_owner ? (
        <Card style={{ gap: 8 }}>
          <Btn icon="people-outline" title="View requests" onPress={() => router.push({ pathname: '/recruiter/shift-bookings', params: { shiftId: sh.id } })} />
          <Btn icon="create-outline" title="Edit shift" variant="secondary" onPress={() => router.push({ pathname: '/recruiter/shift-form', params: { id: sh.id } })} />
        </Card>
      ) : !user ? (
        <Btn icon="log-in-outline" title="Log in to request this shift" onPress={() => router.push('/login')} />
      ) : user.role === 'seeker' ? (
        <Card style={{ gap: 10 }}>
          {booked ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[s.body, { flex: 1 }]}>Your request</Text>
              <StatusBadge status={sh.booking!.status} />
            </View>
          ) : sh.open_slots > 0 ? (
            <>
              <Field label="Message (optional)" value={note} onChangeText={setNote} multiline placeholder="Your registration number, availability…" />
              <Btn icon="hand-right-outline" title={t('requestShift')} onPress={book} loading={busy} />
            </>
          ) : (
            <Btn title="This shift is full" disabled />
          )}
        </Card>
      ) : null}

      {sh.description ? (
        <Card style={{ gap: 8 }}>
          <Text style={s.h3}>About this shift</Text>
          <Text style={s.body}>{sh.description}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
