import React from 'react';
import { View, Text, StyleSheet, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { lightTheme, fontFamilies } from '../constants/theme';
import {
  NAKSHATRAS,
  calculateTaraBalam,
  getPadamFromVarga,
  validateOpenSpace,
  checkAyaVyayaYoni,
  generateBuildingSize
} from '../constants/vastuData';
import { Ionicons } from '@expo/vector-icons';
import VastuFooter from './VastuFooter';

export default function CoreEngine({ language, state, theme: propTheme }) {
  const { width: winWidth } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && winWidth >= 960;
  const isTablet = Platform.OS === 'web' && winWidth >= 680;
  const isTe = language === 'te';
  const activeTheme = propTheme || lightTheme;
  const c = activeTheme.colors;
  const isDark = activeTheme.name === 'dark' || c.background === '#3E0F1A' || c.background === '#000000';
  const styles = getStyles(activeTheme, isDark, isWide);

  // 1. Nakshatra & Tara Balam (exact existing vastuData calculations)
  const ownerStarObj = NAKSHATRAS.find(n => n.nameEn === state.nakshatra || n.nameTe === state.nakshatra);
  const ownerStarId = ownerStarObj ? ownerStarObj.id : 1;
  const targetStarId = 17; // Anuradha (standard auspicious reference)
  const targetStarObj = NAKSHATRAS.find(n => n.id === targetStarId);
  const taraResult = calculateTaraBalam(ownerStarId, targetStarId);

  // 2. Padam
  const padamResult = getPadamFromVarga(state.ownerName);

  // 3. Open Spaces setback
  const spacesResult = validateOpenSpace(state.eastOpen, state.westOpen, state.northOpen, state.southOpen);
  const setbackNotes = [...(spacesResult.errors || []), ...(spacesResult.warnings || [])];

  // 4. Building Size
  const footprint = generateBuildingSize(
    state.siteLength,
    state.siteWidth,
    state.eastOpen,
    state.westOpen,
    state.northOpen,
    state.southOpen
  );

  // 5. Compute Room Vastu Results once for live score ring + schedule cards
  const roomResults = state.customRooms.map((room) => ({
    room,
    res: checkAyaVyayaYoni(room.width, room.length),
  }));
  const auspiciousCount = roomResults.filter((x) => x.res.status === 'success').length;
  const totalRooms = roomResults.length;
  const scorePct = totalRooms > 0 ? Math.round((auspiciousCount / totalRooms) * 100) : 0;

  // Translations (exact original titles preserved)
  const t = {
    card1Title: isTe ? "నిర్మాణ విస్తీర్ణం (Footprint)" : "Building Footprint Specs",
    card2Title: isTe ? "జన్మ తారాబలం (Tara Balam)" : "Tara Balam Astrology",
    card3Title: isTe ? "నామ అక్షర వర్గం (Yoni Padam)" : "Name Varga & Yoni",
    card4Title: isTe ? "చుట్టుపక్కల ఖాళీ స్థలాలు" : "Setback Spaces Status",
    card5Title: isTe ? "రూమ్స్ ఆయ వ్యయ విశ్లేషణ" : "Room Vastu Analysis Table",
    alternativesLabel: isTe ? "ప్రత్యామ్నాయ పరిమాణాలు (Auspicious Sizes):" : "Recommended Auspicious Sizes:"
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return c.success;
      case 'warning': return c.warning;
      case 'danger': return c.danger;
      default: return c.textSecondary;
    }
  };

  const getStatusBg = (status) => {
    switch (status) {
      case 'success': return isDark ? 'rgba(34,197,94,0.14)' : 'rgba(21,128,61,0.09)';
      case 'warning': return isDark ? 'rgba(245,158,11,0.14)' : 'rgba(180,83,9,0.09)';
      case 'danger': return isDark ? 'rgba(248,113,113,0.14)' : 'rgba(185,28,28,0.09)';
      default: return c.surfaceAlt || c.divider;
    }
  };

  const maxSetback = Math.max(
    6,
    parseFloat(state.eastOpen) || 0,
    parseFloat(state.westOpen) || 0,
    parseFloat(state.northOpen) || 0,
    parseFloat(state.southOpen) || 0
  );

  // Circular SVG Score Ring geometry
  const ringR = 38;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - scorePct / 100);

  return (
    <View style={styles.pageRoot}>
      {Platform.OS === 'web' && (
        <>
          <style>{`
            @keyframes vcRise {
              0% { opacity: 0; transform: translate3d(0, 14px, 0); }
              100% { opacity: 1; transform: translate3d(0, 0, 0); }
            }
            @keyframes vcRingSweep {
              0% { stroke-dashoffset: ${ringC.toFixed(1)}; }
              100% { stroke-dashoffset: ${ringOffset.toFixed(1)}; }
            }
            @keyframes vcBarGrow {
              0% { transform: scaleX(0); }
              100% { transform: scaleX(1); }
            }
            @media (prefers-reduced-motion: reduce) {
              .vc-anim { animation-duration: 0.01ms !important; }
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
        {/* 1. HERO FOOTPRINT & VASTU SCORE SUMMARY */}
        <View style={[styles.heroCard, Platform.OS === 'web' && { animation: 'vcRise 480ms cubic-bezier(0.22,1,0.36,1) 0ms both' }]}>
          <View style={styles.heroAccentStrip} />
          <View style={styles.heroInner}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroTextCol}>
                <View style={styles.eyebrowRow}>
                  <Ionicons name="construct-outline" size={14} color={c.accent} />
                  <Text style={styles.eyebrowText}>{t.card1Title}</Text>
                </View>
                <Text style={styles.heroTitle}>
                  {state.ownerName || 'Owner'} · {state.siteWidth}′ × {state.siteLength}′ {state.siteFacing}
                </Text>
                <Text style={styles.heroSub}>
                  {isTe
                    ? `నక్షత్రం: ${ownerStarObj ? ownerStarObj.nameTe : state.nakshatra} · ${state.roadDirection}`
                    : `Nakshatra: ${state.nakshatra} · ${state.roadDirection} · Main Door: ${state.mainDoorDirection}`}
                </Text>
              </View>

              {/* Animated SVG Vastu Harmony Ring */}
              {Platform.OS === 'web' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
                  <div style={{ position: 'relative', width: 92, height: 92 }}>
                    <svg width="92" height="92" viewBox="0 0 92 92" style={{ transform: 'rotate(-90deg)' }}>
                      <circle cx="46" cy="46" r={ringR} fill="none" stroke={c.divider} strokeWidth="7" />
                      <circle
                        className="vc-anim"
                        cx="46"
                        cy="46"
                        r={ringR}
                        fill="none"
                        stroke={scorePct >= 70 ? c.success : scorePct >= 45 ? c.warning : c.accent}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={ringC}
                        strokeDashoffset={ringOffset}
                        style={{ animation: 'vcRingSweep 900ms cubic-bezier(0.22,1,0.36,1) 180ms both' }}
                      />
                    </svg>
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <span style={{ fontSize: 18, fontWeight: 700, color: c.text, fontFamily: fontFamilies.mono, lineHeight: 1 }}>
                        {scorePct}%
                      </span>
                      <span style={{ fontSize: 8.5, fontWeight: 600, color: c.textSecondary, fontFamily: fontFamilies.mono, marginTop: 3, letterSpacing: 0.6 }}>
                        {auspiciousCount}/{totalRooms}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </View>

            {/* 4 Crisp Tabular KPI Metrics */}
            <View style={styles.kpiGrid}>
              {[
                { label: isTe ? 'వెడల్పు' : 'Width', val: `${footprint.width} ft`, icon: 'resize-outline' },
                { label: isTe ? 'పొడవు' : 'Length', val: `${footprint.length} ft`, icon: 'swap-vertical-outline' },
                { label: isTe ? 'వైశాల్యం' : 'Area', val: `${footprint.area} Sft`, icon: 'apps-outline' },
                { label: isTe ? 'అనుకూల గదులు' : 'Auspicious', val: `${auspiciousCount} / ${totalRooms}`, icon: 'checkmark-circle-outline' },
              ].map((kpi, idx) => (
                <View key={idx} style={styles.kpiTile}>
                  <View style={styles.kpiTop}>
                    <Text style={styles.kpiLabel}>{kpi.label}</Text>
                    <Ionicons name={kpi.icon} size={13} color={c.accent} />
                  </View>
                  <Text style={styles.kpiValue}>{kpi.val}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* 2. BENTO ROW: TARA BALAM & NAME VARGA */}
        <View style={styles.bentoRow}>
          {/* Card 01: Tara Balam Astrology */}
          <View style={[styles.card, styles.bentoCol, Platform.OS === 'web' && { animation: 'vcRise 500ms cubic-bezier(0.22,1,0.36,1) 80ms both' }]}>
            <View style={styles.cardHeader}>
              <View style={styles.numBadge}><Text style={styles.numBadgeText}>01</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{t.card2Title}</Text>
              </View>
              <Ionicons name="star-outline" size={16} color={c.accent} />
            </View>

            <View style={styles.kvGrid}>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>{isTe ? 'యజమాని నక్షత్రం' : 'Owner Nakshatra'}</Text>
                <Text style={styles.kvVal}>
                  {isTe ? (ownerStarObj ? ownerStarObj.nameTe : state.nakshatra) : state.nakshatra}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>{isTe ? 'లక్ష్య నక్షత్రం' : 'Reference Star'}</Text>
                <Text style={styles.kvVal}>
                  {isTe ? (targetStarObj ? targetStarObj.nameTe : 'అనూరాధ') : 'Anuradha'}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>{isTe ? 'తార సంఖ్య' : 'Tara Index'}</Text>
                <Text style={[styles.kvVal, styles.monoText]}>{taraResult.taraValue} / 9</Text>
              </View>
            </View>

            <View style={[styles.statusCallout, { backgroundColor: getStatusBg(taraResult.status), borderLeftColor: getStatusColor(taraResult.status) }]}>
              <Ionicons
                name={taraResult.status === 'success' ? 'checkmark-circle' : taraResult.status === 'warning' ? 'alert-circle' : 'close-circle'}
                size={20}
                color={getStatusColor(taraResult.status)}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.calloutTitle, { color: getStatusColor(taraResult.status) }]}>
                  {isTe ? taraResult.ratingTe : taraResult.rating}
                </Text>
                <Text style={styles.calloutDesc}>
                  {isTe ? taraResult.descTe : taraResult.desc}
                </Text>
              </View>
            </View>
          </View>

          {/* Card 02: Name Varga & Yoni */}
          <View style={[styles.card, styles.bentoCol, Platform.OS === 'web' && { animation: 'vcRise 500ms cubic-bezier(0.22,1,0.36,1) 140ms both' }]}>
            <View style={styles.cardHeader}>
              <View style={styles.numBadge}><Text style={styles.numBadgeText}>02</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{t.card3Title}</Text>
              </View>
              <Ionicons name="compass-outline" size={16} color={c.accent} />
            </View>

            <View style={styles.kvGrid}>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>{isTe ? 'యజమాని పేరు' : 'Owner Name'}</Text>
                <Text style={styles.kvVal}>{state.ownerName}</Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>{isTe ? 'అక్షర వర్గం' : 'Alphabet Varga'}</Text>
                <Text style={styles.kvVal}>{isTe ? padamResult.vargaTe : padamResult.vargaEn}</Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>{isTe ? 'యోని పదం' : 'Yoni Padam'}</Text>
                <Text style={[styles.kvVal, { color: isDark ? c.accent : c.primary }]}>
                  {isTe ? padamResult.padamTe : padamResult.padamEn}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>{isTe ? 'యోని సంఖ్య' : 'Yoni Number'}</Text>
                <Text style={[styles.kvVal, styles.monoText]}>{padamResult.yoni} / 8</Text>
              </View>
            </View>

            <View style={[styles.statusCallout, { backgroundColor: isDark ? 'rgba(235, 220, 195,0.12)' : c.primaryLight, borderLeftColor: c.accent }]}>
              <Ionicons name="text-outline" size={18} color={c.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.calloutTitle, { color: isDark ? c.accent : c.primary }]}>
                  {isTe ? 'వర్గ అక్షరాలు' : 'Matched Letters'}
                </Text>
                <Text style={styles.calloutDesc}>{padamResult.letters}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* 3. SETBACK SPACES STATUS */}
        <View style={[styles.card, Platform.OS === 'web' && { animation: 'vcRise 500ms cubic-bezier(0.22,1,0.36,1) 200ms both' }]}>
          <View style={styles.cardHeader}>
            <View style={styles.numBadge}><Text style={styles.numBadgeText}>03</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{t.card4Title}</Text>
            </View>
            <Ionicons name="scan-outline" size={16} color={c.accent} />
          </View>

          <View style={styles.setbackGrid}>
            {[
              { label: isTe ? 'తూర్పు కాలిబాట' : 'East Open Space', dir: 'E', val: parseFloat(state.eastOpen) || 0, ideal: (parseFloat(state.eastOpen) || 0) > (parseFloat(state.westOpen) || 0) },
              { label: isTe ? 'పడమర కాలిబాట' : 'West Open Space', dir: 'W', val: parseFloat(state.westOpen) || 0, ideal: (parseFloat(state.westOpen) || 0) >= 1 },
              { label: isTe ? 'ఉత్తరం కాలిబాట' : 'North Open Space', dir: 'N', val: parseFloat(state.northOpen) || 0, ideal: (parseFloat(state.northOpen) || 0) > (parseFloat(state.southOpen) || 0) },
              { label: isTe ? 'దక్షిణం కాలిబాట' : 'South Open Space', dir: 'S', val: parseFloat(state.southOpen) || 0, ideal: (parseFloat(state.southOpen) || 0) >= 1 },
            ].map((bar, idx) => {
              const pct = Math.min(100, (bar.val / maxSetback) * 100);
              const color = bar.val < 1 ? c.danger : bar.ideal ? c.success : c.warning;
              return (
                <View key={idx} style={styles.setbackTile}>
                  <View style={styles.setbackLabelRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.dirChip, bar.dir === 'N' && { color: '#C24130' }]}>{bar.dir}</Text>
                      <Text style={styles.barLabel}>{bar.label}</Text>
                    </View>
                    <Text style={styles.barVal}>{bar.val} ft</Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${pct}%`, backgroundColor: color },
                        Platform.OS === 'web' && { transformOrigin: 'left center', animation: 'vcBarGrow 650ms cubic-bezier(0.22,1,0.36,1) 260ms both' },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          <View style={[styles.statusCallout, { backgroundColor: getStatusBg(spacesResult.status), borderLeftColor: getStatusColor(spacesResult.status), marginTop: 14 }]}>
            <Ionicons
              name={spacesResult.status === 'success' ? 'checkmark-circle' : spacesResult.status === 'warning' ? 'warning' : 'alert-circle'}
              size={20}
              color={getStatusColor(spacesResult.status)}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.calloutTitle, { color: getStatusColor(spacesResult.status) }]}>
                {isTe ? 'నిష్పత్తి తుల్యత' : 'Proportional Setbacks'}
              </Text>
              {setbackNotes.length === 0 ? (
                <Text style={styles.calloutDesc}>
                  {isTe
                    ? 'అన్ని వైపులా వాస్తు నియమాలకు అనుగుణంగా సరైన ఖాళీ స్థలాలు ఉన్నాయి.'
                    : 'All directional setbacks follow ideal Vastu proportions.'}
                </Text>
              ) : (
                setbackNotes.map((msg, i) => (
                  <Text key={i} style={styles.calloutDesc}>• {isTe ? msg.te : msg.en}</Text>
                ))
              )}
            </View>
          </View>
        </View>

        {/* 4. ROOM VASTU ANALYSIS SCHEDULE */}
        <View style={[styles.card, Platform.OS === 'web' && { animation: 'vcRise 500ms cubic-bezier(0.22,1,0.36,1) 260ms both' }]}>
          <View style={styles.cardHeader}>
            <View style={styles.numBadge}><Text style={styles.numBadgeText}>04</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{t.card5Title}</Text>
            </View>
            <Text style={styles.countPill}>{auspiciousCount}/{totalRooms}</Text>
          </View>

          <View style={styles.roomsGrid}>
            {roomResults.map(({ room, res: roomRes }) => {
              const stColor = getStatusColor(roomRes.status);
              const totalRatio = Math.max(1, roomRes.aya + roomRes.vyaya);
              const ayaPct = Math.round((roomRes.aya / totalRatio) * 100);
              return (
                <View
                  key={room.id}
                  style={[
                    styles.roomCard,
                    {
                      borderTopColor: stColor,
                      width: isWide ? '31.8%' : isTablet ? '48.2%' : '100%',
                    },
                  ]}
                >
                  <View style={styles.roomHeader}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.roomName} numberOfLines={1}>{room.name}</Text>
                      <Text style={styles.roomSize}>{room.width}′ × {room.length}′ · {roomRes.area} Sft</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusBg(roomRes.status) }]}>
                      <Text style={[styles.statusBadgeText, { color: stColor }]}>
                        {roomRes.status === 'success' ? (isTe ? 'అనుకూలం' : 'Auspicious') : (isTe ? 'సరిదిద్దాలి' : 'Review')}
                      </Text>
                    </View>
                  </View>

                  {/* Metrics Row */}
                  <View style={styles.specsRow}>
                    <View style={styles.specBox}>
                      <Text style={styles.specLabel}>{isTe ? 'ఆదాయం' : 'AYA'}</Text>
                      <Text style={[styles.specVal, { color: c.success }]}>{roomRes.aya}</Text>
                    </View>
                    <View style={styles.specDivider} />
                    <View style={styles.specBox}>
                      <Text style={styles.specLabel}>{isTe ? 'వ్యయం' : 'VYAYA'}</Text>
                      <Text style={[styles.specVal, { color: c.danger }]}>{roomRes.vyaya}</Text>
                    </View>
                    <View style={styles.specDivider} />
                    <View style={styles.specBox}>
                      <Text style={styles.specLabel}>{isTe ? 'యోని' : 'YONI'}</Text>
                      <Text style={styles.specVal} numberOfLines={1}>
                        {isTe
                          ? (roomRes.yoniNameTe || '').split(' - ')[0]
                          : (roomRes.yoniName || '').split(' ')[0]}
                      </Text>
                    </View>
                  </View>

                  {/* Visual Aya vs Vyaya Balance Bar */}
                  <View style={styles.ratioTrack}>
                    <View style={[styles.ratioAya, { width: `${ayaPct}%`, backgroundColor: c.success }]} />
                    <View style={[styles.ratioVyaya, { width: `${100 - ayaPct}%`, backgroundColor: c.danger }]} />
                  </View>

                  {roomRes.status !== 'success' && roomRes.alternatives.length > 0 && (
                    <View style={styles.altBox}>
                      <Text style={styles.altTitle}>{t.alternativesLabel}</Text>
                      <View style={styles.altChipsWrap}>
                        {roomRes.alternatives.slice(0, 3).map((alt, altIdx) => (
                          <View key={altIdx} style={styles.altChip}>
                            <Ionicons name="checkmark-circle" size={11} color={c.success} />
                            <Text style={styles.altChipText}>
                              {alt.width}′ × {alt.length}′ ({alt.aya}/{alt.vyaya})
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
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

const getStyles = (theme, isDark, isWide) => {
  const c = theme.colors;
  return StyleSheet.create({
    pageRoot: {
      flex: 1,
      backgroundColor: c.background,
      position: 'relative',
      overflow: 'hidden',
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
      paddingHorizontal: Platform.OS === 'web' ? 24 : 16,
      paddingTop: Platform.OS === 'web' ? 88 : 16,
      paddingBottom: 0,
      width: '100%',
      maxWidth: Platform.OS === 'web' ? 1240 : undefined,
      alignSelf: 'center',
    },
    heroCard: {
      flexDirection: 'row',
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 20,
      overflow: 'hidden',
      boxShadow: isDark ? '0 14px 36px rgba(0,0,0,0.36)' : '0 8px 26px rgba(62, 15, 26,0.06)',
    },
    heroAccentStrip: {
      width: 4,
      backgroundColor: c.accent,
    },
    heroInner: {
      flex: 1,
      padding: Platform.OS === 'web' ? 24 : 18,
      gap: 20,
    },
    heroTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
      flexWrap: 'wrap',
    },
    heroTextCol: {
      flex: 1,
      minWidth: 220,
      gap: 4,
    },
    eyebrowRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    eyebrowText: {
      fontSize: 10.5,
      fontWeight: '700',
      color: c.accent,
      fontFamily: fontFamilies.mono,
      textTransform: 'uppercase',
      letterSpacing: 1.1,
    },
    heroTitle: {
      fontSize: Platform.OS === 'web' ? 26 : 20,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.heading,
      letterSpacing: -0.3,
    },
    heroSub: {
      fontSize: 13,
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
    },
    kpiGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    kpiTile: {
      flex: 1,
      minWidth: 120,
      backgroundColor: isDark ? c.background : '#FAF8F4',
      borderWidth: 1,
      borderColor: c.divider,
      borderRadius: 10,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    kpiTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4,
    },
    kpiLabel: {
      fontSize: 10,
      fontWeight: '600',
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    kpiValue: {
      fontSize: 18,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.mono,
    },
    bentoRow: {
      flexDirection: isWide ? 'row' : 'column',
      gap: isWide ? 20 : 0,
      alignItems: 'stretch',
    },
    bentoCol: {
      flex: 1,
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: 14,
      padding: Platform.OS === 'web' ? 22 : 16,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: c.border,
      boxShadow: isDark ? '0 10px 26px rgba(0,0,0,0.3)' : '0 4px 18px rgba(62, 15, 26,0.045)',
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
      paddingBottom: 12,
      marginBottom: 16,
    },
    numBadge: {
      width: 28,
      height: 28,
      borderRadius: 7,
      backgroundColor: isDark ? 'rgba(235, 220, 195,0.14)' : c.primaryLight,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(235, 220, 195,0.3)' : c.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    numBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: isDark ? c.accent : c.primary,
      fontFamily: fontFamilies.mono,
    },
    cardTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.heading,
      letterSpacing: -0.2,
    },
    countPill: {
      fontSize: 11,
      fontWeight: '700',
      color: isDark ? c.accent : c.primary,
      fontFamily: fontFamilies.mono,
      backgroundColor: isDark ? 'rgba(235, 220, 195,0.14)' : c.primaryLight,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      overflow: 'hidden',
    },
    kvGrid: {
      gap: 10,
      marginBottom: 16,
    },
    kvRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    kvLabel: {
      fontSize: 12.5,
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
    },
    kvVal: {
      fontSize: 13,
      fontWeight: '600',
      color: c.text,
      fontFamily: fontFamilies.body,
      textAlign: 'right',
      flexShrink: 1,
      paddingLeft: 12,
    },
    monoText: {
      fontFamily: fontFamilies.mono,
      fontWeight: '700',
    },
    statusCallout: {
      borderLeftWidth: 3.5,
      borderRadius: 9,
      padding: 13,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    calloutTitle: {
      fontSize: 13,
      fontWeight: '700',
      fontFamily: fontFamilies.body,
      marginBottom: 2,
    },
    calloutDesc: {
      fontSize: 12.5,
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
      lineHeight: 18,
    },
    setbackGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
    },
    setbackTile: {
      flex: 1,
      minWidth: 210,
      backgroundColor: isDark ? c.background : '#FAF8F4',
      borderWidth: 1,
      borderColor: c.divider,
      borderRadius: 10,
      padding: 13,
    },
    setbackLabelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    dirChip: {
      fontSize: 10,
      fontWeight: '700',
      fontFamily: fontFamilies.mono,
      color: isDark ? c.accent : c.primary,
      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : c.primaryLight,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    barLabel: {
      fontSize: 12,
      color: c.textSecondary,
      fontWeight: '500',
      fontFamily: fontFamilies.body,
    },
    barVal: {
      fontSize: 12.5,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.mono,
    },
    barTrack: {
      height: 7,
      backgroundColor: c.divider,
      borderRadius: 4,
      overflow: 'hidden',
    },
    barFill: {
      height: '100%',
      borderRadius: 4,
    },
    roomsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
      justifyContent: 'flex-start',
    },
    roomCard: {
      backgroundColor: isDark ? c.background : '#FCFAF6',
      borderWidth: 1,
      borderColor: c.border,
      borderTopWidth: 3,
      borderRadius: 11,
      padding: 14,
      gap: 10,
    },
    roomHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    roomName: {
      fontSize: 14,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.heading,
    },
    roomSize: {
      fontSize: 11,
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
      marginTop: 2,
    },
    statusBadge: {
      paddingVertical: 3,
      paddingHorizontal: 8,
      borderRadius: 999,
    },
    statusBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      fontFamily: fontFamilies.mono,
    },
    specsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.divider,
      borderRadius: 7,
      paddingVertical: 8,
    },
    specBox: {
      flex: 1,
      alignItems: 'center',
      paddingHorizontal: 4,
    },
    specDivider: {
      width: 1,
      height: 22,
      backgroundColor: c.divider,
    },
    specLabel: {
      fontSize: 8.5,
      fontWeight: '600',
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
      letterSpacing: 0.6,
      marginBottom: 2,
    },
    specVal: {
      fontSize: 12.5,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.mono,
    },
    ratioTrack: {
      flexDirection: 'row',
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      backgroundColor: c.divider,
    },
    ratioAya: {
      height: '100%',
      opacity: 0.85,
    },
    ratioVyaya: {
      height: '100%',
      opacity: 0.65,
    },
    altBox: {
      borderTopWidth: 1,
      borderTopColor: c.divider,
      paddingTop: 8,
      gap: 6,
    },
    altTitle: {
      fontSize: 10,
      fontWeight: '600',
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
    },
    altChipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    altChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 7,
      paddingVertical: 3.5,
      borderRadius: 6,
    },
    altChipText: {
      fontSize: 10,
      fontWeight: '600',
      color: c.text,
      fontFamily: fontFamilies.mono,
    },
  });
};
