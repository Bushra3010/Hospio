import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/Text';
import { Btn, Card, ErrorBox, Field, IconTile, Logo, Screen, s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { DEMO_MODE } from '@/lib/api';
import { DEMO_ACCOUNTS } from '@/lib/mock/seed';
import { prettyPhone } from '@/lib/format';
import { colors } from '@/lib/theme';

const done = () => { if (router.canGoBack()) router.back(); else router.replace('/'); };

export default function Login() {
  const { login } = useAuth();
  const { t } = useI18n();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // `pw` lets the Return key pass the field's own text, in case state has not caught up yet.
  const submit = async (ph: string, pw: string, key = 'form') => {
    setError(null);
    if (!ph || !pw) return setError(t('enterPhonePassword'));
    setBusy(key);
    try { await login(ph.trim(), pw); done(); } catch (e: any) { setError(e.message); } finally { setBusy(null); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t('login') }} />
      <View style={{ alignItems: 'center', gap: 6, paddingVertical: 16 }}>
        <Logo size={30} />
        <Text style={s.muted}>{t('welcome')}</Text>
      </View>
      {error && <ErrorBox message={error} />}
      {DEMO_MODE && (
        <View style={{ gap: 8 }}>
          <Text style={s.h3}>{t('demoTry')}</Text>
          <Text style={s.muted}>{t('demoSub')}</Text>
          {DEMO_ACCOUNTS.map((a) => (
            <Card key={a.phone} onPress={() => !busy && submit(a.phone, a.password, a.phone)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
              <IconTile icon={a.icon} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>{a.name}</Text>
                <Text style={s.muted} numberOfLines={1}>{t(a.label as any)} · {prettyPhone(a.phone)}</Text>
              </View>
              {busy === a.phone ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
            </Card>
          ))}
          <Text style={[s.muted, { textAlign: 'center', marginTop: 8 }]}>{t('orPhone')}</Text>
        </View>
      )}
      <Field label={t('phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="98765 43210" maxLength={14} />
      <Field label={t('password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password"
        onSubmitEditing={(e) => submit(phone, e.nativeEvent.text)} />
      <Btn title={t('login')} onPress={() => submit(phone, password)} loading={busy === 'form'} />
      <Btn title={t('noAccount')} variant="ghost" onPress={() => router.replace('/register')} />
    </Screen>
  );
}
