import React, { useState } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, TextInputProps, View, ViewStyle, StyleProp,
} from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, dotColors, radius, statusColors } from '@/lib/theme';
import { cap, initials } from '@/lib/format';

export function Screen({ children, refreshing, onRefresh, padded = true }: {
  children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; padded?: boolean;
}) {
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[padded && { padding: 16 }, { paddingBottom: 40, gap: 14 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Status bar area is white to match the white top bar under it.
export function SafeTop({ children, crumb, right }: { children: React.ReactNode; crumb?: string; right?: React.ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: crumb !== undefined ? '#fff' : colors.bg }}>
      {crumb !== undefined && <TopBar crumb={crumb} right={right} />}
      <View style={{ flex: 1, backgroundColor: colors.bg }}>{children}</View>
    </SafeAreaView>
  );
}

// White bar with brand tile and breadcrumb: "HospioJob › Jobs".
export function TopBar({ crumb, right }: { crumb: string; right?: React.ReactNode }) {
  return (
    <View style={s.topBar}>
      <BrandMark />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
        <Text style={{ color: colors.muted, fontSize: 15 }}>HospioJob</Text>
        {crumb ? <Ionicons name="chevron-forward" size={14} color={colors.placeholder} /> : null}
        {crumb ? <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }} numberOfLines={1}>{crumb}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.5 }}>H</Text>
    </View>
  );
}

// Big page heading with a muted subtitle, as on the client's dashboard.
export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.h1}>{title}</Text>
      {subtitle ? <Text style={[s.muted, { fontSize: 15 }]}>{subtitle}</Text> : null}
    </View>
  );
}

// Rounded tinted square holding an icon.
export function IconTile({ icon, fg = colors.primary, bg = colors.primarySoft, size = 52 }: {
  icon: keyof typeof Ionicons.glyphMap; fg?: string; bg?: string; size?: number;
}) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={size * 0.46} color={fg} />
    </View>
  );
}

// Full-width stat card: icon tile, label, big value, note.
export function StatCard({ icon, fg, bg, label, value, note, onPress }: {
  icon: keyof typeof Ionicons.glyphMap; fg?: string; bg?: string; label: string; value: number | string; note?: string; onPress?: () => void;
}) {
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start', padding: 20 }}>
      <IconTile icon={icon} fg={fg} bg={bg} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.muted, fontSize: 15, fontWeight: '500' }}>{label}</Text>
        <Text style={{ color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 }}>{value}</Text>
        {note ? <Text style={[s.muted, { fontSize: 14 }]}>{note}</Text> : null}
      </View>
    </Card>
  );
}

