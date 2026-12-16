import React from 'react';
import {
  Pressable, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Avatar, Badge, Btn, Card, ListRow, Logo, SafeTop, Screen, StatTile, VerifiedBadge, s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { LANGS, useI18n } from '@/lib/i18n';
import { useFetch } from '@/lib/hooks';
import { colors } from '@/lib/theme';
import { plural } from '@/lib/format';
import { confirm } from '@/lib/notify';
import { DEMO_MODE } from '@/lib/api';
import { resetDemoData } from '@/lib/mock/server';

interface RecruiterSummary { openJobs: number; applicants: number; newApplicants: number; shortlisted: number; openShifts: number; pendingBookings: number }

export default function AccountScreen() {
  const { user, profile, org, logout, refresh } = useAuth();
  const { t, lang, setLang } = useI18n();
  const summary = useFetch<RecruiterSummary>(user?.role === 'recruiter' ? '/recruiter/summary' : null);

  if (!user) {
    return (
      <SafeTop crumb={t('account')}>
        <Screen>
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 30 }}>
            <Logo size={32} />
            <Text style={[s.h2, { textAlign: 'center' }]}>Built for trusted healthcare hiring</Text>
            <Text style={[s.muted, { textAlign: 'center' }]}>
              Discover verified employers, manage applications, and connect with healthcare professionals.
            </Text>
          </View>
          <Btn title={t('login')} onPress={() => router.push('/login')} />
          <Btn title={t('createAccount')} variant="secondary" onPress={() => router.push('/register')} />
          <LanguageCard lang={lang} setLang={setLang} label={t('language')} />
        </Screen>
      </SafeTop>
    );
  }

  const roleLabel = { seeker: 'Job seeker', recruiter: 'Hospital / recruiter', vendor: 'Vendor / consultant', admin: 'Administrator' }[user.role];
  const doReset = async () => {
    if (!(await confirm('Reset demo data?', 'All demo changes are undone and you are logged out.', 'Reset'))) return;
    await resetDemoData();
    logout();
  };
  const doLogout = async () => { if (await confirm('Log out?', 'You will need to log in again.', t('logout'))) logout(); };

  return (
    <SafeTop crumb={t('account')}>
      <Screen refreshing={false} onRefresh={() => { refresh(); summary.reload(); }}>
        <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Avatar name={org?.name || user.name} size={56} color={user.role === 'seeker' ? colors.primary : colors.accent} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.h2}>{user.name}</Text>
            <Text style={s.muted}>{user.email}</Text>
            <View style={s.wrap}>
              <Badge label={roleLabel} />
              {org && (org.verified ? <VerifiedBadge /> : <Badge label="Verification pending" fg={colors.warning} bg={colors.warningSoft} />)}
            </View>
          </View>
        </Card>

        {user.role === 'seeker' && (
          <>
            {(!profile?.specialization || !profile?.has_resume) && (
              <Card style={{ backgroundColor: colors.warningSoft, borderColor: '#F7D9A8', gap: 8 }}>
                <Text style={s.h3}>Complete your profile</Text>
                <Text style={s.muted}>Hospitals see your profile and resume when you apply.
                  {!profile?.has_resume ? ' Upload your resume to stand out.' : ''}</Text>
                <Btn small title="Complete profile" onPress={() => router.push('/seeker/profile')} />
              </Card>
            )}
            <Card style={{ paddingVertical: 6 }}>
              <ListRow icon="person-outline" title={t('editProfile')} subtitle={profile?.headline || 'Headline, experience, resume'} onPress={() => router.push('/seeker/profile')} />
              <ListRow icon="document-text-outline" title={t('myApplications')} subtitle="Track review, shortlist and hiring status" onPress={() => router.push('/seeker/applications')} />
              <ListRow icon="bookmark-outline" title={t('savedJobs')} onPress={() => router.push('/seeker/saved')} />
              <ListRow icon="calendar-outline" title={t('myShifts')} subtitle="Requested and confirmed locum shifts" onPress={() => router.push('/seeker/bookings')} />
            </Card>
          </>
        )}

        {user.role === 'recruiter' && (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <StatTile value={summary.data?.openJobs ?? '–'} label="Open jobs" onPress={() => router.push('/recruiter/jobs')} />
              <StatTile value={summary.data?.newApplicants ?? '–'} label="New applicants" onPress={() => router.push('/recruiter/jobs')} />
              <StatTile value={summary.data?.pendingBookings ?? '–'} label="Shift requests" onPress={() => router.push('/recruiter/shifts')} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn icon="add" title="Post a job" style={{ flex: 1 }} onPress={() => router.push('/recruiter/job-form')} />
              <Btn icon="add" title="Post a shift" variant="secondary" style={{ flex: 1 }} onPress={() => router.push('/recruiter/shift-form')} />
            </View>
            <Card style={{ paddingVertical: 6 }}>
              <ListRow icon="briefcase-outline" title="My job posts" subtitle={`${plural(summary.data?.applicants ?? 0, 'applicant')} · ${summary.data?.shortlisted ?? 0} shortlisted`} onPress={() => router.push('/recruiter/jobs')} />
              <ListRow icon="calendar-outline" title="My locum shifts" subtitle={`${summary.data?.openShifts ?? 0} upcoming`} onPress={() => router.push('/recruiter/shifts')} />
              <ListRow icon="business-outline" title="Hospital profile" subtitle={org?.name} onPress={() => router.push('/org')} />
            </Card>
          </>
        )}

        {user.role === 'vendor' && (
          <>
            <Btn icon="add" title="Add a listing" onPress={() => router.push('/vendor/listing-form')} />
            <Card style={{ paddingVertical: 6 }}>
              <ListRow icon="pricetags-outline" title="My listings" onPress={() => router.push('/vendor/listings')} />
              <ListRow icon="chatbubbles-outline" title="Enquiries" subtitle="Messages from hospitals and clinics" onPress={() => router.push('/vendor/enquiries')} />
              <ListRow icon="business-outline" title="Company profile" subtitle={org?.name} onPress={() => router.push('/org')} />
            </Card>
          </>
        )}

        {user.role === 'admin' && (
          <Card style={{ paddingVertical: 6 }}>
            <ListRow icon="shield-checkmark-outline" title="Verify hospitals & vendors" onPress={() => router.push('/admin')} />
          </Card>
        )}

        <LanguageCard lang={lang} setLang={setLang} label={t('language')} />
        <Btn title={t('logout')} variant="danger" icon="log-out-outline" onPress={doLogout} />
        {DEMO_MODE && <Btn title="Reset demo data" variant="ghost" icon="refresh-outline" onPress={doReset} />}
      </Screen>
    </SafeTop>
  );
}

function LanguageCard({ lang, setLang, label }: { lang: string; setLang: (l: any) => void; label: string }) {
  return (
    <Card style={{ gap: 10 }}>
      <Text style={s.h3}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {LANGS.map((l) => (
          <Pressable key={l.code} onPress={() => setLang(l.code)}
            style={[s.chip, { flex: 1, alignItems: 'center' }, lang === l.code && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            <Text style={{ color: lang === l.code ? '#fff' : colors.text, fontWeight: '600' }}>{l.code === 'en' ? 'English' : l.label}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}
