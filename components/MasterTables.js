import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { lightTheme, fontFamilies } from '../constants/theme';
import { NAKSHATRAS, TELUGU_VARGA, PADAS_32, PANCHABHOOTA_CHART } from '../constants/vastuData';
import VastuFooter from './VastuFooter';

export default function MasterTables({ language, theme: propTheme }) {
  const { width: winWidth } = useWindowDimensions();
  const isCompact = winWidth < 680;
  const isTe = language === 'te';
  const [activeSubTab, setActiveSubTab] = useState(1);
  const activeTheme = propTheme || lightTheme;
  const c = activeTheme.colors;
  const isDark = activeTheme.name === 'dark' || c.background === '#3E0F1A' || c.background === '#000000';
  const styles = getStyles(activeTheme, isDark, isCompact);

  const tabs = [
    { id: 1, label: isTe ? "నక్షత్రాలు" : "Nakshatras", count: NAKSHATRAS.length, icon: 'star-outline' },
    { id: 2, label: isTe ? "తెలుగు వర్గం" : "Varga Padam", count: TELUGU_VARGA.length, icon: 'text-outline' },
    { id: 3, label: isTe ? "32 పదాలు" : "32 Padas", count: PADAS_32.length, icon: 'compass-outline' },
    { id: 4, label: isTe ? "పంచభూత" : "Panchabhoota", count: PANCHABHOOTA_CHART.length, icon: 'layers-outline' },
  ];

  const getElementColor = (elem) => {
    const name = (elem || '').toLowerCase();
    if (name.includes("water") || name.includes("జల")) return '#0284C7';
    if (name.includes("fire") || name.includes("అగ్ని")) return '#C24130';
    if (name.includes("earth") || name.includes("భూ")) return '#B45309';
    if (name.includes("air") || name.includes("వాయు")) return '#15803D';
    return '#6366F1';
  };

  const getElementIcon = (elem) => {
    const name = (elem || '').toLowerCase();
    if (name.includes("water") || name.includes("జల")) return 'water-outline';
    if (name.includes("fire") || name.includes("అగ్ని")) return 'flame-outline';
    if (name.includes("earth") || name.includes("భూ")) return 'cube-outline';
    if (name.includes("air") || name.includes("వాయు")) return 'cloudy-outline';
    return 'planet-outline';
  };

  const renderNakshatrasTable = () => (
    <View style={[styles.tableWrap, Platform.OS === 'web' && { animation: 'mtFade 280ms cubic-bezier(0.22,1,0.36,1) both' }]}>
      <View style={styles.tableHeaderRow}>
        <Text style={[styles.headerCell, { width: 72, textAlign: 'center' }]}>S.No</Text>
        <Text style={[styles.headerCell, { flex: 1.4, textAlign: 'left', paddingLeft: 14 }]}>{isTe ? "నక్షత్రం" : "Nakshatra"}</Text>
        <Text style={[styles.headerCell, { flex: 1.2, textAlign: 'left', paddingLeft: 14 }]}>{isTe ? "రాశి" : "Rashi"}</Text>
      </View>
      {NAKSHATRAS.map((item, idx) => (
        <View
          key={item.id}
          style={[
            styles.tableDataRow,
            { backgroundColor: idx % 2 === 0 ? c.surface : (isDark ? c.background : '#FAF8F4') },
            idx === NAKSHATRAS.length - 1 && { borderBottomWidth: 0 },
          ]}
        >
          <View style={{ width: 72, alignItems: 'center' }}>
            <Text style={styles.indexPill}>{String(item.id).padStart(2, '0')}</Text>
          </View>
          <Text style={[styles.dataCell, { flex: 1.4, textAlign: 'left', paddingLeft: 14, fontWeight: '600' }]}>
            {isTe ? item.nameTe : item.nameEn}
          </Text>
          <Text style={[styles.dataCell, { flex: 1.2, textAlign: 'left', paddingLeft: 14, color: c.textSecondary }]}>
            {isTe ? item.rashiTe : item.rashiEn}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderTeluguVargaTable = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ width: '100%' }}
      contentContainerStyle={{ minWidth: '100%', justifyContent: 'center' }}
    >
      <View style={[styles.tableWrap, { minWidth: isCompact ? 540 : 680, width: '100%' }, Platform.OS === 'web' && { animation: 'mtFade 280ms cubic-bezier(0.22,1,0.36,1) both' }]}>
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.headerCell, { flex: 1.8, textAlign: 'center' }]}>{isTe ? "అక్షరములు" : "Telugu Letters"}</Text>
          <Text style={[styles.headerCell, { flex: 1.3, textAlign: 'center' }]}>{isTe ? "నామ వర్గం" : "Varga Name"}</Text>
          <Text style={[styles.headerCell, { flex: 1.3, textAlign: 'center' }]}>{isTe ? "దిశ (యోని)" : "Yoni (Padam)"}</Text>
        </View>
        {TELUGU_VARGA.map((item, idx) => (
          <View
            key={idx}
            style={[
              styles.tableDataRow,
              { backgroundColor: idx % 2 === 0 ? c.surface : (isDark ? c.background : '#FAF8F4') },
              idx === TELUGU_VARGA.length - 1 && { borderBottomWidth: 0 },
            ]}
          >
            <Text style={[styles.dataCell, { flex: 1.8, textAlign: 'center', paddingHorizontal: 12, fontWeight: '600', fontFamily: fontFamilies.telugu, fontSize: 13 }]}>
              {item.letters}
            </Text>
            <Text style={[styles.dataCell, { flex: 1.3, textAlign: 'center', paddingHorizontal: 10 }]}>
              {isTe ? item.vargaTe : item.vargaEn}
            </Text>
            <Text style={[styles.dataCell, { flex: 1.3, textAlign: 'center', paddingHorizontal: 10, color: isDark ? c.accent : c.primary, fontWeight: '600' }]}>
              {isTe ? item.padamTe : item.padamEn}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const render32PadasTable = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ width: '100%' }}
      contentContainerStyle={{ minWidth: '100%', justifyContent: 'center' }}
    >
      <View style={[styles.tableWrap, { minWidth: isCompact ? 560 : 680, width: '100%' }, Platform.OS === 'web' && { animation: 'mtFade 280ms cubic-bezier(0.22,1,0.36,1) both' }]}>
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.headerCell, { width: 72, textAlign: 'center' }]}>No</Text>
          <Text style={[styles.headerCell, { flex: 1.2, textAlign: 'center' }]}>{isTe ? "పదం" : "Pada"}</Text>
          <Text style={[styles.headerCell, { flex: 1.1, textAlign: 'center' }]}>{isTe ? "దిశ" : "Direction"}</Text>
          <Text style={[styles.headerCell, { flex: 1.4, textAlign: 'center' }]}>{isTe ? "ఫలితం" : "Vastu Devata"}</Text>
        </View>
        {PADAS_32.map((item, idx) => (
          <View
            key={item.id}
            style={[
              styles.tableDataRow,
              { backgroundColor: idx % 2 === 0 ? c.surface : (isDark ? c.background : '#FAF8F4') },
              idx === PADAS_32.length - 1 && { borderBottomWidth: 0 },
            ]}
          >
            <View style={{ width: 72, alignItems: 'center' }}>
              <Text style={styles.indexPill}>{String(item.id).padStart(2, '0')}</Text>
            </View>
            <Text style={[styles.dataCell, { flex: 1.2, textAlign: 'center', paddingHorizontal: 10, fontWeight: '600' }]}>
              {item.name}
            </Text>
            <View style={{ flex: 1.1, alignItems: 'center', paddingHorizontal: 8 }}>
              <Text style={styles.dirBadge}>{isTe ? item.directionTe : item.directionEn}</Text>
            </View>
            <Text style={[styles.dataCell, { flex: 1.4, textAlign: 'center', paddingHorizontal: 10, color: c.textSecondary }]}>
              {isTe ? item.devathaTe : item.devathaEn}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderPanchabhootaCards = () => (
    <View style={[styles.elementGrid, Platform.OS === 'web' && { animation: 'mtFade 280ms cubic-bezier(0.22,1,0.36,1) both' }]}>
      {PANCHABHOOTA_CHART.map((item, idx) => {
        const elColor = getElementColor(item.elementEn);
        const icon = getElementIcon(item.elementEn);
        return (
          <View
            key={idx}
            style={[
              styles.elementCard,
              { borderLeftColor: elColor },
            ]}
          >
            <View style={styles.elementHeader}>
              <View style={[styles.elementIconWrap, { backgroundColor: elColor + '18' }]}>
                <Ionicons name={icon} size={20} color={elColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.elementTitle}>{isTe ? item.elementTe : item.elementEn}</Text>
                <Text style={[styles.elementZone, { color: elColor }]}>{isTe ? item.zoneTe : item.zoneEn}</Text>
              </View>
            </View>
            <View style={styles.elementDivider} />
            <Text style={styles.elementRoomsLabel}>{isTe ? "వాస్తు సూచన" : "Ideal Rooms & Placements"}</Text>
            <Text style={styles.elementRoomsText}>{isTe ? item.roomsTe : item.roomsEn}</Text>
          </View>
        );
      })}
    </View>
  );

  const activeMeta = tabs.find((x) => x.id === activeSubTab) || tabs[0];

  return (
    <View style={styles.pageRoot}>
      {Platform.OS === 'web' && (
        <>
          <style>{`
            @keyframes mtFade {
              0% { opacity: 0; transform: translate3d(0, 8px, 0); }
              100% { opacity: 1; transform: translate3d(0, 0, 0); }
            }
          `}</style>
          <View
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              backgroundImage: `linear-gradient(to right, ${isDark ? 'rgba(235, 220, 195,0.05)' : 'rgba(122, 24, 43,0.04)'} 1px, transparent 1px), linear-gradient(to bottom, ${isDark ? 'rgba(235, 220, 195,0.05)' : 'rgba(122, 24, 43,0.04)'} 1px, transparent 1px)`,
              backgroundSize: '36px 36px',
            }}
          />
        </>
      )}

      <ScrollView style={styles.container} contentContainerStyle={styles.scrollOuter} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
        {/* Header Bar */}
        <View style={styles.headerCard}>
          <View style={styles.headerAccent} />
          <View style={styles.headerBody}>
            <Text style={styles.headerTitle}>{activeMeta.label}</Text>
            <Text style={styles.headerCount}>{activeMeta.count} {isTe ? 'నమోదులు' : 'entries'}</Text>
          </View>
        </View>

        {/* Segmented Architectural Tabs */}
        <View style={styles.subTabRow}>
          {tabs.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.subTabBtn, active && styles.activeSubTabBtn]}
                onPress={() => setActiveSubTab(tab.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? (isDark ? '#3E0F1A' : '#FFFFFF') : c.textSecondary}
                />
                <Text style={[styles.subTabText, active && styles.activeSubTabText]} numberOfLines={1}>
                  {tab.label}
                </Text>
                <Text style={[styles.tabCountBadge, active && styles.tabCountBadgeActive]}>
                  {tab.count}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Table / Cards Content Card */}
        <View style={styles.tableCard}>
          {activeSubTab === 1 && renderNakshatrasTable()}
          {activeSubTab === 2 && renderTeluguVargaTable()}
          {activeSubTab === 3 && render32PadasTable()}
          {activeSubTab === 4 && renderPanchabhootaCards()}
        </View>
        </View>

        {Platform.OS === 'web' && (
          <VastuFooter
            language={language}
            theme={activeTheme}
            activeTheme={activeTheme.name || (isDark ? 'dark' : 'light')}
            style={{ marginTop: 40 }}
          />
        )}
      </ScrollView>
    </View>
  );
}

