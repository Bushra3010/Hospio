import React, { useState } from 'react';
import { Text } from '@/components/Text';
import { Btn, Card, ErrorBox, Field, Screen, Select, VerifiedBadge, s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useMeta } from '@/lib/hooks';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { goBack } from '@/lib/nav';

export default function OrgProfile() {
  const { org, refresh } = useAuth();
  const meta = useMeta();
  const [f, setF] = useState(() => ({
    name: org?.name ?? '', city: org?.city ?? '', address: org?.address ?? '', about: org?.about ?? '', website: org?.website ?? '',
  }));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!org) return <Screen><ErrorBox message="Log in as a hospital or vendor to edit this." /></Screen>;
  const set = (k: keyof typeof f) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? '' }));
  const save = async () => {
    setError(null); setBusy(true);
    try { await api.put('/me/org', f); await refresh(); notify('Saved'); goBack(); }
    catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <Card style={{ gap: 6 }}>
        {org.verified ? <VerifiedBadge /> : (
          <>
            <Text style={s.h3}>Verification pending</Text>
            <Text style={s.muted}>Our team reviews new {org.type === 'hospital' ? 'hospitals' : 'vendors'} before showing the verified badge. Complete your profile to speed this up.</Text>
          </>
        )}
      </Card>
      {error && <ErrorBox message={error} />}
      <Field label="Name *" value={f.name} onChangeText={set('name')} />
      <Select label="City" value={f.city} options={meta?.locations ?? []} onChange={set('city')} placeholder="Choose" />
      <Field label="Address" value={f.address} onChangeText={set('address')} multiline />
      <Field label="Website" value={f.website} onChangeText={set('website')} autoCapitalize="none" keyboardType="url" />
      <Field label="About" value={f.about} onChangeText={set('about')} multiline
        placeholder={org.type === 'hospital' ? 'Beds, departments, accreditations…' : 'Products, services, experience…'} />
      <Btn title="Save" onPress={save} loading={busy} />
    </Screen>
  );
}
