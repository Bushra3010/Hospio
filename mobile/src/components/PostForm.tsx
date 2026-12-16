import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/Text';
import { Btn, Card, Chip, ErrorBox, Field, Segmented, Select, s } from './ui';
import { colors, radius } from '@/lib/theme';
import { CITIES, HOUR_OPTIONS, ROLES, ROLE_ICONS, START_TIMES, cleanPhone, type PayType, type RoleKey } from '@/lib/locum';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { dayLabel, isoDate, time12 } from '@/lib/format';
import type { Post, PostInput } from '@/lib/types';

const DAYS = Array.from({ length: 7 }, (_, i) => isoDate(i));

// New posts start at the next full hour today; after 10 PM, at 9 AM tomorrow.
function defaultSlot() {
  const next = new Date().getHours() + 1;
  return next <= 22 ? { date: isoDate(), start_time: `${String(next).padStart(2, '0')}:00` } : { date: isoDate(1), start_time: '09:00' };
}

// Create or edit a locum requirement. Defaults the contact to the logged-in user.
export function PostForm({ initial, onSaved }: { initial?: Post; onSaved: (p: Post) => void }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const slot = defaultSlot();
  const [f, setF] = useState({
    role: (initial?.role ?? '') as RoleKey | '',
    specialty: initial?.specialty ?? '',
    place_name: initial?.place_name ?? '',
    city: initial?.city ?? user?.city ?? '',
    area: initial?.area ?? '',
    date: initial && initial.date >= isoDate() ? initial.date : slot.date,
    start_time: initial?.start_time ?? slot.start_time,
    hours: initial?.hours ?? 4,
    pay: initial ? String(initial.pay) : '',
    pay_type: (initial?.pay_type ?? 'hour') as PayType,
    contact_name: initial?.contact_name ?? user?.name ?? '',
    contact_phone: initial?.contact_phone ?? user?.phone ?? '',
    notes: initial?.notes ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    setError(null);
    if (!f.role) return setError(t('fWho'));
    if (!f.city) return setError(t('fCity'));
    if (!Number(f.pay)) return setError(t('fPay'));
    if (!f.contact_name.trim()) return setError(t('fContactName'));
    if (!cleanPhone(f.contact_phone)) return setError(t('fPhone'));
    setBusy(true);
    try {
      const body: PostInput = { ...f, role: f.role as RoleKey, pay: Number(f.pay) };
      const saved = initial ? await api.put<Post>(`/posts/${initial.id}`, body) : await api.post<Post>('/posts', body);
      onSaved(saved);
    } catch (e: any) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  return (
    <View style={{ gap: 14 }}>
      <Card style={{ gap: 12 }}>
        <Text style={s.h3}>{t('fWho')}</Text>
        <View style={s.wrap}>
          {ROLES.map((r) => {
            const on = f.role === r;
            return (
              <Pressable key={r} onPress={() => set('role')(r)} accessibilityRole="button" accessibilityState={{ selected: on }}
                style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9 },
                  on ? { backgroundColor: colors.primary, borderColor: colors.primary } : { backgroundColor: '#fff', borderColor: '#D9E1EC' }]}>
                <Ionicons name={ROLE_ICONS[r]} size={16} color={on ? '#fff' : colors.primary} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: on ? '#fff' : colors.text }}>{t(`role_${r}` as any)}</Text>
              </Pressable>
            );
          })}
        </View>
        <Field label={t('fSpecialty')} placeholder={t('fSpecialtyPh')} value={f.specialty} onChangeText={set('specialty')} />
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={s.label}>{t('fDate')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {DAYS.map((d) => <Chip key={d} label={dayLabel(d, t)} active={f.date === d} onPress={() => set('date')(d)} />)}
        </ScrollView>
        <Select label={t('fStart')} value={f.start_time} allowClear={false}
          options={START_TIMES.map((x) => ({ value: x, label: time12(x) }))} onChange={(v) => v && set('start_time')(v)} />
        <Text style={s.label}>{t('fHours')}</Text>
        <View style={s.wrap}>
          {HOUR_OPTIONS.map((h) => <Chip key={h} label={`${h} ${t('hrs')}`} active={f.hours === h} onPress={() => set('hours')(h)} />)}
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <Field label={t('fPlace')} placeholder={t('fPlacePh')} value={f.place_name} onChangeText={set('place_name')} />
        <Select label={t('fCity')} value={f.city || null} options={CITIES} placeholder={t('choose')} allowClear={false}
          onChange={(v) => set('city')(v ?? '')} />
        <Field label={t('fArea')} placeholder={t('fAreaPh')} value={f.area} onChangeText={set('area')} />
      </Card>

      <Card style={{ gap: 12 }}>
        <Field label={t('fPay')} value={f.pay} onChangeText={(v) => set('pay')(v.replace(/[^\d]/g, ''))} keyboardType="number-pad" placeholder="500" />
        <Segmented value={f.pay_type} onChange={set('pay_type')}
          options={[{ value: 'hour', label: t('perHourLong') }, { value: 'total', label: t('totalLong') }]} />
      </Card>

      <Card style={{ gap: 12 }}>
        <Field label={t('fContactName')} value={f.contact_name} onChangeText={set('contact_name')} />
        <Field label={t('fPhone')} hint={t('fPhoneHint')} value={f.contact_phone} onChangeText={set('contact_phone')}
          keyboardType="phone-pad" maxLength={14} placeholder="98765 43210" />
        <Field label={t('fNotes')} placeholder={t('fNotesPh')} value={f.notes} onChangeText={set('notes')} multiline />
      </Card>

      {error && <ErrorBox message={error} />}
      <Btn title={initial ? t('saveChanges') : t('publish')} icon={initial ? 'checkmark' : 'paper-plane-outline'} onPress={submit} loading={busy} />
    </View>
  );
}
