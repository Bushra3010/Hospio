import React, { useState } from 'react';
import {
  Linking, Platform, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { Btn, Card, ErrorBox, Field, Screen, Select, s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useMeta } from '@/lib/hooks';
import { api, BASE_URL } from '@/lib/api';
import { notify } from '@/lib/notify';
import { colors } from '@/lib/theme';

export default function SeekerProfile() {
  const { user, profile, refresh } = useAuth();
  const meta = useMeta();
  // AuthProvider renders screens only once the session is loaded, so these are the saved values.
  const [f, setF] = useState(() => ({
    name: user?.name ?? '', phone: user?.phone ?? '', headline: profile?.headline ?? '', specialization: profile?.specialization ?? '',
    qualification: profile?.qualification ?? '', experience_years: String(profile?.experience_years ?? 0), city: profile?.city ?? '',
    skills: profile?.skills ?? '', about: profile?.about ?? '',
  }));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  if (!user || user.role !== 'seeker') return <Screen><ErrorBox message="Log in as a job seeker to edit this profile." /></Screen>;
  const set = (k: keyof typeof f) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? '' }));

  const save = async () => {
    setError(null); setBusy(true);
    try {
      const { name, phone, ...p } = f;
      await api.put('/me', { name, phone, profile: p });
      await refresh();
      notify('Profile saved');
      if (router.canGoBack()) router.back(); else router.replace('/account');
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const pickResume = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.length) return;
    const a = res.assets[0];
    const form = new FormData();
    if (Platform.OS === 'web' && a.file) form.append('resume', a.file, a.name);
    else form.append('resume', { uri: a.uri, name: a.name, type: a.mimeType ?? 'application/pdf' } as any);
    setUploading(true);
    try {
      await api.upload('/me/resume', form);
      await refresh();
      notify('Resume uploaded', a.name);
    } catch (e: any) { notify('Upload failed', e.message); } finally { setUploading(false); }
  };

  const viewResume = async () => {
    try {
      const { url } = await api.get<{ url: string }>(`/users/${user.id}/resume-link`);
      Linking.openURL(BASE_URL + url);
    } catch (e: any) { notify('Could not open resume', e.message); }
  };

  return (
    <Screen>
      <Card style={{ gap: 10 }}>
        <Text style={s.h3}>Resume</Text>
        {profile?.has_resume ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="document-attach" size={22} color={colors.primary} />
            <Text style={[s.body, { flex: 1 }]} numberOfLines={1}>{profile.resume_name}</Text>
            <Btn small variant="ghost" title="View" onPress={viewResume} />
          </View>
        ) : <Text style={s.muted}>No resume yet. PDF or Word, up to 5 MB.</Text>}
        <Btn icon="cloud-upload-outline" variant="secondary" title={profile?.has_resume ? 'Replace resume' : 'Upload resume'}
          onPress={pickResume} loading={uploading} />
      </Card>

      {error && <ErrorBox message={error} />}
      <Field label="Full name" value={f.name} onChangeText={set('name')} />
      <Field label="Mobile number" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <Field label="Headline" value={f.headline} onChangeText={set('headline')} placeholder="e.g. ICU Staff Nurse" />
      <Select label="Specialization" value={f.specialization} options={meta?.specializations ?? []} onChange={set('specialization')} placeholder="Choose" />
      <Field label="Qualification" value={f.qualification} onChangeText={set('qualification')} placeholder="e.g. B.Sc Nursing, MBBS, MD" />
      <Field label="Experience (years)" value={f.experience_years} onChangeText={set('experience_years')} keyboardType="number-pad" />
      <Select label="City" value={f.city} options={meta?.locations ?? []} onChange={set('city')} placeholder="Choose" />
      <Field label="Skills" value={f.skills} onChangeText={set('skills')} placeholder="Comma separated" multiline />
      <Field label="About you" value={f.about} onChangeText={set('about')} multiline />
      <Btn title="Save profile" onPress={save} loading={busy} />
    </Screen>
  );
}
