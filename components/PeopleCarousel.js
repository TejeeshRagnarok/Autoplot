import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  Dimensions,
  Platform,
  Animated,
  Easing
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fontFamilies } from '../constants/theme';

const AUTOPLAY_MS = 3200;

export default function WorkflowCarousel({ theme, language }) {
  // Website workflow steps (exact original copy & images preserved)
  const steps = [
    {
      title: language === 'te' ? "దశ 1: కొలతలు నమోదు చేయండి" : "Step 1: Input Dimensions",
      desc: language === 'te' ? "మీ ప్లాట్ యొక్క పొడవు, వెడల్పు మరియు రోడ్డు ఫేసింగ్ దిశను నమోదు చేయండి." : "Enter your plot length, width, and exact road-facing compass direction.",
      img: 'https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?auto=format&fit=crop&w=480&h=320&q=80'
    },
    {
      title: language === 'te' ? "దశ 2: వాస్తు గణనలు" : "Step 2: Vastu Calculations",
      desc: language === 'te' ? "మా ఇంజిన్ యోని, ఆదాయ, వ్యయ గణిత సూత్రాల ఆధారంగా విశ్లేషిస్తుంది." : "Our engine computes Vedic mathematical formulas to calculate optimal room sectors.",
      img: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=480&h=320&q=80'
    },
    {
      title: language === 'te' ? "దశ 3: ఆటో లేఅవుట్ జనరేషన్" : "Step 3: Auto Layout Generation",
      desc: language === 'te' ? "మీ స్థలానికి సరిపోయేలా పూర్తి 2D ఫ్లోర్ ప్లాన్‌ను ఆటోమేటిక్‌గా రూపొందిస్తుంది." : "Drafts an optimized, fully functional 2D floor plan layout automatically.",
      img: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=480&h=320&q=80'
    },
    {
      title: language === 'te' ? "దశ 4: ప్రాపర్టీ ఇన్స్పెక్టర్" : "Step 4: Property Audit",
      desc: language === 'te' ? "ప్రతి గది యొక్క వాస్తు ఫలితాలు మరియు దిద్దుబాట్లను పరిశీలించండి." : "Audit the compliance status and alternative dimensions for individual rooms.",
      img: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=480&h=320&q=80'
    },
    {
      title: language === 'te' ? "దశ 5: పిడిఎఫ్ నివేదికను డౌన్‌లోడ్ చేయండి" : "Step 5: PDF Report Export",
      desc: language === 'te' ? "రూపొందించిన బ్లూప్రింట్ మరియు వాస్తు ఫలితాల PDF రిపోర్ట్‌ను డౌన్‌లోడ్ చేసుకోండి." : "Export the blueprint diagrams and mathematical compliance audits to a PDF report.",
      img: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=480&h=320&q=80'
    },
  ];

  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = backward
  const [paused, setPaused] = useState(false);
  const [windowWidth, setWindowWidth] = useState(Dimensions.get('window').width);

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setWindowWidth(window.width);
    });
    return () => subscription?.remove();
  }, []);

  const isSmall = windowWidth < 768;

  const colors = theme?.colors || {
    background: '#F2E9DA',
    surface: '#FFFFFF',
    text: '#141D26',
    textSecondary: '#52606D',
    border: '#D5C3AA',
    primary: '#7A182B',
    accent: '#8B1E32',
  };
  const isDark = theme?.name === 'dark' || theme?.name === 'crimson' || colors.background === '#3E0F1A' || colors.background === '#3E0F1A' || colors.background === '#000000';
  const styles = getStyles(isSmall, colors, isDark);

  const selectStep = (nextIdx) => {
    const normalized = (nextIdx + steps.length) % steps.length;
    if (normalized === active) return;
    const forward = (normalized - active + steps.length) % steps.length <= steps.length / 2;
    setDirection(forward ? 1 : -1);
    setActive(normalized);
  };

  // Continuous smooth autoplay (never gets stuck paused while watching)
  useEffect(() => {
    const timer = setInterval(() => {
      setDirection(1);
      setActive((current) => (current + 1) % steps.length);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [active]);

  // Native fallback animations
  const nativeFade = useRef(new Animated.Value(1)).current;
  const nativeSlide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (Platform.OS === 'web') return;
    nativeFade.setValue(0.65);
    nativeSlide.setValue(direction * 18);
    Animated.parallel([
      Animated.timing(nativeFade, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(nativeSlide, { toValue: 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]).start();
  }, [active]);

  const leftIdx = (active - 1 + steps.length) % steps.length;
  const rightIdx = (active + 1) % steps.length;

  // Web silky GPU-accelerated coverflow deck
  if (Platform.OS === 'web') {
    const accent = colors.accent || '#8B1E32';
    const primary = isDark ? accent : (colors.primary || '#7A182B');
    return (
      <div
        style={{
          width: '100%',
          padding: isSmall ? '48px 16px' : '64px 24px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <style>{`
          @keyframes wfSlideNext {
            0% { opacity: 0; transform: translateX(34px) scale(0.96); }
            100% { opacity: 1; transform: translateX(0) scale(1); }
          }
          @keyframes wfSlidePrev {
            0% { opacity: 0; transform: translateX(-34px) scale(0.96); }
            100% { opacity: 1; transform: translateX(0) scale(1); }
          }
          @keyframes wfProgressFill {
            0% { transform: scaleX(0); }
            100% { transform: scaleX(1); }
          }
          @keyframes wfImgZoom {
            0% { transform: scale(1.06); }
            100% { transform: scale(1); }
          }
        `}</style>

        {/* Header (exact original labels) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginBottom: 40, textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 999,
              border: `1px solid ${isDark ? 'rgba(235, 220, 195,0.3)' : 'rgba(122, 24, 43,0.14)'}`,
              background: isDark ? 'rgba(235, 220, 195,0.10)' : colors.surface,
            }}
          >
            <Ionicons name="git-branch-outline" size={12} color={accent} />
            <span style={{ fontSize: 10, fontWeight: 700, color: primary, letterSpacing: 1.4, fontFamily: fontFamilies.mono }}>
              {language === 'te' ? 'పని విధానం' : 'WORKFLOW'}
            </span>
          </div>
          <h2
            style={{
              margin: 0,
              fontSize: isSmall ? 26 : 36,
              fontWeight: 700,
              color: colors.text,
              fontFamily: fontFamilies.heading,
              letterSpacing: '-0.02em',
            }}
          >
            {language === 'te' ? 'ఇది ఎలా పనిచేస్తుంది' : 'How It Works'}
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: 14.5,
              color: colors.textSecondary,
              maxWidth: 480,
              lineHeight: '22px',
              fontFamily: fontFamilies.body,
            }}
          >
            {language === 'te'
              ? '5 సాధారణ దశల్లో మీ వాస్తు అనుకూలమైన 2D ఫ్లోర్ ప్లాన్‌ను పొందండి.'
              : 'Get your optimized, Vastu-compliant 2D house plan in 5 simple steps.'}
          </p>
        </div>

        {/* Coverflow Stage */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 1080,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isSmall ? 0 : 24,
            perspective: '1200px',
          }}
        >
          {/* Prev arrow */}
          {!isSmall && (
            <button
              type="button"
              aria-label="Previous step"
              onClick={() => selectStep(active - 1)}
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                color: colors.text,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(62, 15, 26,0.06)',
                transition: 'transform 160ms ease, border-color 160ms ease',
              }}
              onMouseOver={(e) => { e.currentTarget.style.borderColor = accent; e.currentTarget.style.transform = 'scale(1.06)'; }}
              onMouseOut={(e) => { e.currentTarget.style.borderColor = colors.border; e.currentTarget.style.transform = 'scale(1)'; }}
            >
              <Ionicons name="chevron-back" size={18} color={colors.text} />
            </button>
          )}

          {/* Left side tilted preview */}
          {!isSmall && (
            <div
              onClick={() => selectStep(leftIdx)}
              style={{
                width: 210,
                cursor: 'pointer',
                opacity: 0.55,
                transform: 'rotateY(16deg) scale(0.9)',
                transformOrigin: 'right center',
                transition: 'opacity 280ms ease, transform 380ms cubic-bezier(0.22,1,0.36,1)',
                textAlign: 'center',
                flexShrink: 0,
              }}
              onMouseOver={(e) => { e.currentTarget.style.opacity = '0.88'; e.currentTarget.style.transform = 'rotateY(8deg) scale(0.94)'; }}
              onMouseOut={(e) => { e.currentTarget.style.opacity = '0.55'; e.currentTarget.style.transform = 'rotateY(16deg) scale(0.9)'; }}
            >
              <div style={{ width: '100%', height: 138, borderRadius: 12, overflow: 'hidden', border: `1px solid ${colors.border}`, background: colors.surface }}>
                <img src={steps[leftIdx].img} alt={steps[leftIdx].title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: colors.textSecondary, marginTop: 10, fontFamily: fontFamilies.body }}>
                {steps[leftIdx].title}
              </div>
            </div>
          )}

          {/* Center active card with directional slide + image settle zoom */}
          <div
            key={active}
            style={{
              width: isSmall ? '100%' : 430,
              maxWidth: 430,
              background: colors.surface,
              borderRadius: 16,
              border: `1px solid ${colors.border}`,
              borderTop: `3px solid ${accent}`,
              overflow: 'hidden',
              boxShadow: isDark ? '0 18px 42px rgba(0,0,0,0.45)' : '0 18px 42px rgba(62, 15, 26,0.10)',
              animation: `${direction >= 0 ? 'wfSlideNext' : 'wfSlidePrev'} 420ms cubic-bezier(0.22, 1, 0.36, 1) both`,
              flexShrink: 0,
            }}
          >
            <div style={{ position: 'relative', width: '100%', height: isSmall ? 210 : 250, overflow: 'hidden' }}>
              <img
                src={steps[active].img}
                alt={steps[active].title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  animation: 'wfImgZoom 700ms cubic-bezier(0.22, 1, 0.36, 1) both',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(62, 15, 26,0.45) 0%, transparent 45%)',
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: 12,
                  left: 12,
                  padding: '4px 10px',
                  borderRadius: 6,
                  background: 'rgba(62, 15, 26,0.82)',
                  border: `1px solid ${accent}`,
                  color: '#FFFFFF',
                  fontSize: 11.5,
                  fontWeight: 600,
                  fontFamily: fontFamilies.mono,
                  backdropFilter: 'blur(6px)',
                }}
              >
                0{active + 1} / 0{steps.length}
              </div>
            </div>

            <div style={{ padding: '18px 20px 22px', textAlign: 'center' }}>
              <div style={{ fontSize: 17, fontWeight: 700, color: colors.text, fontFamily: fontFamilies.heading, marginBottom: 6 }}>
                {steps[active].title}
              </div>
              <div style={{ fontSize: 13.5, lineHeight: '21px', color: colors.textSecondary, fontFamily: fontFamilies.body }}>
                {steps[active].desc}
              </div>
            </div>
          </div>

          {/* Right side tilted preview */}
          {!isSmall && (
            <div
              onClick={() => selectStep(rightIdx)}
              style={{
                width: 210,
                cursor: 'pointer',
                opacity: 0.55,
                transform: 'rotateY(-16deg) scale(0.9)',
                transformOrigin: 'left center',
                transition: 'opacity 280ms ease, transform 380ms cubic-bezier(0.22,1,0.36,1)',
                textAlign: 'center',
                flexShrink: 0,
              }}
              onMouseOver={(e) => { e.currentTarget.style.opacity = '0.88'; e.currentTarget.style.transform = 'rotateY(-8deg) scale(0.94)'; }}
              onMouseOut={(e) => { e.currentTarget.style.opacity = '0.55'; e.currentTarget.style.transform = 'rotateY(-16deg) scale(0.9)'; }}
            >
              <div style={{ width: '100%', height: 138, borderRadius: 12, overflow: 'hidden', border: `1px solid ${colors.border}`, background: colors.surface }}>
                <img src={steps[rightIdx].img} alt={steps[rightIdx].title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: colors.textSecondary, marginTop: 10, fontFamily: fontFamilies.body }}>
                {steps[rightIdx].title}
              </div>
            </div>
          )}

          {/* Next arrow */}
          {!isSmall && (
            <button
              type="button"
              aria-label="Next step"
              onClick={() => selectStep(active + 1)}
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                color: colors.text,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(62, 15, 26,0.06)',
                transition: 'transform 160ms ease, border-color 160ms ease',
              }}
              onMouseOver={(e) => { e.currentTarget.style.borderColor = accent; e.currentTarget.style.transform = 'scale(1.06)'; }}
              onMouseOut={(e) => { e.currentTarget.style.borderColor = colors.border; e.currentTarget.style.transform = 'scale(1)'; }}
            >
              <Ionicons name="chevron-forward" size={18} color={colors.text} />
            </button>
          )}
        </div>

        {/* Animated Progress Dots */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 28 }}>
          {steps.map((_, i) => {
            const isAct = i === active;
            return (
              <button
                key={i}
                type="button"
                aria-label={`Go to step ${i + 1}`}
                onClick={() => selectStep(i)}
                style={{
                  position: 'relative',
                  width: isAct ? 40 : 10,
                  height: 8,
                  borderRadius: 999,
                  padding: 0,
                  border: 'none',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  background: colors.border,
                  transition: 'width 260ms cubic-bezier(0.22,1,0.36,1)',
                }}
              >
                {isAct && (
                  <span
                    key={`fill-${active}-${paused}`}
                    style={{
                      display: 'block',
                      width: '100%',
                      height: '100%',
                      background: accent,
                      transformOrigin: 'left center',
                      animation: `wfProgressFill ${AUTOPLAY_MS}ms linear both`,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Native fallback
  return (
    <View style={styles.sectionContainer}>
      <View style={styles.headerBox}>
        <View style={styles.tagBadge}>
          <Ionicons name="git-branch-outline" size={12} color={colors.accent} style={{ marginRight: 4 }} />
          <Text style={styles.tagBadgeText}>{language === 'te' ? "పని విధానం" : "WORKFLOW"}</Text>
        </View>
        <Text style={styles.mainHeading}>{language === 'te' ? "ఇది ఎలా పనిచేస్తుంది" : "How It Works"}</Text>
        <Text style={styles.subtitle}>
          {language === 'te'
            ? "5 సాధారణ దశల్లో మీ వాస్తు అనుకూలమైన 2D ఫ్లోర్ ప్లాన్‌ను పొందండి."
            : "Get your optimized, Vastu-compliant 2D house plan in 5 simple steps."}
        </Text>
      </View>

      <View style={styles.carouselContainer}>
        <Animated.View style={[styles.activeCard, { opacity: nativeFade, transform: [{ translateX: nativeSlide }] }]}>
          <View style={styles.activeImageContainer}>
            <Image source={{ uri: steps[active].img }} style={styles.image} />
            <View style={styles.stepIndicatorBadge}>
              <Text style={styles.stepIndicatorText}>{active + 1}</Text>
            </View>
          </View>
          <Text style={styles.activeName}>{steps[active].title}</Text>
          <Text style={styles.activeDesc}>{steps[active].desc}</Text>
        </Animated.View>
      </View>

      <View style={styles.dotsContainer}>
        {steps.map((_, i) => (
          <TouchableOpacity key={i} onPress={() => selectStep(i)} style={[styles.dot, i === active && styles.activeDot]} />
        ))}
      </View>
    </View>
  );
}

const getStyles = (isSmall, colors, isDark) => StyleSheet.create({
  sectionContainer: {
    width: '100%',
    paddingVertical: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  headerBox: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(235, 220, 195,0.12)' : colors.surface,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 1,
  },
  mainHeading: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 480,
    lineHeight: 20,
  },
  carouselContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 20,
  },
  activeCard: {
    flexDirection: 'column',
    alignItems: 'center',
    width: '100%',
  },
  activeImageContainer: {
    width: '100%',
    height: 200,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.border,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  stepIndicatorBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepIndicatorText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  activeName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 16,
    textAlign: 'center',
  },
  activeDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 320,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  activeDot: {
    width: 22,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  }
});
