import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Platform, useWindowDimensions, StatusBar } from 'react-native';
import { theme as staticTheme, lightTheme, darkTheme, crimsonTheme } from '../constants/theme';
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

  const themeConfigs = {
    light: lightTheme,
    dark: darkTheme,
    crimson: crimsonTheme
  };
  const currentTheme = themeConfigs[activeTheme] || lightTheme;

  const appTitle = isTe ? "వాస్తు సర్వస్వం" : "Vastu Sarvaswam";
  const appSubtitle = isTe ? "స్వయం చాలిత వాస్తు ప్రణాళికా వ్యవస్థ" : "Architectural Vastu Auto-Layout";

  if (Platform.OS === 'web') {
    const isDark = activeTheme === 'dark';
    const isCrimson = activeTheme === 'crimson';

    // Pill navbar (template: white rounded-full bar with a soft shadow, centred,
    // max 1024px). The brand colour takes the place of the template's indigo.
    const pageBg = isDark ? '#121212' : (isCrimson ? '#FFF1F2' : '#F7F2E8');
    const pillBg = isDark ? '#1C1C1E' : '#FFFFFF';
    const textColor = isDark ? '#F4F4F5' : '#111827'; // gray-900
    const mutedColor = isDark ? '#A1A1AA' : '#6B7280';
    const brand = isDark ? '#FBBF24' : (isCrimson ? '#990000' : '#1F3D2B');
    const brandHover = isDark ? '#F59E0B' : (isCrimson ? '#7A0000' : '#14291D');
    const ctaText = isDark ? '#111111' : '#FFFFFF';
    const iconBorder = isDark ? '#3F3F46' : '#CBD5E1'; // slate-300
    const iconHoverBg = isDark ? '#27272A' : '#F3F4F6'; // gray-100

    // Six links, the logo and the actions need about 1180px in one row; below
    // that the links move into the slide-out menu (the template's md breakpoint).
    const showLinks = isDesktop && width >= 1180;

    const go = (id) => {
      setMobileOpen(false);
      if (typeof setActiveTab === 'function') setActiveTab(id);
    };
    const cycleTheme = () => {
      if (typeof setActiveTheme !== 'function') return;
      if (activeTheme === 'light') setActiveTheme('dark');
      else if (activeTheme === 'dark') setActiveTheme('crimson');
      else setActiveTheme('light');
    };

    const navLink = (item, { large = false } = {}) => {
      const isActive = activeTab === item.id;
      const isLocked = item.id !== 'input' && !hasCalculated;
      return (
        <Pressable
          key={item.id}
          accessibilityRole="link"
          accessibilityState={{ disabled: isLocked, selected: isActive }}
          onPress={() => !isLocked && go(item.id)}
          style={styles.navLink}
        >
          {({ hovered }) => (
            <>
              <Text style={[
                large ? styles.navLinkTextLarge : styles.navLinkText,
                { color: isActive || (hovered && !isLocked) ? brand : textColor },
                isActive && { fontWeight: '600' },
                isLocked && { opacity: 0.45 },
              ]}>
                {isTe ? item.labelTe : item.labelEn}
              </Text>
              {isLocked && <Ionicons name="lock-closed" size={large ? 12 : 10} color={mutedColor} style={{ marginLeft: 4, opacity: 0.6 }} />}
            </>
          )}
        </Pressable>
      );
    };

    const iconButton = (key, label, onPress, children) => (
      <Pressable key={key} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
        {({ hovered }) => (
          <View style={[styles.iconBtn, { borderColor: iconBorder, backgroundColor: hovered ? iconHoverBg : 'transparent' }]}>
            {children}
          </View>
        )}
      </Pressable>
    );

    const cta = (extra) => (
      <Pressable accessibilityRole="button" onPress={() => go('login')}>
        {({ hovered }) => (
          <View style={[styles.cta, { backgroundColor: hovered ? brandHover : brand }, extra]}>
            <Text style={[styles.ctaText, { color: ctaText }]}>{isTe ? 'ప్రారంభించండి' : 'Get Started'}</Text>
          </View>
        )}
      </Pressable>
    );

    return (
      <View style={[styles.webHeaderOuter, { backgroundColor: pageBg }]}>
        <View style={[styles.pill, { backgroundColor: pillBg }, isDark && styles.pillDark]}>
          {/* Logo */}
          <Pressable accessibilityRole="link" accessibilityLabel="Vastu Sarvaswam home" style={styles.logoSection} onPress={() => go('home')}>
            <VastuLogo size={30} />
            <Text style={[styles.logoText, { color: isDark ? '#FFFFFF' : '#1F3D2B' }]}>{appTitle}</Text>
          </Pressable>

          {/* Links (desktop) */}
          {showLinks && navItems.length > 0 && (
            <View style={styles.navRow}>
              {navItems.map((item) => navLink(item))}
            </View>
          )}

          {/* Actions */}
          <View style={styles.actions}>
            {iconButton('theme', 'Change theme', cycleTheme,
              <Ionicons name={isDark ? 'moon-outline' : 'sunny-outline'} size={15} color={isDark ? '#F4F4F5' : '#353535'} />)}
            {iconButton('lang', isTe ? 'Switch to English' : 'Switch to Telugu', () => setLanguage(isTe ? 'en' : 'te'),
              <Text style={[styles.langText, { color: isDark ? '#F4F4F5' : '#353535' }]}>{isTe ? 'EN' : 'తె'}</Text>)}
            {showLinks && cta()}
            {!showLinks && (
              <Pressable accessibilityRole="button" accessibilityLabel="Open menu" onPress={() => setMobileOpen(true)} style={styles.menuBtn}>
                <Ionicons name="menu-outline" size={26} color={isDark ? '#D4D4D8' : '#4B5563'} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Mobile menu: full-screen blurred overlay that slides open */}
        {!showLinks && (
          <View
            pointerEvents={mobileOpen ? 'auto' : 'none'}
            style={[
              styles.mobileMenu,
              { width: mobileOpen ? '100%' : '0%', backgroundColor: isDark ? 'rgba(18,18,18,0.6)' : 'rgba(255,255,255,0.5)' },
            ]}
          >
            <View style={styles.mobileMenuInner}>
              {navItems.map((item) => navLink(item, { large: true }))}
              {cta({ marginTop: 8, paddingHorizontal: 28, paddingVertical: 10 })}
              <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => setMobileOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={26} color={isDark ? '#D4D4D8' : '#4B5563'} />
              </Pressable>
            </View>
          </View>
        )}
      </View>
    );
  }

  // Mobile App Native Viewport Header (Original Design - Unchanged)
  return (
    <View style={[styles.appHeaderOuter, { backgroundColor: currentTheme.colors.accent }]}>
      <View style={[styles.appHeaderContainer, { backgroundColor: currentTheme.colors.primary }]}>
        <View style={styles.appHeaderBody}>
          
          {/* Left Side: Brand Logo and Title */}
          <View style={styles.appLeftSection}>
            <View style={{ marginRight: 10, alignSelf: 'center' }}>
              <VastuLogo size={30} />
            </View>
            <View style={styles.appTextGroup}>
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800', letterSpacing: 0.5 }}>{appTitle}</Text>
              <Text style={{ color: '#EEF2F6', fontSize: 9, fontWeight: '500', opacity: 0.75, marginTop: 1 }}>{appSubtitle}</Text>
            </View>
          </View>

          {/* Right Side: Tools & Actions */}
          <View style={styles.appRightSection}>
            
            <TouchableOpacity 
              style={styles.appThemeBtn} 
              onPress={() => {
                if (typeof setActiveTheme === 'function') {
                  if (activeTheme === 'light') setActiveTheme('dark');
                  else if (activeTheme === 'dark') setActiveTheme('crimson');
                  else setActiveTheme('light');
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="color-filter-outline" size={16} color="#FFFFFF" />
            </TouchableOpacity>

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
      <View style={[styles.appGoldAccentLine, { backgroundColor: currentTheme.colors.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Web: pill navbar
  webHeaderOuter: {
    width: '100%',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    zIndex: 999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 1120, // the template's max-w-5xl, widened a little for six links
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 9999,
    // Tailwind "shadow"
    boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)',
  },
  pillDark: {
    boxShadow: '0 1px 3px 0 rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: '#27272A',
  },
  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  logoText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 24,
    marginHorizontal: 20,
  },
  navLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navLinkText: {
    fontSize: 14,
    fontWeight: '400',
    transitionProperty: 'color',
    transitionDuration: '150ms',
  },
  navLinkTextLarge: {
    fontSize: 18,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 0,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    transitionProperty: 'background-color',
    transitionDuration: '150ms',
  },
  langText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cta: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 9999,
    alignItems: 'center',
    transitionProperty: 'background-color',
    transitionDuration: '150ms',
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '500',
  },
  menuBtn: {
    padding: 2,
  },
  mobileMenu: {
    position: 'fixed',
    top: 0,
    left: 0,
    height: '100%',
    overflow: 'hidden',
    zIndex: 1000,
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    transitionProperty: 'width',
    transitionDuration: '300ms',
  },
  mobileMenuInner: {
    flex: 1,
    minWidth: 260,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  closeBtn: {
    marginTop: 4,
    padding: 4,
  },

  // App native styles (Unchanged)
  appHeaderOuter: {
    paddingBottom: 4.5,
    paddingHorizontal: 2.5,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
    zIndex: 100,
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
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
  appLogoBadge: {
    width: 38,
    height: 38,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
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
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  appLangBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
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
