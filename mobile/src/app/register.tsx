import React, { useState } from 'react';
import { Text } from '@/components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, ErrorBox, Field, Screen, Segmented, Select, s } from '@/components/ui';
import { useAuth, RegisterInput } from '@/lib/auth';
import { useMeta } from '@/lib/hooks';

type R = RegisterInput['role'];

export default function Register() {
  const params = useLocalSearchParams<{ role?: string }>();
  const { register } = useAuth();
  const meta = useMeta();
  const [role, setRole] = useState<R>(params.role === 'recruiter' || params.role === 'vendor' ? params.role : 'seeker');
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', orgName: '', city: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string | null) => setF((x) => ({ ...x, [k]: v ?? '' }));

  const submit = async () => {
    setError(null);
    if (f.password !== f.confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      await register({ role, name: f.name, email: f.email.trim(), phone: f.phone || undefined, password: f.password,
        orgName: role === 'seeker' ? undefined : f.orgName, city: f.city || undefined });
      router.replace(role === 'seeker' ? '/seeker/profile' : '/account');
    } catch (e: any) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  return (
    <Screen>
      <Segmented value={role} onChange={setRole} options={[
        { value: 'seeker', label: 'Job seeker' }, { value: 'recruiter', label: 'Hospital' }, { value: 'vendor', label: 'Vendor' },
      ]} />
      <Text style={s.muted}>
        {role === 'seeker' && 'Build your profile, apply for jobs and book locum shifts.'}
        {role === 'recruiter' && 'Post vacancies and locum shifts, review applicants and shortlist professionals.'}
        {role === 'vendor' && 'List equipment, services, consultancy or property on the healthcare marketplace.'}
      </Text>
      {error && <ErrorBox message={error} />}
      {role !== 'seeker' && (
        <Field label={role === 'recruiter' ? 'Hospital / clinic name' : 'Company name'} value={f.orgName} onChangeText={set('orgName')} />
      )}
      <Field label={role === 'seeker' ? 'Full name' : 'Contact person'} value={f.name} onChangeText={set('name')} autoComplete="name" />
      <Field label="Email address" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Mobile number" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="9876543210" />
      <Select label="City" value={f.city} options={meta?.locations ?? []} onChange={set('city')} placeholder="Choose city" />
      <Field label="Password" value={f.password} onChangeText={set('password')} secureTextEntry hint="At least 6 characters" />
      <Field label="Confirm password" value={f.confirm} onChangeText={set('confirm')} secureTextEntry />
      <Btn title="Create account" onPress={submit} loading={busy} />
      <Btn title="Already registered? Log in" variant="ghost" onPress={() => router.replace('/login')} />
    </Screen>
  );
}
