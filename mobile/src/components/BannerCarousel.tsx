import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, useWindowDimensions, View } from 'react-native';

import { categoryImage } from '../data/categories';
import { Radius, Spacing, useTheme } from '../theme';
import { AppText } from './AppText';
import type { Icon } from './icons';

export type BannerSlide = {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  icon?: Icon;
  categoryId?: string;
  style: 'ink' | 'success' | 'brand';
};

const gradients: Record<BannerSlide['style'], [string, string]> = {
  ink: ['#292929', '#0F0F0F'],
  success: ['#1A8C54', '#0A5433'],
  brand: ['#FF4500', '#C73600'],
};

/** Carrossel de banners quase 16:9 na Início; troca sozinho a cada 5 s (não com Reduzir Movimento). */
export function BannerCarousel({ slides }: { slides: BannerSlide[] }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const cardWidth = width - Spacing.md * 2;
  const step = cardWidth + Spacing.sm;
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList<BannerSlide>>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (reduceMotion || slides.length < 2) return;
    const timer = setTimeout(() => {
      const next = (index + 1) % slides.length;
      list.current?.scrollToOffset({ offset: next * step, animated: true });
      setIndex(next);
    }, 5000);
    return () => clearTimeout(timer);
  }, [index, reduceMotion, slides.length, step]);

  return (
    <View style={{ gap: Spacing.sm }}>
      <FlatList
        ref={list}
        horizontal
        data={slides}
        keyExtractor={(s) => s.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: Spacing.sm }}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / step))}
        renderItem={({ item }) => <BannerCard slide={item} width={cardWidth} />}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }} accessible={false} importantForAccessibility="no-hide-descendants">
        {slides.map((s, i) => (
          <View key={s.id} style={{ width: i === index ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: i === index ? colors.text : colors.separator }} />
        ))}
      </View>
    </View>
  );
}

function BannerCard({ slide, width }: { slide: BannerSlide; width: number }) {
  const image = slide.categoryId ? categoryImage(slide.categoryId) : undefined;
  const IconComponent = slide.icon;
  return (
    <View
      accessible
      accessibilityLabel={`${slide.kicker}: ${slide.title}. ${slide.subtitle}`}
      style={{ width, aspectRatio: 16 / 8.5, borderRadius: Radius.card, borderCurve: 'continuous', overflow: 'hidden' }}>
      <LinearGradient colors={gradients[slide.style]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      {image !== undefined ? (
        <Image source={image} contentFit="contain" style={{ position: 'absolute', right: -18, bottom: -14, width: 130, height: 130, transform: [{ rotate: '-12deg' }] }} />
      ) : IconComponent ? (
        <View style={{ position: 'absolute', right: -10, bottom: -10, transform: [{ rotate: '-12deg' }] }}>
          <IconComponent size={96} weight="fill" color={slide.style === 'ink' ? '#FF4500' : 'rgba(255,255,255,0.25)'} />
        </View>
      ) : null}
      <View style={{ flex: 1, padding: Spacing.md, gap: Spacing.xs }}>
        <AppText size="footnote" weight="semibold" style={{ color: '#FFFFFF', opacity: 0.85 }}>
          {slide.kicker}
        </AppText>
        <AppText font="brand" weight="extrabold" size="title" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: '#FFFFFF' }}>
          {slide.title}
        </AppText>
        <View style={{ flex: 1 }} />
        <AppText size="footnote" weight="medium" numberOfLines={2} style={{ color: '#FFFFFF', opacity: 0.9, maxWidth: 220 }}>
          {slide.subtitle}
        </AppText>
      </View>
    </View>
  );
}
