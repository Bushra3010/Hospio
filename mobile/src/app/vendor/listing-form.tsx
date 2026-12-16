import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Btn, ErrorBox, Field, Loading, Screen, Select } from '@/components/ui';
import { useMeta } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { goBack } from '@/lib/nav';
import type { Listing } from '@/lib/types';

const blank = {
  category: '', service_type: '', listing_type: '', title: '', location: '', price: '', price_unit: '', availability: 'Available', description: '',
};

export default function ListingForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const nav = useNavigation();
  const { org } = useAuth();
  const meta = useMeta();
  const [f, setF] = useState({ ...blank, location: org?.city ?? '' });
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { nav.setOptions({ title: id ? 'Edit listing' : 'New listing' }); }, [id, nav]);
  useEffect(() => {
    if (!id) return;
    api.get<Listing>(`/listings/${id}`).then((l) => setF({
      category: l.category, service_type: l.service_type, listing_type: l.listing_type, title: l.title, location: l.location,
      price: l.price?.toString() ?? '', price_unit: l.price_unit ?? '', availability: l.availability, description: l.description ?? '',
    })).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [id]);

  const set = (k: keyof typeof blank) => (v: string | null) =>
    setF((x) => ({ ...x, [k]: v ?? '', ...(k === 'category' && v !== x.category ? { service_type: '' } : {}) }));
  const serviceTypes = meta?.marketplaceCategories.find((c) => c.key === f.category)?.serviceTypes ?? [];

  const save = async () => {
    setError(null); setBusy(true);
    try {
      if (id) await api.put(`/listings/${id}`, f); else await api.post('/listings', f);
      notify(id ? 'Listing updated' : 'Listing published');
      goBack();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  if (loading) return <Loading />;
  return (
    <Screen>
      {error && <ErrorBox message={error} />}
      <Select label="Category *" value={f.category} allowClear={false} placeholder="Choose"
        options={(meta?.marketplaceCategories ?? []).map((c) => ({ value: c.key, label: c.name }))} onChange={set('category')} />
      <Select label="Service type *" value={f.service_type} options={serviceTypes} onChange={set('service_type')} allowClear={false}
        placeholder={f.category ? 'Choose' : 'Choose a category first'} />
      <Select label="Listing type *" value={f.listing_type} options={meta?.listingTypes ?? []} onChange={set('listing_type')} allowClear={false} placeholder="Choose" />
      <Field label="Title *" value={f.title} onChangeText={set('title')} placeholder="e.g. Fowler hospital bed" />
      <Select label="Location *" value={f.location} options={meta?.locations ?? []} onChange={set('location')} allowClear={false} placeholder="Choose" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Price (₹)" value={f.price} onChangeText={set('price')} keyboardType="number-pad" hint="Leave empty for price on request" /></View>
        <View style={{ flex: 1 }}><Field label="Unit" value={f.price_unit} onChangeText={set('price_unit')} placeholder="per bed / per month" /></View>
      </View>
      <Select label="Availability" value={f.availability} options={meta?.availability ?? []} onChange={set('availability')} allowClear={false} />
      <Field label="Description" value={f.description} onChangeText={set('description')} multiline />
      <Btn title={id ? 'Save changes' : 'Publish listing'} onPress={save} loading={busy} />
    </Screen>
  );
}
