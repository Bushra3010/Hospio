import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/Text';
import { Badge, Card, IconTile, s } from './ui';
import { colors } from '@/lib/theme';
import { ROLE_ICONS } from '@/lib/locum';
import { useI18n } from '@/lib/i18n';
import { callNumber } from '@/lib/contact';
import { dayLabel, endTime, rupees, time12 } from '@/lib/format';
import type { Post } from '@/lib/types';

// One locum requirement, laid out like a ride card: time on the left, who/where in the middle, pay on the right,
// and a Call button so people can phone straight from the list.
export function PostCard({ post }: { post: Post }) {
  const { t } = useI18n();
  const filled = post.status === 'filled';
  return (
    <Card onPress={() => router.push(`/posts/${post.id}`)} style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', padding: 16, gap: 14 }}>
        <View style={{ width: 74, gap: 2 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>{time12(post.start_time)}</Text>
          <View style={{ width: 2, height: 14, backgroundColor: colors.border, marginLeft: 6 }} />
          <Text style={{ fontSize: 13, color: colors.muted }}>{endTime(post.start_time, post.hours)}</Text>
          <View style={{ alignSelf: 'flex-start', marginTop: 6, backgroundColor: colors.primarySoft, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>{post.hours} {t('hrs')}</Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <IconTile icon={ROLE_ICONS[post.role] ?? 'briefcase-outline'} size={30} />
            <Text style={[s.h3, { flex: 1 }]} numberOfLines={1}>{t(`role_${post.role}` as any)}</Text>
          </View>
          {post.specialty ? <Text style={[s.muted, { color: colors.text }]} numberOfLines={1}>{post.specialty}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="location-outline" size={14} color={colors.muted} />
            <Text style={[s.metaText, { flex: 1 }]} numberOfLines={1}>
              {[post.place_name, post.area, post.city].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.success }}>{rupees(post.pay)}</Text>
          <Text style={s.metaText}>{post.pay_type === 'hour' ? t('perHour') : t('total')}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.tableHead, borderTopWidth: 1, borderColor: colors.border }}>
        <Ionicons name="calendar-outline" size={15} color={colors.primary} />
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{dayLabel(post.date, t)}</Text>
        {filled && <Badge label={t('filled')} fg={colors.muted} bg={colors.neutralSoft} />}
        <View style={{ flex: 1 }} />
        {!filled && (
          <Pressable onPress={() => callNumber(post.contact_phone)} hitSlop={6} accessibilityRole="button"
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.success, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 }, pressed && { opacity: 0.8 }]}>
            <Ionicons name="call" size={14} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{t('call')}</Text>
          </Pressable>
        )}
      </View>
    </Card>
  );
}
