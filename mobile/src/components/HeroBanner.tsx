import React, { useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/Text';
import { colors, radius } from '@/lib/theme';
import { useI18n, type TKey } from '@/lib/i18n';

// Advertisement slides for the top of the home screen. Placeholder content: swap in the client's real ads here.
const SLIDES: { title: TKey; sub: TKey; cta?: TKey; href?: '/post' | '/find'; icon: keyof typeof Ionicons.glyphMap; bg: string }[] = [
  { title: 'ad1Title', sub: 'ad1Sub', cta: 'ad1Cta', href: '/post', icon: 'heart-outline', bg: colors.primary },
  { title: 'ad2Title', sub: 'ad2Sub', cta: 'ad2Cta', href: '/find', icon: 'time-outline', bg: colors.navy },
  { title: 'ad3Title', sub: 'ad3Sub', icon: 'megaphone-outline', bg: '#0E7490' },
];

export function HeroBanner() {
  const { t } = useI18n();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  // Typed from the component's own ref prop (React Native 0.88 does not export the instance type).
  type ScrollRef = NonNullable<React.ComponentProps<typeof ScrollView>['ref']> extends React.Ref<infer I> ? I : never;
  const ref = useRef<ScrollRef | null>(null);
  const touching = useRef(false);

  // Auto-advance every 5 s, unless the user is swiping.
  useEffect(() => {
    if (!width) return;
    const id = setInterval(() => {
      if (touching.current) return;
      setIndex((i) => {
        const next = (i + 1) % SLIDES.length;
        ref.current?.scrollTo({ x: next * width, animated: true });
        return next;
      });
    }, 5000);
    return () => clearInterval(id);
  }, [width]);

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    touching.current = false;
    if (width) setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap: 10 }}>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => { touching.current = true; }} onMomentumScrollEnd={onEnd}
        style={{ borderRadius: radius.lg }}>
        {width > 0 && SLIDES.map((sl) => (
          <View key={sl.title} style={{ width, minHeight: 168, backgroundColor: sl.bg, borderRadius: radius.lg, padding: 20, overflow: 'hidden', justifyContent: 'space-between' }}>
            <View style={{ position: 'absolute', right: -30, top: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.08)' }} />
            <Ionicons name={sl.icon} size={74} color="rgba(255,255,255,0.18)" style={{ position: 'absolute', right: 18, bottom: 14 }} />
            <View style={{ gap: 6, paddingRight: 70 }}>
              <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600' }}>{t('ad')}</Text>
              </View>
              <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800', letterSpacing: -0.3 }}>{t(sl.title)}</Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 20 }}>{t(sl.sub)}</Text>
            </View>
            {sl.cta && sl.href && (
              <Pressable onPress={() => router.push(sl.href!)} accessibilityRole="button"
                style={({ pressed }) => [{ alignSelf: 'flex-start', marginTop: 12, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }, pressed && { opacity: 0.85 }]}>
                <Text style={{ color: sl.bg, fontWeight: '700', fontSize: 14 }}>{t(sl.cta)}</Text>
              </Pressable>
            )}
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
        {SLIDES.map((sl, i) => (
          <View key={sl.title} style={{ width: i === index ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === index ? colors.primary : '#C9D3E3' }} />
        ))}
      </View>
    </View>
  );
}
