import React from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Btn, Card, Empty, ErrorBox, Loading, Meta, Screen, StatusBadge, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { rupees } from '@/lib/format';
import type { Listing } from '@/lib/types';

export default function VendorListings() {
  const list = useFetch<Listing[]>('/vendor/listings');
  const toggle = async (l: Listing) => {
    try { await api.patch(`/listings/${l.id}/status`, { status: l.status === 'active' ? 'closed' : 'active' }); list.reload(); }
    catch (e: any) { notify('Could not update', e.message); }
  };
  if (list.loading && !list.data) return <Loading />;
  return (
    <Screen refreshing={list.loading} onRefresh={list.reload}>
      <Btn icon="add" title="Add a listing" onPress={() => router.push('/vendor/listing-form')} />
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.data?.length === 0 && <Empty icon="pricetags-outline" title="No listings yet" subtitle="List your products and services for hospitals." />}
      {list.data?.map((l) => (
        <Card key={l.id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.h3} onPress={() => router.push(`/listings/${l.id}`)}>{l.title}</Text>
              <Text style={s.muted}>{l.service_type} · {rupees(l.price)} {l.price_unit ?? ''}</Text>
            </View>
            <StatusBadge status={l.status} />
          </View>
          <View style={[s.wrap, { gap: 12 }]}>
            <Meta icon="eye-outline" text={`${l.views} views`} />
            <Meta icon="chatbubbles-outline" text={`${l.enquiry_count ?? 0} enquiries`} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn small variant="secondary" title="Edit" icon="create-outline" style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/vendor/listing-form', params: { id: l.id } })} />
            <Btn small variant={l.status === 'active' ? 'danger' : 'secondary'} title={l.status === 'active' ? 'Deactivate' : 'Activate'} onPress={() => toggle(l)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
