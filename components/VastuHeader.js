import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Platform, useWindowDimensions, StatusBar } from 'react-native';
import { lightTheme, darkTheme, crimsonTheme, fontFamilies } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import VastuLogo from './VastuLogo';

export default function VastuHeader({
  language,
  setLanguage,
  activeTheme = 'light',
  setActiveTheme,
  compassAngle = "0",
  showMenuButton = false,
  onMenuPress,
  activeTab,
  setActiveTab,
  navItems = [],
  hasCalculated = false,
  isDesktop = false
}) {
  const { width } = useWindowDimensions();
  const isTe = language === 'te';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Reset scrolled state when changing tabs
  React.useEffect(() => {
    setIsScrolled(false);
  }, [activeTab]);

  // Listen to scroll events in capture phase so nested RN-Web ScrollViews trigger the morph
  React.useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let rafId = null;
    const handleScroll = (e) => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const target = e.target;
        let top = 0;
        if (target === document || target === window) {
          top = window.scrollY || document.documentElement.scrollTop || 0;
        } else if (target && typeof target.scrollTop === 'number') {
          // Ignore tiny horizontal or internal picker scrolls
          if (target.scrollHeight > target.clientHeight + 40 && target.clientHeight > 220) {
            top = target.scrollTop;
          } else {
            return;
          }
        }
        setIsScrolled(top > 32);
      });
    };
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const themeConfigs = {
    light: lightTheme,
    dark: darkTheme,
    crimson: crimsonTheme
  };
  const currentTheme = themeConfigs[activeTheme] || lightTheme;
  const c = currentTheme.colors;

  const appTitle = isTe ? "వాస్తు సర్వస్వం" : "Vastu Sarvaswam";
  const appSubtitle = isTe ? "స్వయం చాలిత వాస్తు ప్రణాళికా వ్యవస్థ" : "Architectural Vastu Auto-Layout";

  if (Platform.OS === 'web') {
    const isDark = activeTheme === 'dark' || activeTheme === 'crimson';
    const isCrimson = activeTheme === 'crimson';

    const barBg = isScrolled
      ? (isDark ? 'rgba(62, 15, 26, 0.90)' : 'rgba(251, 247, 240, 0.92)')
      : (isDark ? '#4B1320' : '#FBF7F0');
    const barBorder = isScrolled
      ? (isDark ? 'rgba(235, 220, 195, 0.28)' : 'rgba(122, 24, 43, 0.18)')
      : (isDark ? 'rgba(235, 220, 195, 0.16)' : 'rgba(122, 24, 43, 0.14)');
    const barShadow = isScrolled
      ? (isDark
          ? '0 12px 32px rgba(24, 4, 9, 0.48)'
          : '0 10px 28px rgba(88, 16, 30, 0.12)')
      : (isDark
          ? '0 1px 0 rgba(235, 220, 195, 0.08)'
          : '0 1px 0 rgba(122, 24, 43, 0.08)');

    const brandFill = isDark ? '#EBDCC3' : '#7A182B';
    const brandHover = isDark ? '#F3E8D5' : '#901E34';
    const ctaText = isDark ? '#3E0F1A' : '#FBF7F0';
    const activeBg = isDark ? 'rgba(235, 220, 195, 0.15)' : 'rgba(122, 24, 43, 0.09)';
    const hoverBg = isDark ? 'rgba(235, 220, 195, 0.08)' : 'rgba(122, 24, 43, 0.05)';
    const utilityBg = isDark ? '#3E0F1A' : c.background;

    const showLinks = isDesktop && width >= 1120;

    const go = (id) => {
      setMobileOpen(false);
      if (typeof setActiveTab === 'function') setActiveTab(id);
    };

    const cycleTheme = () => {
      if (typeof setActiveTheme !== 'function') return;
      setActiveTheme(activeTheme === 'dark' ? 'light' : 'dark');
    };

    const themeIcon = activeTheme === 'dark' ? 'moon-outline' : 'sunny-outline';

    const themeLabel = activeTheme === 'dark' ? 'Theme: Dark' : 'Theme: Light';

    const navLink = (item, { large = false } = {}) => {
      const isActive = activeTab === item.id;
      const isLocked = item.id !== 'input' && !hasCalculated;
      return (
        <Pressable
          key={item.id}
          accessibilityRole="link"
          accessibilityState={{ disabled: isLocked, selected: isActive }}
          onPress={() => !isLocked && go(item.id)}
          style={large ? styles.navLinkLarge : styles.navLink}
        >
          {({ hovered }) => (
            <View
              style={[
                !large && styles.navLinkPill,
                !large && {
                  backgroundColor: isActive ? activeBg : (hovered && !isLocked ? hoverBg : 'transparent'),
                  borderColor: isActive ? (isDark ? 'rgba(235,220,195,0.28)' : 'rgba(122,24,43,0.18)') : 'transparent',
                },
              ]}
            >
              <Text style={[
                large ? styles.navLinkTextLarge : styles.navLinkText,
                {
                  color: isActive
                    ? (isDark ? c.accent : c.primary)
                    : hovered && !isLocked
                      ? c.text
                      : c.textSecondary,
                  fontFamily: large ? fontFamilies.heading : fontFamilies.body,
                  fontWeight: isActive ? '600' : '500',
                },
                isLocked && { opacity: 0.44 },
              ]}>
                {isTe ? item.labelTe : item.labelEn}
              </Text>
              {isLocked && (
                <Ionicons
                  name="lock-closed-outline"
                  size={large ? 13 : 11}
                  color={c.textSecondary}
                  style={{ marginLeft: 5, opacity: 0.5 }}
                />
              )}
              {isActive && !large && (
                <View style={[styles.activeAccentBar, { backgroundColor: c.accent }]} />
              )}
            </View>
          )}
        </Pressable>
      );
    };

    const cta = (extra) => (
      <Pressable accessibilityRole="button" onPress={() => go('login')}>
        {({ hovered }) => (
          <View
            style={[
              styles.cta,
              {
                backgroundColor: hovered ? brandHover : brandFill,
                borderColor: isDark ? '#2C2C32' : c.border,
                transform: [{ translateY: hovered ? -1 : 0 }],
                boxShadow: hovered
                  ? (isDark ? '0 4px 12px rgba(0,0,0,0.35)' : '0 4px 12px rgba(24,24,27,0.12)')
                  : 'none',
              },
              extra,
            ]}
          >
            <Text style={[styles.ctaText, { color: ctaText, fontFamily: fontFamilies.body }]}>
              {isTe ? 'ప్రారంభించండి' : 'Get Started'}
            </Text>
            <Ionicons name="arrow-forward" size={13.5} color={isDark ? ctaText : c.accent} />
          </View>
        )}
      </Pressable>
    );

    return (
      <View
        style={[
          styles.webHeaderWrap,
          Platform.OS === 'web' && {
            paddingHorizontal: isScrolled ? 24 : 0,
            paddingTop: isScrolled ? 12 : 0,
          },
        ]}
      >
        <View
          style={[
            styles.webBar,
            {
              backgroundColor: barBg,
              borderColor: barBorder,
              boxShadow: barShadow,
              maxWidth: isScrolled ? 1160 : '100%',
              height: isScrolled ? 58 : 68,
              borderRadius: isScrolled ? 999 : 0,
              borderTopWidth: isScrolled ? 1 : 0,
              borderLeftWidth: isScrolled ? 1 : 0,
              borderRightWidth: isScrolled ? 1 : 0,
              borderBottomWidth: 1,
              paddingHorizontal: isScrolled ? 20 : 28,
              ...(Platform.OS === 'web'
                ? {
                    backdropFilter: isScrolled ? 'blur(10px) saturate(130%)' : 'none',
                    WebkitBackdropFilter: isScrolled ? 'blur(10px) saturate(130%)' : 'none',
                  }
                : {}),
            },
          ]}
        >
          {/* Original Brand Logo & Title (unchanged) */}
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Vastu Sarvaswam home"
            style={styles.logoSection}
            onPress={() => go('home')}
          >
            <View
              style={[
                styles.logoTile,
                {
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(20, 25, 33, 0.16)',
                  backgroundColor: '#6B7785',
                  boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 6px rgba(15,17,21,0.12)',
                },
              ]}
            >
              <VastuLogo size={26} />
            </View>
            <Text style={[styles.logoText, { color: c.text, fontFamily: fontFamilies.heading }]}>
              {appTitle}
            </Text>
          </Pressable>

          {/* Center Navigation Tabs */}
          {showLinks && navItems.length > 0 && (
            <View style={styles.navRow}>
              {navItems.map((item) => navLink(item))}
            </View>
          )}

          {/* Right Language Toggle + CTA (Theme locked to Beige & Maroon) */}
          <View style={styles.actions}>
            <View
              style={[
                styles.utilityCapsule,
                {
                  backgroundColor: c.background,
                  borderColor: c.border,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isTe ? 'Switch to English' : 'Switch to Telugu'}
                onPress={() => setLanguage(isTe ? 'en' : 'te')}
                title={isTe ? 'Switch to English' : 'Switch to Telugu'}
              >
                {({ hovered, pressed }) => (
                  <View
                    style={[
                      styles.utilityLangBtn,
                      {
                        backgroundColor: 'transparent',
                        transform: pressed
                          ? 'scale(0.94)'
                          : hovered
                            ? 'translateY(-1px) scale(1.04)'
                            : 'translateY(0px) scale(1)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langText,
                        {
                          color: hovered ? c.accent : c.text,
                          fontFamily: fontFamilies.mono,
                        },
                      ]}
                    >
                      {isTe ? 'EN' : 'తె'}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>

            {showLinks && cta()}
            {!showLinks && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open menu"
                onPress={() => setMobileOpen(true)}
                style={[styles.menuBtn, { borderColor: c.border, backgroundColor: utilityBg }]}
              >
                <Ionicons name="menu-outline" size={20} color={c.text} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Responsive Slide/Fade Menu */}
        {!showLinks && (
          <View
            style={[
              styles.mobileMenu,
              {
                opacity: mobileOpen ? 1 : 0,
                pointerEvents: mobileOpen ? 'auto' : 'none',
                backgroundColor: isDark ? 'rgba(62, 15, 26, 0.97)' : 'rgba(242, 233, 218, 0.97)',
              },
            ]}
          >
            <View style={styles.mobileMenuInner}>
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                  backgroundColor: '#6B7785',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <VastuLogo size={36} />
              </View>
              <Text style={[styles.mobileBrandTitle, { color: c.text, fontFamily: fontFamilies.heading }]}>
                {appTitle}
              </Text>
              <View style={[styles.mobileDivider, { backgroundColor: c.accent }]} />
              {navItems.map((item) => navLink(item, { large: true }))}
              {cta({ marginTop: 12, paddingHorizontal: 28, paddingVertical: 11 })}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close menu"
                onPress={() => setMobileOpen(false)}
                style={[styles.closeBtn, { borderColor: c.border, backgroundColor: c.surface }]}
              >
                <Ionicons name="close" size={20} color={c.text} />
              </Pressable>
            </View>
          </View>
        )}
      </View>
    );
  }

  // Mobile App Native Viewport Header
  return (
    <View style={[styles.appHeaderOuter, { backgroundColor: c.accent }]}>
      <View style={[styles.appHeaderContainer, { backgroundColor: c.primary }]}>
        <View style={styles.appHeaderBody}>
          <View style={styles.appLeftSection}>
            <View style={{ marginRight: 10, alignSelf: 'center' }}>
              <VastuLogo size={30} />
            </View>
            <View style={styles.appTextGroup}>
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 }}>{appTitle}</Text>
              <Text style={{ color: '#EEF2F6', fontSize: 9, fontWeight: '500', opacity: 0.8, marginTop: 1 }}>{appSubtitle}</Text>
            </View>
          </View>

          <View style={styles.appRightSection}>
            <TouchableOpacity
              style={styles.appLangBtn}
              onPress={() => setLanguage(language === 'en' ? 'te' : 'en')}
              activeOpacity={0.8}
            >
              <Text style={styles.appLangText}>{language === 'en' ? 'తెలుగు' : 'EN'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <View style={[styles.appGoldAccentLine, { backgroundColor: c.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  webHeaderWrap: {
    width: '100%',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
    zIndex: 999,
    ...Platform.select({
      web: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        backgroundColor: 'transparent',
        pointerEvents: 'none',
        contain: 'layout style',
        transitionProperty: 'padding',
        transitionDuration: '280ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    }),
  },
  webBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: '100%',
    height: 68,
    alignSelf: 'center',
    paddingHorizontal: 28,
    borderRadius: 0,
    borderWidth: 1,
    gap: 16,
    ...Platform.select({
      web: {
        transform: 'translateZ(0)',
        willChange: 'max-width, border-radius, height',
        pointerEvents: 'auto',
        transitionProperty: 'max-width, height, border-radius, padding, background-color, border-color, box-shadow',
        transitionDuration: '280ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    }),
  },
  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flexShrink: 0,
    paddingRight: 4,
  },
  logoTile: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.35,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  navLink: {
    justifyContent: 'center',
  },
  navLinkPill: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    transitionProperty: 'background-color, border-color',
    transitionDuration: '160ms',
  },
  activeAccentBar: {
    position: 'absolute',
    bottom: 2,
    left: 14,
    right: 14,
    height: 2,
    borderRadius: 2,
  },
  navLinkLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  navLinkText: {
    fontSize: 13.5,
    letterSpacing: -0.05,
    transitionProperty: 'color',
    transitionDuration: '150ms',
  },
  navLinkTextLarge: {
    fontSize: 22,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
  },
  utilityCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    height: 36,
    overflow: 'hidden',
  },
  utilityBtn: {
    width: 38,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    transitionProperty: 'background-color, transform',
    transitionDuration: '200ms',
    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
    cursor: 'pointer',
  },
  utilityLangBtn: {
    paddingHorizontal: 13,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    transitionProperty: 'background-color, transform',
    transitionDuration: '200ms',
    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
    cursor: 'pointer',
  },
  utilityDivider: {
    width: 1,
    height: 18,
  },
  langText: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.35,
    transitionProperty: 'color',
    transitionDuration: '200ms',
    transitionTimingFunction: 'ease',
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 9,
    borderWidth: 1,
    transitionProperty: 'background-color, transform, box-shadow',
    transitionDuration: '180ms',
  },
  ctaText: {
    fontSize: 13.5,
    fontWeight: '600',
    letterSpacing: -0.05,
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mobileMenu: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    transitionProperty: 'opacity',
    transitionDuration: '220ms',
  },
  mobileMenuInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    padding: 32,
  },
  mobileBrandTitle: {
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  mobileDivider: {
    width: 44,
    height: 2,
    borderRadius: 2,
    marginBottom: 6,
  },
  closeBtn: {
    marginTop: 14,
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Mobile App Native styles
  appHeaderOuter: {
    paddingBottom: 4.5,
    paddingHorizontal: 2.5,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
    zIndex: 100,
    position: 'relative',
    boxShadow: '0 5px 10px rgba(0, 0, 0, 0.18)',
    elevation: 10,
  },
  appHeaderContainer: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 48 : (Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 4 : 20),
    paddingBottom: 8,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },
  appHeaderBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 76,
  },
  appLeftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  appTextGroup: {
    justifyContent: 'center',
  },
  appRightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  appThemeBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  appLangBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  appLangText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  appGoldAccentLine: {
    position: 'absolute',
    bottom: 0,
    left: 2.5,
    right: 2.5,
    height: 4.5,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  }
});
