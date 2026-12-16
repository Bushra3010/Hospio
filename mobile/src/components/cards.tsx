import React from 'react';
import {
  Pressable, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Badge, Card, Meta, StatusBadge, VerifiedBadge, s } from './ui';
import { colors } from '@/lib/theme';
import { ago, lpa, niceDate, rupees, years } from '@/lib/format';
import type { Job, Listing, Shift } from '@/lib/types';

export function JobCard({ job, onToggleSave }: { job: Job; onToggleSave?: (job: Job) => void }) {
  return (
    <Card onPress={() => router.push(`/jobs/${job.id}`)} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Avatar name={job.org_name} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.h3} numberOfLines={2}>{job.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={s.muted} numberOfLines={1}>{job.org_name}</Text>
            {job.org_verified && <Ionicons name="shield-checkmark" size={14} color={colors.success} />}
          </View>
        </View>
        {onToggleSave && (
          <Pressable onPress={() => onToggleSave(job)} hitSlop={10} accessibilityLabel={job.is_saved ? 'Unsave job' : 'Save job'}>
            <Ionicons name={job.is_saved ? 'bookmark' : 'bookmark-outline'} size={22} color={colors.primary} />
          </Pressable>
        )}
      </View>
      <View style={[s.wrap, { gap: 12 }]}>
        <Meta icon="location-outline" text={job.location} />
        <Meta icon="briefcase-outline" text={years(job.exp_min, job.exp_max)} />
        <Meta icon="cash-outline" text={lpa(job.salary_min, job.salary_max)} />
        <Meta icon="people-outline" text={`${job.openings} Opening${job.openings === 1 ? '' : 's'}`} />
      </View>
      <View style={[s.wrap, { alignItems: 'center' }]}>
        <Badge label={job.specialization} />
        <Badge label={job.job_type} fg={colors.accent} bg={colors.accentSoft} />
        <Text style={[s.metaText, { marginLeft: 'auto' }]}>{ago(job.created_at)}</Text>
      </View>
    </Card>
  );
}

export function ShiftCard({ shift }: { shift: Shift }) {
  return (
    <Card onPress={() => router.push(`/shifts/${shift.id}`)} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={{ width: 52, alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: 14, paddingVertical: 7 }}>
          <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '700' }}>{niceDate(shift.date).split(' ')[1].toUpperCase()}</Text>
          <Text style={{ fontSize: 20, color: colors.primary, fontWeight: '800' }}>{niceDate(shift.date).split(' ')[0]}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.h3} numberOfLines={2}>{shift.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={s.muted} numberOfLines={1}>{shift.org_name}</Text>
            {shift.org_verified && <Ionicons name="shield-checkmark" size={14} color={colors.success} />}
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.success }}>{rupees(shift.pay)}</Text>
          <Text style={s.metaText}>per shift</Text>
        </View>
      </View>
      <View style={[s.wrap, { gap: 12 }]}>
        <Meta icon="location-outline" text={shift.location} />
        <Meta icon="time-outline" text={`${shift.timing}${shift.start_time ? ` · ${shift.start_time}–${shift.end_time ?? ''}` : ''}`} />
      </View>
      <View style={[s.wrap, { alignItems: 'center' }]}>
        <Badge label={shift.specialization} />
        {shift.open_slots > 0
          ? <Badge label={`${shift.open_slots} of ${shift.slots} open`} fg={colors.success} bg={colors.successSoft} />
          : <Badge label="Full" fg={colors.muted} bg={colors.neutralSoft} />}
      </View>
    </Card>
  );
}

export function ListingCard({ listing, categoryName }: { listing: Listing; categoryName?: string }) {
  return (
    <Card onPress={() => router.push(`/listings/${listing.id}`)} style={{ gap: 8 }}>
      <View style={s.wrap}>
        {categoryName && <Badge label={categoryName} fg={colors.muted} bg={colors.neutralSoft} />}
        <Badge label={listing.listing_type} fg={colors.accent} bg={colors.accentSoft} />
      </View>
      <Text style={s.h3}>{listing.title}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={s.muted}>{listing.org_name}</Text>
        {listing.org_verified && <VerifiedBadge />}
      </View>
      <Meta icon="location-outline" text={`${listing.location} · ${listing.service_type}`} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
          {rupees(listing.price)} {listing.price != null && listing.price_unit ? <Text style={s.metaText}>{listing.price_unit}</Text> : null}
        </Text>
        <StatusBadgeAvailability value={listing.availability} />
      </View>
    </Card>
  );
}

function StatusBadgeAvailability({ value }: { value: string }) {
  if (value === 'Available') return <Badge label={value} fg={colors.success} bg={colors.successSoft} />;
  if (value === 'Limited availability') return <Badge label="Limited" fg={colors.warning} bg={colors.warningSoft} />;
  return <Badge label={value} fg={colors.muted} bg={colors.neutralSoft} />;
}

export { StatusBadge };
