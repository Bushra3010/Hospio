import React, { useState } from 'react';
import {
  View,
} from 'react-native';
import { Text } from '@/components/Text';
import { Badge, Btn, Card, Empty, ErrorBox, Loading, Screen, Segmented, VerifiedBadge, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { colors } from '@/lib/theme';
import { ago } from '@/lib/format';

interface OrgRow {
  id: string; type: string; name: string; city?: string; about?: string; verified: number; created_at: string;
  owner_name: string; owner_email: string; owner_phone?: string;
}

export default function Admin() {
  const [tab, setTab] = useState<'0' | '1'>('0');
  const list = useFetch<OrgRow[]>('/admin/orgs', { verified: tab });
  const set = async (o: OrgRow, verified: boolean) => {
    try { await api.patch(`/admin/orgs/${o.id}`, { verified }); list.reload(); } catch (e: any) { notify('Could not update', e.message); }
  };
  return (
    <Screen refreshing={list.loading} onRefresh={list.reload}>
      <Segmented value={tab} onChange={setTab} options={[{ value: '0', label: 'Pending' }, { value: '1', label: 'Verified' }]} />
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.loading && !list.data ? <Loading /> : list.data?.length === 0 ? <Empty icon="shield-checkmark-outline" title="Nothing here" /> : null}
      {list.data?.map((o) => (
        <Card key={o.id} style={{ gap: 8 }}>
          <View style={s.wrap}>
            <Badge label={o.type === 'hospital' ? 'Hospital' : 'Vendor'} fg={o.type === 'hospital' ? colors.primary : colors.accent}
              bg={o.type === 'hospital' ? colors.primarySoft : colors.accentSoft} />
            {o.verified ? <VerifiedBadge /> : null}
          </View>
          <Text style={s.h3}>{o.name}</Text>
          <Text style={s.muted}>{o.city ?? '—'} · registered {ago(o.created_at)}</Text>
          <Text style={s.body}>{o.owner_name} · {o.owner_email}{o.owner_phone ? ` · ${o.owner_phone}` : ''}</Text>
          {o.about ? <Text style={s.muted}>{o.about}</Text> : null}
          {o.verified
            ? <Btn small variant="danger" title="Remove verification" onPress={() => set(o, false)} />
            : <Btn small icon="shield-checkmark" title="Verify" onPress={() => set(o, true)} />}
        </Card>
      ))}
    </Screen>
  );
}
