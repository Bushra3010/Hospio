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
import { ago, isoDate, lpa, niceDate, years } from '@/lib/format';
import type { Job } from '@/lib/types';

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, profile } = useAuth();
  const { t } = useI18n();
  const job = useFetch<Job>(`/jobs/${id}`);
  const [applying, setApplying] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (job.loading && !job.data) return <Loading />;
  if (job.error || !job.data) return <Screen><ErrorBox message={job.error ?? 'Not found'} onRetry={job.reload} /></Screen>;
  const j = job.data;
  const deadlinePassed = !!j.apply_by && j.apply_by < isoDate();

  const toggleSave = async () => {
    if (!user) return router.push('/login');
    try {
      if (j.is_saved) await api.del(`/jobs/${j.id}/save`); else await api.post(`/jobs/${j.id}/save`);
      job.setData({ ...j, is_saved: !j.is_saved });
    } catch (e: any) { notify('Could not save', e.message); }
  };

  const submit = async () => {
    setBusy(true);
    try {
      await api.post(`/jobs/${j.id}/apply`, { cover_note: note });
      setApplying(false);
      await job.reload();
      notify('Application sent', `${j.org_name} will review your profile. Track it under Account → My applications.`);
    } catch (e: any) { notify('Could not apply', e.message); } finally { setBusy(false); }
  };

  const info: [keyof typeof Ionicons.glyphMap, string, string][] = [
    ['location-outline', t('location'), j.location],
    ['briefcase-outline', t('experience'), years(j.exp_min, j.exp_max)],
    ['cash-outline', t('salary'), lpa(j.salary_min, j.salary_max)],
    ['people-outline', t('openings'), String(j.openings)],
    ['calendar-outline', t('applyBy'), niceDate(j.apply_by)],
    ['time-outline', t('posted'), ago(j.created_at)],
  ];

  return (
    <Screen refreshing={job.loading} onRefresh={job.reload}>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Avatar name={j.org_name} size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.h2}>{j.title}</Text>
            <Text style={s.muted}>{j.org_name}</Text>
            {j.org_verified && <VerifiedBadge label="Verified hospital" />}
          </View>
        </View>
        <View style={s.wrap}>
          <Badge label={j.specialization} />
          <Badge label={j.job_type} fg={colors.accent} bg={colors.accentSoft} />
          {j.status === 'closed' && <StatusBadge status="closed" />}
        </View>
        <View style={[s.wrap, { rowGap: 12 }]}>
          {info.map(([icon, label, value]) => (
            <View key={label} style={{ width: '48%', gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name={icon} size={13} color={colors.muted} />
                <Text style={s.metaText}>{label}</Text>
              </View>
              <Text style={{ fontWeight: '600', color: colors.text }}>{value}</Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Actions */}
      {j.is_owner ? (
        <Card style={{ gap: 8 }}>
          <Btn icon="people-outline" title="View applicants" onPress={() => router.push({ pathname: '/recruiter/applicants', params: { jobId: j.id } })} />
          <Btn icon="create-outline" title="Edit job" variant="secondary" onPress={() => router.push({ pathname: '/recruiter/job-form', params: { id: j.id } })} />
        </Card>
      ) : !user ? (
        <Card style={{ gap: 8 }}>
          <Btn icon="log-in-outline" title={t('loginToApply')} onPress={() => router.push('/login')} />
          <Btn icon="bookmark-outline" title={t('save')} variant="secondary" onPress={toggleSave} />
        </Card>
      ) : user.role === 'seeker' ? (
        <Card style={{ gap: 10 }}>
          {j.application ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="checkmark-circle" size={22} color={colors.success} />
              <Text style={[s.body, { flex: 1 }]}>{t('applied')} {ago(j.application.created_at)}</Text>
              <StatusBadge status={j.application.status} />
            </View>
          ) : applying ? (
            <>
              {!profile?.has_resume && (
                <Text style={[s.muted, { color: colors.warning }]}>Tip: upload your resume in your profile so the hospital can see it.</Text>
              )}
              <Field label="Note to the hospital (optional)" value={note} onChangeText={setNote} multiline
                placeholder="Why are you a good fit? When can you join?" />
              <Btn title="Submit application" icon="send" onPress={submit} loading={busy} />
              <Btn title="Cancel" variant="ghost" onPress={() => setApplying(false)} />
            </>
          ) : (
            <Btn icon="send" title={j.status === 'closed' ? 'No longer accepting applications' : deadlinePassed ? 'Deadline passed' : t('applyNow')}
              disabled={j.status === 'closed' || deadlinePassed} onPress={() => setApplying(true)} />
          )}
          <Btn icon={j.is_saved ? 'bookmark' : 'bookmark-outline'} title={j.is_saved ? t('saved') : t('save')} variant="secondary" onPress={toggleSave} />
        </Card>
      ) : null}

      {j.description ? (
        <Card style={{ gap: 8 }}>
          <Text style={s.h3}>{t('jobDescription')}</Text>
          <Text style={s.body}>{j.description}</Text>
        </Card>
      ) : null}
      {[[t('requirements'), j.requirements], [t('benefits'), j.benefits]].map(([title, items]) =>
        (items as string[]).length ? (
          <Card key={title as string} style={{ gap: 8 }}>
            <Text style={s.h3}>{title as string}</Text>
            {(items as string[]).map((r) => (
              <View key={r} style={{ flexDirection: 'row', gap: 8 }}>
                <Ionicons name="checkmark-circle-outline" size={18} color={colors.success} />
                <Text style={[s.body, { flex: 1 }]}>{r}</Text>
              </View>
            ))}
          </Card>
        ) : null,
      )}
      <Card style={{ gap: 6 }}>
        <Text style={s.h3}>{t('aboutHospital')}</Text>
        <Text style={{ fontWeight: '700', color: colors.text }}>{j.org_name}</Text>
        <Text style={s.muted}>Hospital / Clinic · {j.org_city || j.location}</Text>
        {j.org_about ? <Text style={s.body}>{j.org_about}</Text> : null}
        <Btn small variant="ghost" title="More jobs from this hospital" onPress={() => router.push({ pathname: '/jobs', params: { q: j.org_name } })} />
      </Card>
    </Screen>
  );
}
