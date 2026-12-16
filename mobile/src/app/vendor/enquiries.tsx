import React from 'react';
import {
  Linking, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { Btn, Card, Empty, ErrorBox, Loading, Screen, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { ago } from '@/lib/format';

interface Enquiry { id: string; listing_title: string; name: string; email: string; role: string; phone?: string; message: string; created_at: string }

export default function Enquiries() {
  const list = useFetch<Enquiry[]>('/vendor/enquiries');
  if (list.loading && !list.data) return <Loading />;
  return (
    <Screen refreshing={list.loading} onRefresh={list.reload}>
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.data?.length === 0 && <Empty icon="chatbubbles-outline" title="No enquiries yet" subtitle="Enquiries on your listings show up here." />}
      {list.data?.map((e) => (
        <Card key={e.id} style={{ gap: 8 }}>
          <Text style={s.metaText}>{e.listing_title} · {ago(e.created_at)}</Text>
          <Text style={s.h3}>{e.name}</Text>
          <Text style={s.body}>{e.message}</Text>
          <Text style={s.muted}>{e.email}{e.phone ? ` · ${e.phone}` : ''}</Text>
          <View style={s.wrap}>
            {e.phone ? <Btn small icon="call-outline" title="Call" onPress={() => Linking.openURL(`tel:${e.phone}`)} /> : null}
            <Btn small variant="secondary" icon="mail-outline" title="Email" onPress={() => Linking.openURL(`mailto:${e.email}`)} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}
