import React, { useState } from 'react';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';
import { Text } from '@/components/Text';
import { Btn, ErrorBox, Field, Logo, Screen, Select, s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { CITIES, cleanPhone } from '@/lib/locum';

export default function Register() {
  const { register } = useAuth();
  const { t } = useI18n();
  const [f, setF] = useState({ name: '', phone: '', password: '', city: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    setError(null);
    if (!f.name.trim()) return setError(t('yourName'));
    if (!cleanPhone(f.phone)) return setError(t('phone'));
    if (f.password.length < 6) return setError(t('passwordHint'));
    setBusy(true);
    try {
      await register({ ...f, city: f.city || undefined });
      if (router.canGoBack()) router.back(); else router.replace('/');
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t('createAccount') }} />
      <View style={{ alignItems: 'center', gap: 6, paddingVertical: 16 }}>
        <Logo size={30} />
        <Text style={[s.muted, { textAlign: 'center' }]}>{t('registerSub')}</Text>
      </View>
      {error && <ErrorBox message={error} />}
      <Field label={t('yourName')} value={f.name} onChangeText={set('name')} autoComplete="name" />
      <Field label={t('phone')} value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" placeholder="98765 43210" maxLength={14} />
      <Field label={t('password')} hint={t('passwordHint')} value={f.password} onChangeText={set('password')} secureTextEntry autoComplete="new-password" />
      <Select label={t('cityOptional')} value={f.city || null} options={CITIES} placeholder="—" onChange={(v) => set('city')(v ?? '')} />
      <Btn title={t('createAccount')} onPress={submit} loading={busy} />
      <Btn title={t('haveAccount')} variant="ghost" onPress={() => router.replace('/login')} />
    </Screen>
  );
}
