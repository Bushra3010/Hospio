import React from 'react';
import { View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/Text';
import { Badge, Btn, Card, ErrorBox, IconTile, Loading, Screen, s } from '@/components/ui';
import { useFetch } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { api } from '@/lib/api';
import { colors } from '@/lib/theme';
import { ROLE_ICONS } from '@/lib/locum';
import { callNumber, openWhatsApp } from '@/lib/contact';
import { confirm, notify } from '@/lib/notify';
import { ago, dayLabel, payLabel, prettyPhone, rupees, timeRange } from '@/lib/format';
import type { Post } from '@/lib/types';

function Row({ icon, label, children }: { icon: keyof typeof Ionicons.glyphMap; label: string; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <IconTile icon={icon} size={40} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={[s.metaText, { fontWeight: '600' }]}>{label}</Text>
        {children}
      </View>
    </View>
  );
}

export default function PostDetail() {
  const { id, created } = useLocalSearchParams<{ id: string; created?: string }>();
  const { t } = useI18n();
  const post = useFetch<Post>(`/posts/${id}`);
  const p = post.data;

  const setStatus = async (status: 'open' | 'filled') => {
    try { post.setData(await api.patch<Post>(`/posts/${id}/status`, { status })); } catch (e: any) { notify(e.message); }
  };
  const remove = async () => {
    if (!(await confirm(t('deleteConfirm'), t('deleteConfirmSub'), t('delete')))) return;
    try {
      await api.del(`/posts/${id}`);
      if (router.canGoBack()) router.back(); else router.replace('/my-posts');
    } catch (e: any) { notify(e.message); }
  };

  if (post.error) return <Screen><ErrorBox message={post.error} onRetry={post.reload} /></Screen>;
  if (!p) return <Screen><Loading /></Screen>;
  const role = t(`role_${p.role}` as any);
  const filled = p.status === 'filled';
  const waText = `${t('waMessage')} ${role}, ${dayLabel(p.date, t)} ${timeRange(p)}, ${p.city}`;

  return (
    <Screen>
      <Stack.Screen options={{ title: role }} />

      {created && p.is_owner && (
        <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: colors.successSoft, borderColor: '#BFE5CB' }}>
          <Ionicons name="checkmark-circle" size={28} color={colors.success} />
          <View style={{ flex: 1 }}>
            <Text style={[s.h3, { color: colors.success }]}>{t('postLive')}</Text>
            <Text style={s.muted}>{t('postLiveSub')} {prettyPhone(p.contact_phone)}</Text>
          </View>
        </Card>
      )}

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <IconTile icon={ROLE_ICONS[p.role] ?? 'briefcase-outline'} size={56} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.h2}>{role}</Text>
            {p.specialty ? <Text style={s.muted}>{p.specialty}</Text> : null}
          </View>
          {filled ? <Badge label={t('filled')} fg={colors.muted} bg={colors.neutralSoft} />
            : <Badge label={t('open')} fg={colors.success} bg={colors.successSoft} />}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={{ fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.5 }}>{rupees(p.pay)}</Text>
          <Text style={s.muted}>{p.pay_type === 'hour' ? t('perHourLong') : t('totalLong')}</Text>
        </View>
      </Card>

      <Card style={{ gap: 16 }}>
        <Row icon="calendar-outline" label={t('when')}>
          <Text style={s.h3}>{dayLabel(p.date, t)} · {timeRange(p)}</Text>
          <Text style={s.muted}>{p.hours} {t('hrs')} · {payLabel(p, t)}</Text>
        </Row>
        <Row icon="location-outline" label={t('where')}>
          {p.place_name ? <Text style={s.h3}>{p.place_name}</Text> : null}
          <Text style={s.muted}>{[p.area, p.city].filter(Boolean).join(', ')}</Text>
        </Row>
        {p.notes ? (
          <Row icon="document-text-outline" label={t('details')}>
            <Text style={s.body}>{p.notes}</Text>
          </Row>
        ) : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <Row icon="person-outline" label={t('contact')}>
          <Text style={s.h3}>{p.contact_name}</Text>
          <Text style={[s.muted, { fontSize: 16 }]}>{prettyPhone(p.contact_phone)}</Text>
        </Row>
        {!filled && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn title={t('call')} icon="call" onPress={() => callNumber(p.contact_phone)} style={{ flex: 1.3, backgroundColor: colors.success, borderColor: colors.success }} />
            <Btn title={t('whatsapp')} icon="logo-whatsapp" variant="secondary" onPress={() => openWhatsApp(p.contact_phone, waText)} style={{ flex: 1 }} />
          </View>
        )}
        <Text style={[s.metaText, { lineHeight: 19 }]}>{t('callHint')} {t('safetyTip')}</Text>
        <Text style={s.metaText}>{t('posted')} {ago(p.created_at)}</Text>
      </Card>

      {p.is_owner && (
        <Card style={{ gap: 10 }}>
          <Text style={s.h3}>{t('yourPost')}</Text>
          {filled && <Text style={s.muted}>{t('yourPostFilled')}</Text>}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn small title={t('edit')} icon="create-outline" variant="secondary" style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/edit/[id]', params: { id: p.id } })} />
            {filled
              ? <Btn small title={t('reopen')} icon="refresh" variant="secondary" style={{ flex: 1 }} onPress={() => setStatus('open')} />
              : <Btn small title={t('markFilled')} icon="checkmark-done" style={{ flex: 1.4 }} onPress={() => setStatus('filled')} />}
          </View>
          <Btn small title={t('delete')} icon="trash-outline" variant="danger" onPress={remove} />
        </Card>
      )}
    </Screen>
  );
}
