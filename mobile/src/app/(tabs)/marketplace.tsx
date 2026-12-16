import React, { useState } from 'react';
import {
  Pressable, Switch, View,
} from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Btn, ErrorBox, Empty, Field, IconTile, Loading, SafeTop, Screen, Select, s } from '@/components/ui';
import { ListingCard } from '@/components/cards';
import { ChipRow, FilterModal, SearchBar } from '@/components/FilterModal';
import { useFetch, useMeta } from '@/lib/hooks';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import type { Listing, MarketCategory } from '@/lib/types';

// Tile tints in the client's palette, one per category.
const TINTS = [
  { fg: colors.primary, bg: colors.primarySoft }, { fg: colors.purple, bg: colors.purpleSoft }, { fg: colors.accent, bg: colors.accentSoft },
  { fg: colors.teal, bg: colors.tealSoft }, { fg: colors.success, bg: colors.successSoft }, { fg: colors.warning, bg: colors.warningSoft },
];

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  licensing: 'document-text-outline', furniture: 'bed-outline', setup: 'construct-outline',
  equipment: 'pulse-outline', nabh: 'ribbon-outline', property: 'business-outline',
};
const EMPTY = { category: '', location: '', service_type: '', listing_type: '', availability: '', min_budget: '', max_budget: '', sort: 'views', verified: '' };

export default function MarketplaceScreen() {
  const { t } = useI18n();
  const { user } = useAuth();
  const meta = useMeta();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [f, setF] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const cats = useFetch<MarketCategory[]>('/marketplace/categories');
  const listings = useFetch<Listing[]>('/listings', { q: query, ...f });
  const set = (k: keyof typeof EMPTY) => (v: string | null) =>
    setF((x) => ({ ...x, [k]: v ?? '', ...(k === 'category' ? { service_type: '' } : {}) }));
  const active = Object.entries(f).filter(([k, v]) => k !== 'sort' && v).length;
  const catName = (key: string) => cats.data?.find((c) => c.key === key)?.name;
  const serviceTypes = f.category
    ? meta?.marketplaceCategories.find((c) => c.key === f.category)?.serviceTypes ?? []
    : meta?.marketplaceCategories.flatMap((c) => c.serviceTypes) ?? [];

  return (
    <SafeTop crumb={t('market')}>
      <Screen refreshing={listings.loading && !!listings.data} onRefresh={() => { listings.reload(); cats.reload(); }}>
        <View>
          <Text style={s.h1}>{t('marketTitle')}</Text>
          <Text style={s.muted}>Find licensing services, equipment, ICU/OT setup vendors, NABH consultants and healthcare properties.</Text>
        </View>
        {user?.role === 'vendor' && (
          <Btn icon="add-circle-outline" title="Add a listing" onPress={() => router.push('/vendor/listing-form')} />
        )}
        <View style={[s.wrap, { gap: 10 }]}>
          {cats.data?.map((c, i) => {
            const on = f.category === c.key;
            const tint = TINTS[i % TINTS.length];
            return (
              <Pressable key={c.key} onPress={() => set('category')(on ? null : c.key)}
                style={[s.card, { width: '48%', flexGrow: 1, padding: 12, gap: 6 }, on && { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}>
                <IconTile icon={ICONS[c.key] ?? 'grid-outline'} size={42} fg={tint.fg} bg={on ? '#fff' : tint.bg} />
                <Text style={{ fontWeight: '700', color: colors.text, fontSize: 13 }} numberOfLines={2}>{c.name}</Text>
                <Text style={s.metaText}>{c.count} listing{c.count === 1 ? '' : 's'}</Text>
              </Pressable>
            );
          })}
        </View>
        <SearchBar value={q} onChange={setQ} onSubmit={() => setQuery(q)} onOpenFilters={() => setOpen(true)}
          activeCount={active} placeholder="Product, service or vendor" />
        <ChipRow value={f.sort as 'views' | 'latest' | 'price_asc' | 'price_desc'} onChange={set('sort')}
          options={[{ value: 'views', label: 'Most viewed' }, { value: 'latest', label: 'Latest' },
            { value: 'price_asc', label: 'Price: low to high' }, { value: 'price_desc', label: 'Price: high to low' }]} />
        <Text style={s.metaText}>{listings.data ? `${listings.data.length} ${t('listingsFound')}` : ' '}</Text>
        {listings.error ? <ErrorBox message={listings.error} onRetry={listings.reload} /> : null}
        {listings.loading && !listings.data ? <Loading /> : listings.data?.length === 0 ? (
          <Empty icon="storefront-outline" title={t('noResults')} subtitle={t('noResultsSub')} />
        ) : listings.data?.map((l) => <ListingCard key={l.id} listing={l} categoryName={catName(l.category)} />)}
      </Screen>

      <FilterModal visible={open} onClose={() => { setOpen(false); setQuery(q); }} onClear={() => setF(EMPTY)}>
        <Select label="Category" value={f.category} placeholder="All"
          options={(meta?.marketplaceCategories ?? []).map((c) => ({ value: c.key, label: c.name }))} onChange={set('category')} />
        <Select label="Location" value={f.location} options={meta?.locations ?? []} onChange={set('location')} placeholder="All" />
        <Select label="Service type" value={f.service_type} options={serviceTypes} onChange={set('service_type')} placeholder="All" />
        <Select label="Listing type" value={f.listing_type} options={meta?.listingTypes ?? []} onChange={set('listing_type')} placeholder="All" />
        <Select label="Availability" value={f.availability} options={meta?.availability ?? []} onChange={set('availability')} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Min budget (₹)" value={f.min_budget} onChangeText={set('min_budget')} keyboardType="number-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Max budget (₹)" value={f.max_budget} onChangeText={set('max_budget')} keyboardType="number-pad" /></View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.label}>Verified vendors only</Text>
          <Switch value={f.verified === '1'} onValueChange={(v) => set('verified')(v ? '1' : '')} trackColor={{ true: colors.primary }} />
        </View>
      </FilterModal>
    </SafeTop>
  );
}
