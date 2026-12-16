import React from 'react';
import {
  Modal, Pressable, ScrollView, View,
} from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Btn, Chip, s } from './ui';
import { colors } from '@/lib/theme';
import { useI18n } from '@/lib/i18n';

export function FilterModal({ visible, onClose, onClear, children }: {
  visible: boolean; onClose: () => void; onClear: () => void; children: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderColor: colors.border, backgroundColor: '#fff' }}>
          <Text style={[s.h2, { flex: 1 }]}>{t('filters')}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close filters">
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>{children}</ScrollView>
        <View style={{ flexDirection: 'row', gap: 10, padding: 16, borderTopWidth: 1, borderColor: colors.border, backgroundColor: '#fff' }}>
          <Btn title={t('clearFilters')} variant="secondary" onPress={onClear} style={{ flex: 1 }} />
          <Btn title={t('apply')} onPress={onClose} style={{ flex: 1 }} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

// Search box + filter button + active-filter count, used at the top of list screens.
export function SearchBar({ value, onChange, onSubmit, onOpenFilters, activeCount, placeholder }: {
  value: string; onChange: (v: string) => void; onSubmit?: () => void; onOpenFilters: () => void;
  activeCount: number; placeholder: string;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={[s.input, { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          returnKeyType="search"
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          style={{ flex: 1, fontSize: 15, color: colors.text, minHeight: 44 }}
        />
      </View>
      <Pressable onPress={onOpenFilters} style={[s.input, { justifyContent: 'center', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 4 }]}
        accessibilityLabel="Open filters">
        <Ionicons name="options-outline" size={20} color={colors.primary} />
        {activeCount > 0 && (
          <View style={{ backgroundColor: colors.accent, borderRadius: 10, minWidth: 18, paddingHorizontal: 5 }}>
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700', textAlign: 'center' }}>{activeCount}</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

export function ChipRow<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {options.map((o) => <Chip key={o.value} label={o.label} active={o.value === value} onPress={() => onChange(o.value)} />)}
    </ScrollView>
  );
}
