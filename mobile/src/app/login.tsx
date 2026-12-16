import React, { useState } from 'react';
import {
  ActivityIndicator, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Btn, Card, ErrorBox, Field, Logo, Screen, s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { DEMO_MODE } from '@/lib/api';
import { DEMO_ACCOUNTS } from '@/lib/mock/seed';
import { colors } from '@/lib/theme';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState<string | null>(null);

  // `pw` lets the Return key pass the field's own text, in case state has not caught up yet.
  const submit = async (pw = password) => {
    setError(null);
    if (!email || !pw) return setError('Enter your email and password');
    setBusy(true);
    try {
      await login(email.trim(), pw);
      if (router.canGoBack()) router.back(); else router.replace('/');
    } catch (e: any) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  const demoLogin = async (a: (typeof DEMO_ACCOUNTS)[number]) => {
    if (demoBusy) return;
    setError(null);
    setDemoBusy(a.email);
    try {
      await login(a.email, a.password);
      if (router.canGoBack()) router.back(); else router.replace('/');
    } catch (e: any) {
      setError(e.message);
    } finally { setDemoBusy(null); }
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 6, paddingVertical: 16 }}>
        <Logo size={30} />
        <Text style={s.muted}>Welcome back</Text>
      </View>
      {error && <ErrorBox message={error} />}
      {DEMO_MODE && (
        <View style={{ gap: 8 }}>
          <Text style={s.h3}>Try a demo account</Text>
          <Text style={s.muted}>One tap to log in. Demo data stays on this device.</Text>
          {DEMO_ACCOUNTS.map((a) => (
            <Card key={a.email} onPress={() => demoLogin(a)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={a.icon} size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>{a.label}</Text>
                <Text style={s.muted} numberOfLines={1}>{a.name}</Text>
              </View>
              {demoBusy === a.email
                ? <ActivityIndicator color={colors.primary} />
                : <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
            </Card>
          ))}
          <Text style={[s.muted, { textAlign: 'center', marginTop: 8 }]}>or log in with email</Text>
        </View>
      )}
      <Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" onSubmitEditing={(e) => submit(e.nativeEvent.text)} />
      <Btn title="Log in" onPress={() => submit()} loading={busy} />
      <Btn title="New here? Create an account" variant="ghost" onPress={() => router.replace('/register')} />
    </Screen>
  );
}