const getStyles = (theme, isDark, isCompact) => {
  const c = theme.colors;
  return StyleSheet.create({
    pageRoot: {
      flex: 1,
      backgroundColor: c.background,
      position: 'relative',
    },
    container: {
      flex: 1,
      backgroundColor: 'transparent',
      zIndex: 1,
    },
    scrollOuter: {
      width: '100%',
      alignItems: 'stretch',
      paddingBottom: Platform.OS === 'web' ? 0 : 110,
    },
    content: {
      paddingHorizontal: Platform.OS === 'web' ? 24 : 14,
      paddingTop: Platform.OS === 'web' ? 88 : 16,
      paddingBottom: 0,
      width: '100%',
      maxWidth: Platform.OS === 'web' ? 1180 : undefined,
      alignSelf: 'center',
    },
    headerCard: {
      flexDirection: 'row',
      backgroundColor: c.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 16,
      overflow: 'hidden',
      boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.28)' : '0 4px 16px rgba(62, 15, 26,0.045)',
    },
    headerAccent: {
      width: 4,
      backgroundColor: c.accent,
    },
    headerBody: {
      flex: 1,
      paddingVertical: 16,
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerTitle: {
      fontSize: isCompact ? 20 : 24,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.heading,
      letterSpacing: -0.3,
    },
    headerCount: {
      fontSize: 11.5,
      fontWeight: '700',
      color: isDark ? c.accent : c.primary,
      fontFamily: fontFamilies.mono,
      backgroundColor: isDark ? 'rgba(235, 220, 195,0.14)' : c.primaryLight,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      overflow: 'hidden',
    },
    subTabRow: {
      flexDirection: 'row',
      flexWrap: isCompact ? 'wrap' : 'nowrap',
      backgroundColor: c.surface,
      padding: 6,
      borderRadius: 12,
      marginBottom: 18,
      borderWidth: 1,
      borderColor: c.border,
      gap: 6,
    },
    subTabBtn: {
      flex: isCompact ? undefined : 1,
      width: isCompact ? '48.5%' : undefined,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderRadius: 8,
    },
    activeSubTabBtn: {
      backgroundColor: isDark ? c.accent : c.primary,
    },
    subTabText: {
      fontSize: 12.5,
      color: c.textSecondary,
      fontWeight: '600',
      fontFamily: fontFamilies.body,
    },
    activeSubTabText: {
      color: isDark ? '#3E0F1A' : '#FFFFFF',
      fontWeight: '700',
    },
    tabCountBadge: {
      fontSize: 10,
      fontWeight: '700',
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
      backgroundColor: c.background,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 999,
      overflow: 'hidden',
    },
    tabCountBadgeActive: {
      color: isDark ? '#3E0F1A' : '#7A182B',
      backgroundColor: isDark ? 'rgba(255,255,255,0.45)' : '#E5C57B',
    },
    tableCard: {
      backgroundColor: c.surface,
      borderRadius: 14,
      padding: isCompact ? 10 : 18,
      borderWidth: 1,
      borderColor: c.border,
      boxShadow: isDark ? '0 10px 28px rgba(0,0,0,0.3)' : '0 6px 20px rgba(62, 15, 26,0.05)',
    },
    tableWrap: {
      width: '100%',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 10,
      overflow: 'hidden',
    },
    tableHeaderRow: {
      flexDirection: 'row',
      backgroundColor: isDark ? '#3E0F1A' : c.primary,
      paddingVertical: 13,
      alignItems: 'center',
      borderBottomWidth: 2,
      borderBottomColor: c.accent,
    },
    headerCell: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 11,
      letterSpacing: 0.7,
      textTransform: 'uppercase',
      fontFamily: fontFamilies.mono,
    },
    tableDataRow: {
      flexDirection: 'row',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
      alignItems: 'center',
    },
    dataCell: {
      fontSize: 13,
      color: c.text,
      fontFamily: fontFamilies.body,
      lineHeight: 19,
    },
    indexPill: {
      fontSize: 11,
      fontWeight: '700',
      fontFamily: fontFamilies.mono,
      color: isDark ? c.accent : c.primary,
      backgroundColor: isDark ? 'rgba(235, 220, 195,0.12)' : c.primaryLight,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 5,
      overflow: 'hidden',
    },
    dirBadge: {
      fontSize: 11,
      fontWeight: '600',
      color: c.accent,
      fontFamily: fontFamilies.mono,
      backgroundColor: isDark ? 'rgba(235, 220, 195,0.12)' : '#FAF8F4',
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      overflow: 'hidden',
    },
    elementGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
    },
    elementCard: {
      flex: 1,
      minWidth: isCompact ? '100%' : 280,
      backgroundColor: isDark ? c.background : '#FAF8F4',
      borderWidth: 1,
      borderColor: c.border,
      borderLeftWidth: 4,
      borderRadius: 12,
      padding: 18,
      gap: 10,
    },
    elementHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    elementIconWrap: {
      width: 42,
      height: 42,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    elementTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.heading,
    },
    elementZone: {
      fontSize: 11,
      fontWeight: '700',
      fontFamily: fontFamilies.mono,
      letterSpacing: 0.4,
      marginTop: 2,
    },
    elementDivider: {
      height: 1,
      backgroundColor: c.divider,
    },
    elementRoomsLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
      textTransform: 'uppercase',
      letterSpacing: 0.7,
    },
    elementRoomsText: {
      fontSize: 13.5,
      lineHeight: 21,
      color: c.text,
      fontFamily: fontFamilies.body,
    },
  });
};
