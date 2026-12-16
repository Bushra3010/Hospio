import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/components/Text';
import { Avatar, Btn, Card, Field, ListRow, Logo, SafeTop, Screen, Select, s } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { LANGS, useI18n } from '@/lib/i18n';
import { colors } from '@/lib/theme';
import { CITIES } from '@/lib/locum';
import { confirm, notify } from '@/lib/notify';
import { api, DEMO_MODE } from '@/lib/api';
import { prettyPhone } from '@/lib/format';
import { resetDemoData } from '@/lib/mock/server';

export default function AccountScreen() {
  const { user, logout, refresh } = useAuth();
  const { t, lang, setLang } = useI18n();
  const [name, setName] = useState(user?.name ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [busy, setBusy] = useState(false);

  // Keep the form in step when the logged-in user changes (log in / out).
  const [seenId, setSeenId] = useState(user?.id);
  if (seenId !== user?.id) { setSeenId(user?.id); setName(user?.name ?? ''); setCity(user?.city ?? ''); }

  const save = async () => {
    setBusy(true);
    try { await api.put('/me', { name, city }); await refresh(); notify(t('saved')); } catch (e: any) { notify(e.message); } finally { setBusy(false); }
  };
  const doLogout = async () => { if (await confirm(t('logoutConfirm'), t('logoutConfirmSub'), t('logout'))) logout(); };
  const doReset = async () => {
    if (!(await confirm(t('resetDemoConfirm'), t('resetDemoSub'), t('resetDemo')))) return;
    await resetDemoData();
    logout();
  };

  return (
    <SafeTop crumb={t('account')}>
      <Screen>
        {!user ? (
          <>
            <View style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
              <Logo size={32} />
              <Text style={[s.h2, { textAlign: 'center' }]}>{t('guestTitle')}</Text>
              <Text style={[s.muted, { textAlign: 'center' }]}>{t('guestSub')}</Text>
            </View>
            <Btn title={t('login')} onPress={() => router.push('/login')} />
            <Btn title={t('createAccount')} variant="secondary" onPress={() => router.push('/register')} />
          </>
        ) : (
          <>
            <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <Avatar name={user.name} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.h2}>{user.name}</Text>
                <Text style={s.muted}>{prettyPhone(user.phone)}</Text>
              </View>
            </Card>
            <Card style={{ paddingVertical: 6 }}>
              <ListRow icon="list-outline" title={t('myPosts')} onPress={() => router.push('/my-posts')} />
              <ListRow icon="add-circle-outline" title={t('postCta')} onPress={() => router.push('/post')} />
            </Card>
            <Card style={{ gap: 12 }}>
              <Text style={s.h3}>{t('yourDetails')}</Text>
              <Field label={t('yourName')} value={name} onChangeText={setName} />
              <Select label={t('cityOptional')} value={city || null} options={CITIES} placeholder="—" onChange={(v) => setCity(v ?? '')} />
              <Btn small title={t('save')} onPress={save} loading={busy} />
            </Card>
          </>
        )}

        <Card style={{ gap: 10 }}>
          <Text style={s.h3}>{t('language')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {LANGS.map((l) => (
              <Pressable key={l.code} onPress={() => setLang(l.code)}
                style={[s.chip, { flex: 1, alignItems: 'center' }, lang === l.code && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                <Text style={{ color: lang === l.code ? '#fff' : colors.text, fontWeight: '600' }}>{l.code === 'en' ? 'English' : l.label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {user && <Btn title={t('logout')} variant="danger" icon="log-out-outline" onPress={doLogout} />}
        {DEMO_MODE && <Btn title={t('resetDemo')} variant="ghost" icon="refresh-outline" onPress={doReset} />}
      </Screen>
    </SafeTop>
  );
}