// Card with a title and a two-column table (uppercase header, coloured dots).
export function TableCard({ title, columns, rows, onRowPress }: {
  title: string; columns: [string, string]; rows: { label: string; value: number | string }[]; onRowPress?: (label: string) => void;
}) {
  return (
    <View style={[s.card, { padding: 0, overflow: 'hidden' }]}>
      <Text style={[s.h2, { padding: 20, paddingBottom: 16 }]}>{title}</Text>
      <View style={[s.tableRow, { backgroundColor: colors.tableHead, paddingVertical: 12 }]}>
        <Text style={[s.tableHead, { flex: 1 }]}>{columns[0].toUpperCase()}</Text>
        <Text style={s.tableHead}>{columns[1].toUpperCase()}</Text>
      </View>
      {rows.map((r, i) => (
        <Pressable key={r.label} onPress={onRowPress ? () => onRowPress(r.label) : undefined}
          style={({ pressed }) => [s.tableRow, pressed && onRowPress && { backgroundColor: colors.tableHead }]}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: dotColors[i % dotColors.length] }} />
          <Text style={{ flex: 1, fontSize: 16, color: colors.text }} numberOfLines={1}>{r.label}</Text>
          <Text style={{ fontSize: 16, color: colors.text, fontWeight: '500' }}>{r.value}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { opacity: 0.85 }]}>{children}</Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
export function Btn({ title, onPress, variant = 'primary', icon, loading, disabled, small, style }: {
  title: string; onPress?: () => void; variant?: BtnVariant; icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = {
    primary: { bg: colors.primary, fg: '#fff', bd: colors.primary },
    accent: { bg: colors.accent, fg: '#fff', bd: colors.accent },
    secondary: { bg: '#fff', fg: colors.primary, bd: '#C9D6F2' },
    ghost: { bg: 'transparent', fg: colors.primary, bd: 'transparent' },
    danger: { bg: '#fff', fg: colors.danger, bd: '#F5C2C2' },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.btn, small && s.btnSmall, { backgroundColor: v.bg, borderColor: v.bd },
        off && { opacity: 0.5 }, pressed && !off && { opacity: 0.8 }, style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={small ? 15 : 18} color={v.fg} />}
          <Text style={[s.btnText, small && { fontSize: 13 }, { color: v.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({ label, hint, style, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.placeholder}
        style={[s.input, props.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 10 }, style]}
        {...props}
      />
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Select({ label, value, options, onChange, placeholder = 'Any', allowClear = true }: {
  label: string; value: string | null | undefined; options: (string | { value: string; label: string })[];
  onChange: (v: string | null) => void; placeholder?: string; allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  const current = opts.find((o) => o.value === value);
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <Pressable style={[s.input, s.selectBox]} onPress={() => setOpen(true)} accessibilityRole="button">
        <Text style={{ color: current ? colors.text : colors.placeholder, flex: 1 }} numberOfLines={1}>{current?.label ?? placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={s.sheet} onPress={() => {}}>
            <Text style={[s.h2, { marginBottom: 8 }]}>{label}</Text>
            <FlatList
              data={allowClear ? [{ value: '__clear', label: placeholder }, ...opts] : opts}
              keyExtractor={(o) => o.value}
              renderItem={({ item }) => {
                const selected = item.value === value || (item.value === '__clear' && !value);
                return (
                  <Pressable
                    style={[s.option, selected && { backgroundColor: colors.primarySoft }]}
                    onPress={() => { onChange(item.value === '__clear' ? null : item.value); setOpen(false); }}
                  >
                    <Text style={{ color: selected ? colors.primary : colors.text, fontWeight: selected ? '700' : '400', flex: 1 }}>{item.label}</Text>
                    {selected && <Ionicons name="checkmark" size={18} color={colors.primary} />}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
      <Text style={{ fontSize: 13, color: active ? '#fff' : colors.text }}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <View style={s.segment}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, value === o.value && s.segActive]}>
          <Text style={{ textAlign: 'center', fontSize: 13, fontWeight: '600', color: value === o.value ? colors.primary : colors.muted }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Badge({ label, fg = colors.primary, bg = colors.primarySoft, icon }: {
  label: string; fg?: string; bg?: string; icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      {icon && <Ionicons name={icon} size={12} color={fg} />}
      <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export const StatusBadge = ({ status }: { status: string }) => {
  const c = statusColors[status] ?? { fg: colors.muted, bg: colors.neutralSoft };
  return <Badge label={cap(status)} fg={c.fg} bg={c.bg} />;
};

export const VerifiedBadge = ({ label = 'Verified' }: { label?: string }) => (
  <Badge label={label} icon="shield-checkmark" fg={colors.success} bg={colors.successSoft} />
);

export function Avatar({ name, size = 44, color = colors.primary }: { name: string; size?: number; color?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.36 }}>{initials(name)}</Text>
    </View>
  );
}

export function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Ionicons name={icon} size={14} color={colors.muted} />
      <Text style={s.metaText}>{text}</Text>
    </View>
  );
}

export function Loading() {
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={colors.primary} size="large" /></View>;
}

export function Empty({ title, subtitle, icon = 'search-outline', action }: {
  title: string; subtitle?: string; icon?: keyof typeof Ionicons.glyphMap; action?: React.ReactNode;
}) {
  return (
    <View style={{ alignItems: 'center', padding: 32, gap: 8 }}>
      <Ionicons name={icon} size={40} color="#A0AEC0" />
      <Text style={[s.h2, { textAlign: 'center' }]}>{title}</Text>
      {subtitle ? <Text style={[s.muted, { textAlign: 'center' }]}>{subtitle}</Text> : null}
      {action}
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={s.error}>
      <Text style={{ color: colors.danger, flex: 1 }}>{message}</Text>
      {onRetry && <Btn small variant="danger" title="Retry" onPress={onRetry} />}
    </View>
  );
}

export function Logo({ size = 24 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      <Text style={{ fontSize: size, fontWeight: '800', color: colors.primary, letterSpacing: -0.5 }}>Hospio</Text>
      <Text style={{ fontSize: size, fontWeight: '800', color: colors.accent, letterSpacing: -0.5 }}>Job</Text>
      <Ionicons name="add" size={size * 0.7} color={colors.accent} style={{ marginLeft: -2, marginTop: -4 }} />
    </View>
  );
}

export function StatTile({ value, label, onPress }: { value: number | string; label: string; onPress?: () => void }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center', paddingVertical: 16, gap: 2 }} onPress={onPress}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: colors.primary, letterSpacing: -0.5 }}>{value}</Text>
      <Text style={[s.muted, { fontSize: 12, textAlign: 'center' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Text>
    </Card>
  );
}

export function ListRow({ icon, title, subtitle, onPress, right }: {
  icon: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string; onPress?: () => void; right?: React.ReactNode;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.tableHead }]}>
      <View style={s.rowIcon}><Ionicons name={icon} size={20} color={colors.primary} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>{title}</Text>
        {subtitle ? <Text style={[s.muted, { fontSize: 13 }]}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color="#A0AEC0" /> : null)}
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card, borderRadius: radius.lg, padding: 18, borderWidth: 1, borderColor: colors.border,
    shadowColor: '#0B1A47', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1,
  },
  topBar: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#fff', borderBottomWidth: 1, borderColor: colors.border,
  },
  tableRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 16,
    borderTopWidth: 1, borderColor: colors.border,
  },
  tableHead: { fontSize: 13, fontWeight: '600', color: colors.muted, letterSpacing: 1.2 },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50,
    paddingHorizontal: 20, borderRadius: radius.md, borderWidth: 1,
  },
  btnSmall: { minHeight: 36, paddingHorizontal: 12 },
  btnText: { fontSize: 16, fontWeight: '600' },
  label: { fontSize: 15, fontWeight: '600', color: '#3E4E6B' },
  hint: { fontSize: 12, color: colors.muted },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#D9E1EC', borderRadius: radius.md,
    paddingHorizontal: 16, minHeight: 52, fontSize: 16, color: colors.text,
  },
  selectBox: { flexDirection: 'row', alignItems: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: '70%' },
  option: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 12, borderRadius: radius.sm },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: '#D9E1EC', backgroundColor: '#fff',
  },
  segment: { flexDirection: 'row', backgroundColor: '#E2E8F2', borderRadius: radius.md, padding: 4 },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: radius.sm },
  segActive: { backgroundColor: '#fff' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' },
  h1: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.6 },
  h2: { fontSize: 19, fontWeight: '700', color: colors.text, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  body: { color: colors.text, fontSize: 15, lineHeight: 22 },
  metaText: { color: colors.muted, fontSize: 13 },
  error: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.accentSoft, borderRadius: radius.md, padding: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 4, borderRadius: radius.sm },
  rowIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
