import React, { useState } from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Btn, Card, ErrorBox, Field, Loading, Screen, VerifiedBadge, s } from '@/components/ui';
import { useFetch, useMeta } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { colors } from '@/lib/theme';
import { rupees } from '@/lib/format';
import type { Listing } from '@/lib/types';

export default function ListingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const meta = useMeta();
  const listing = useFetch<Listing>(`/listings/${id}`);
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (listing.loading && !listing.data) return <Loading />;
  if (listing.error || !listing.data) return <Screen><ErrorBox message={listing.error ?? 'Not found'} onRetry={listing.reload} /></Screen>;
  const l = listing.data;
  const category = meta?.marketplaceCategories.find((c) => c.key === l.category)?.name;

  const send = async () => {
    if (!message.trim()) return notify('Write a message first');
    setBusy(true);
    try {
      await api.post(`/listings/${l.id}/enquire`, { message, phone });
      setSent(true);
    } catch (e: any) { notify('Could not send', e.message); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <Card style={{ gap: 10 }}>
        <View style={s.wrap}>
          {category && <Badge label={category} fg={colors.muted} bg={colors.neutralSoft} />}
          <Badge label={l.listing_type} fg={colors.accent} bg={colors.accentSoft} />
        </View>
        <Text style={s.h2}>{l.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={s.muted}>{l.org_name}</Text>
          {l.org_verified && <VerifiedBadge label="Verified vendor" />}
        </View>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>
          {rupees(l.price)} {l.price != null && l.price_unit ? <Text style={s.muted}>{l.price_unit}</Text> : null}
        </Text>
        {([['location-outline', l.location], ['pricetag-outline', l.service_type], ['checkmark-circle-outline', l.availability], ['eye-outline', `${l.views} views`]] as const)
          .map(([icon, text]) => (
            <View key={icon} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name={icon} size={17} color={colors.primary} />
              <Text style={s.body}>{text}</Text>
            </View>
          ))}
      </Card>

      {l.description ? (
        <Card style={{ gap: 8 }}>
          <Text style={s.h3}>Details</Text>
          <Text style={s.body}>{l.description}</Text>
        </Card>
      ) : null}

      {l.is_owner ? (
        <Btn icon="create-outline" title="Edit listing" onPress={() => router.push({ pathname: '/vendor/listing-form', params: { id: l.id } })} />
      ) : !user ? (
        <Btn icon="log-in-outline" title="Log in to contact vendor" onPress={() => router.push('/login')} />
      ) : sent ? (
        <Card style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.successSoft }}>
          <Ionicons name="checkmark-circle" size={22} color={colors.success} />
          <Text style={[s.body, { flex: 1 }]}>Enquiry sent. {l.org_name} will contact you.</Text>
        </Card>
      ) : (
        <Card style={{ gap: 10 }}>
          <Text style={s.h3}>Contact {l.org_name}</Text>
          <Field label="Your phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Field label="Message" value={message} onChangeText={setMessage} multiline placeholder="Quantity, timeline, site location…" />
          <Btn icon="send" title="Send enquiry" onPress={send} loading={busy} />
        </Card>
      )}
    </Screen>
  );
}
