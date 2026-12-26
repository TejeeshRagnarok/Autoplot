import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { lightTheme as staticTheme, fontFamilies } from '../constants/theme';
import { NAKSHATRAS, calculateTaraBalam, getPadamFromVarga, checkAyaVyayaYoni, generateBuildingSize, validateOpenSpace } from '../constants/vastuData';
import { Ionicons } from '@expo/vector-icons';
import VastuFooter from './VastuFooter';
import { getPlotWallBorderStyle, getPlotWallThicknesses } from './editor/siteGeometry';
import { exportProjectPDF, PLAN_VIEW, printProjectPlan } from './editor/exportUtils';
import { generateStructuredLayoutFromState } from './editor/layoutBridge';

export default function ReportsPDF({ language, state, theme: propTheme, onOpenEditor, layoutData }) {
  const { width: winWidth } = useWindowDimensions();
  const isCompact = winWidth < 700;
  const isTe = language === 'te';
  const theme = propTheme || staticTheme;
  const c = theme.colors;
  const isDark = theme.name === 'dark' || theme.name === 'crimson' || c.background === '#3E0F1A' || c.background === '#3E0F1A' || c.background === '#000000';
  const styles = getStyles(theme, isDark, isCompact);
  const [selectedPage, setSelectedPage] = useState(1);
  const [viewAll, setViewAll] = useState(false);

  const officeAddress = isTe
    ? "శ్రీ విశ్వకర్మ వాస్తు పీఠం, ప్లాట్ నం. 402, శ్రీ సాయి నగర్, హైదరాబాద్."
    : "Sri Vishwakarma Vastu Peetham, Plot No. 402, Sri Sai Nagar, Hyderabad.";
  const contactCell = "Cell: +91 98480 22338, +91 90100 10808";

  const ownerStarObj = NAKSHATRAS.find(n => n.nameEn === state.nakshatra || n.nameTe === state.nakshatra);
  const taraResult = calculateTaraBalam(ownerStarObj ? ownerStarObj.id : 1, 17);
  const padamResult = getPadamFromVarga(state.ownerName);
  const spacesResult = validateOpenSpace(state.eastOpen, state.westOpen, state.northOpen, state.southOpen);
  const footprint = generateBuildingSize(state.siteLength, state.siteWidth, state.eastOpen, state.westOpen, state.northOpen, state.southOpen);
  const plotWalls = getPlotWallThicknesses(layoutData);

  const plotArea = Math.round((parseFloat(state.siteWidth) || 0) * (parseFloat(state.siteLength) || 0));
  const coveragePct = plotArea > 0 ? Math.min(100, Math.round((footprint.area / plotArea) * 100)) : 0;

  const roomAnalyses = state.customRooms.map((room) => ({
    room,
    res: checkAyaVyayaYoni(room.width, room.length),
  }));
  const compliantRooms = roomAnalyses.filter((x) => x.res.status === 'success').length;
  const totalRoomArea = roomAnalyses.reduce((sum, x) => sum + (x.res.area || 0), 0);
  const roomsNeedingReview = roomAnalyses.filter((x) => x.res.status !== 'success');
  const scorePct = roomAnalyses.length > 0 ? Math.round((compliantRooms / roomAnalyses.length) * 100) : 0;

  const exportLayout = layoutData || generateStructuredLayoutFromState(state);

  // Every floor of the building, one page each (exportUtils untouched).
  const triggerPrint = () => printProjectPlan(exportLayout, 'ft-in', PLAN_VIEW);

  const triggerDownload = async () => {
    const ok = await exportProjectPDF(exportLayout, 'ft-in', PLAN_VIEW);
    if (!ok) alert(isTe ? "PDF సృష్టించడం సాధ్యం కాలేదు." : "The PDF could not be created. Please try again.");
  };

  const getVastuTips = () => {
    const facing = state.siteFacing;
    if (facing === "East") {
      return [
        isTe ? "తూర్పు ముఖద్వారం గల స్థలాల్లో ఈశాన్య మూలలో ప్రధాన ద్వారం నిర్మించాలి." : "For East-facing plots, place the main entrance in the Northeast quadrant.",
        isTe ? "ఆగ్నేయ దిశలో వంటగది (Kitchen) ఉండడం అత్యంత శుభకరం." : "Place the kitchen in the Southeast (Agni zone) for prosperity.",
        isTe ? "నైరుతి దిశలో యజమాని బెడ్ రూమ్ (Master Bedroom) ఎత్తుగా ఉండాలి." : "The Master Bedroom should be built in the Southwest (Nairutya) corner."
      ];
    } else if (facing === "West") {
      return [
        isTe ? "పడమర ముఖద్వారానికి వాయువ్యంలో కాకుండా పశ్చిమ భాగంలో ద్వారం పెట్టాలి." : "Main entrance should be in the West zone, avoiding extreme Northwest.",
        isTe ? "ఆగ్నేయంలో వంటగది మరియు నైరుతిలో యజమాని గది నిర్మించాలి." : "Maintain kitchen in Southeast and master bedroom in Southwest.",
        isTe ? "పడమర వైపు స్థలం తూర్పు కంటే ఎత్తుగా ఉండేలా చూసుకోవాలి." : "Ensure the West side of the plot is higher than the East side."
      ];
    } else if (facing === "South") {
      return [
        isTe ? "దక్షిణ ముఖద్వారానికి దక్షిణం మధ్య భాగంలో లేదా ఉచ్ఛ స్థానంలో ద్వారం ఉంచాలి." : "For South-facing plots, place the door in the center-south auspicious grid.",
        isTe ? "ఆగ్నేయంలో వంటగది తప్పనిసరిగా ఉండాలి." : "Kitchen in the Southeast (Fire element) is highly mandatory here.",
        isTe ? "ఈశాన్యంలో ఖాళీ స్థలం మరియు తూర్పున ఎక్కువ ద్వారాలు మంచిది." : "Leave more open space in the Northeast and North corridors."
      ];
    } else {
      return [
        isTe ? "ఉత్తర ముఖద్వారానికి ఉత్తరం లేదా ఈశాన్యం లో ప్రధాన ద్వారం అత్యుత్తమం." : "For North-facing plots, Northeast or center North main entrance is best.",
        isTe ? "వాయువ్యంలో అతిథి గది లేదా టాయిలెట్ నిర్మించవచ్చు." : "Northwest (Vayu zone) is ideal for Guest Bedroom, dining or washroom.",
        isTe ? "ఉత్తర భాగంలో ఎక్కువ ఓపెన్ సెట్-బ్యాక్ వదలడం శుభకరం." : "Ensure generous open spaces are left on the North side of the structure."
      ];
    }
  };

  // True A4 sheet frame with strict non-overflowing borders
  const SheetShell = ({ pageNum, children }) => (
    <View style={[styles.pdfSheet, Platform.OS === 'web' && { animation: 'pdfRise 340ms cubic-bezier(0.22,1,0.36,1) both' }]}>
      <View style={styles.sheetTopBar} />
      <View style={styles.sheetInnerFrame}>
        {/* Title Block Header */}
        <View style={styles.sheetHeader}>
          <View style={styles.sheetMetaRow}>
            <Text style={styles.sheetMetaText}>DOC · VS-{state.siteWidth}X{state.siteLength}</Text>
            <Text style={styles.devotionalText}>జై గురుదేవ 🙏 జై శ్రీ విశ్వకర్మ 🙏</Text>
            <Text style={styles.sheetMetaText}>SHEET 0{pageNum} / 04</Text>
          </View>
          <View style={styles.sheetTitleBlock}>
            <Text style={styles.sheetTitle}>వాస్తు శాస్త్ర విశ్లేషణ పత్రం</Text>
            <Text style={styles.sheetSubtitle}>VASTU SHASTRA ANALYSIS REPORT</Text>
          </View>
          <View style={styles.sheetClientStrip}>
            <Text style={styles.stripItem}>
              <Text style={styles.stripKey}>CLIENT: </Text>{state.ownerName}
            </Text>
            <Text style={styles.stripDot}>•</Text>
            <Text style={styles.stripItem}>
              <Text style={styles.stripKey}>PLOT: </Text>{state.siteWidth}′ × {state.siteLength}′
            </Text>
            <Text style={styles.stripDot}>•</Text>
            <Text style={styles.stripItem}>
              <Text style={styles.stripKey}>FACING: </Text>{state.siteFacing}
            </Text>
            <Text style={styles.stripDot}>•</Text>
            <Text style={styles.stripItem}>
              <Text style={styles.stripKey}>DATE: </Text>{state.eventDate}
            </Text>
          </View>
        </View>

        {/* Body (fills A4 height cleanly) */}
        <View style={styles.sheetBody}>{children}</View>

        {/* Footer Title Block */}
        <View style={styles.sheetFooter}>
          <View style={styles.sheetFooterLine} />
          <View style={styles.sheetFooterRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.footerAddressText}>{officeAddress}</Text>
              <Text style={styles.footerCellText}>{contactCell}</Text>
            </View>
            <View style={styles.pageStamp}>
              <Text style={styles.pageNumberText}>Page {pageNum} of 4</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  // Page 1 — Client Profile, Site Specs, Astrological Calculations & Executive Summary
  const renderPage1 = () => (
    <SheetShell pageNum={1}>
      <Text style={styles.sheetSectionTitle}>{isTe ? "1. యజమాని మరియు స్థల వివరాలు" : "1. Owner & Site Coordinates"}</Text>

      <View style={styles.sheetGridCards}>
        {[
          [isTe ? "యజమాని పేరు" : "Client Name", state.ownerName],
          [isTe ? "పుట్టిన తేదీ" : "Date of Birth", state.dob],
          [isTe ? "జన్మ నక్షత్రం (రాశి)" : "Birth Star & Rashi", `${state.nakshatra} (${state.rashi})`],
          [isTe ? "స్థలం వైశాల్యం" : "Site Dimensions", `${state.siteWidth} × ${state.siteLength} ft`],
          [isTe ? "ఫేసింగ్ (రోడ్డు)" : "Facing & Road", `${state.siteFacing} (${state.roadDirection})`],
          [isTe ? "సింహద్వారం" : "Main Entrance", state.mainDoorDirection],
        ].map(([label, val], i) => (
          <View key={i} style={styles.sheetKpiCard}>
            <Text style={styles.sheetKpiLabel}>{label}</Text>
            <Text style={styles.sheetKpiVal}>{val}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.sheetSectionTitle, { marginTop: 28 }]}>{isTe ? "2. జ్యోతిష వాస్తు గణితం" : "2. Astrological Calculations"}</Text>

      <View style={styles.sheetTable}>
        <View style={styles.tableHeadRow}>
          <Text style={[styles.tableHeadCell, { flex: 1 }]}>{isTe ? "వివరం" : "Parameter"}</Text>
          <Text style={[styles.tableHeadCell, { flex: 1.4 }]}>{isTe ? "ఫలితం / విలువ" : "Calculated Result"}</Text>
        </View>
        {[
          [isTe ? "తారాబల ఫలితం" : "Tara Balam Status", isTe ? taraResult.ratingTe : taraResult.rating, taraResult.status],
          [isTe ? "తారా సంఖ్య" : "Tara Index", `${taraResult.taraValue} / 9`, null],
          [isTe ? "తారాబల వివరణ" : "Tara Interpretation", isTe ? taraResult.descTe : taraResult.desc, null],
          [isTe ? "నామ వర్గం (యోని)" : "Varga Padam (Yoni)", isTe ? padamResult.vargaTe : padamResult.vargaEn, null],
          [isTe ? "దిశ (పదం)" : "Assigned Padam", isTe ? padamResult.padamTe : padamResult.padamEn, null],
          [isTe ? "వర్గ అక్షరాలు" : "Matched Letters", padamResult.letters, null],
          [isTe ? "గృహారంభ తేదీ" : "Groundbreaking Date", state.eventDate, null],
        ].map(([label, val, status], i, arr) => (
          <View
            key={i}
            style={[
              styles.sheetTableRow,
              { backgroundColor: i % 2 === 0 ? '#FFFFFF' : '#FAF8F4' },
              i === arr.length - 1 && { borderBottomWidth: 0 },
            ]}
          >
            <Text style={styles.sheetTableCellLabel}>{label}</Text>
            <View style={{ flex: 1.4, alignItems: 'center', justifyContent: 'center' }}>
              {status ? (
                <View style={[styles.inlineBadge, { backgroundColor: status === 'success' ? '#ECFDF3' : '#FEF2F2' }]}>
                  <Text style={[styles.inlineBadgeText, { color: status === 'success' ? '#15803D' : '#B91C1C' }]}>{val}</Text>
                </View>
              ) : (
                <Text style={styles.sheetTableCellValue}>{val}</Text>
              )}
            </View>
          </View>
        ))}
      </View>

      <Text style={[styles.sheetSectionTitle, { marginTop: 28 }]}>{isTe ? "3. నిర్మాణ సారాంశం" : "3. Executive Footprint Summary"}</Text>

      <View style={styles.summaryBarRow}>
        {[
          [isTe ? "మొత్తం ప్లాట్" : "Plot Area", `${plotArea} Sft`],
          [isTe ? "నిర్మాణ విస్తీర్ణం" : "Footprint", `${footprint.area} Sft`],
          [isTe ? "కవరేజ్" : "Coverage", `${coveragePct}%`],
          [isTe ? "వాస్తు స్కోరు" : "Compliance", `${scorePct}%`],
        ].map(([lbl, val], i) => (
          <View key={i} style={styles.summaryBox}>
            <Text style={styles.summaryBoxLabel}>{lbl}</Text>
            <Text style={styles.summaryBoxVal}>{val}</Text>
          </View>
        ))}
      </View>
    </SheetShell>
  );

  // Page 2 — Architectural Layout Schematic, Setbacks Table & Utility Placements
  const renderPage2 = () => (
    <SheetShell pageNum={2}>
      <Text style={styles.sheetSectionTitle}>{isTe ? "2. నిర్దేశిత లేఅవుట్ ప్లాన్" : "2. Architectural Layout Plan"}</Text>

      <View style={styles.blueprintSheetCard}>
        <View style={styles.blueprintMockFrame}>
          <View testID="plot-walls-report" pointerEvents="none" style={[StyleSheet.absoluteFill, getPlotWallBorderStyle(layoutData, 12)]} />
          <View style={styles.northIndicatorBadge}>
            <Text style={styles.northText}>N ↑</Text>
          </View>
          <Text style={styles.blueprintTitleLabel}>
            {isTe ? "స్థలం సరిహద్దు" : "Plot boundary"}: {state.siteWidth}′ × {state.siteLength}′
          </Text>

          <View style={styles.blueprintMainBuilding}>
            <Text style={styles.blueprintMainLabel}>
              {isTe ? "నిర్మాణ విస్తీర్ణం" : "Footprint Area"}{'\n'}{footprint.width}′ × {footprint.length}′{'\n'}{footprint.area} Sq.Ft
            </Text>
          </View>

          <Text style={styles.cardinalS}>S</Text>
          <Text style={styles.cardinalE}>E</Text>
          <Text style={styles.cardinalW}>W</Text>
        </View>

        <Text style={styles.blueprintDetailsLine}>
          {isTe ? "సింహద్వారం: " : "Entrance: "}{state.mainDoorDirection}  ·  {isTe ? "రోడ్డు: " : "Road: "}{state.roadDirection}  ·  {isTe ? "దిశ: " : "Facing: "}{state.siteFacing}
        </Text>

        {onOpenEditor && (
          <TouchableOpacity style={styles.pdfEditBtn} onPress={onOpenEditor} activeOpacity={0.85}>
            <Ionicons name="create-outline" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.pdfEditBtnText}>
              {isTe ? "లేఅవుట్ ఎడిట్ చేయండి" : "Edit Layout in CAD Studio"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={[styles.sheetSectionTitle, { marginTop: 26 }]}>{isTe ? "ఖాళీ స్థలాల కొలతలు (Setbacks)" : "Setbacks & Boundary Specifications"}</Text>

      <View style={styles.sheetTable}>
        <View style={styles.tableHeadRow}>
          <Text style={[styles.tableHeadCell, { flex: 1 }]}>{isTe ? "దిశ / అంశం" : "Side / Element"}</Text>
          <Text style={[styles.tableHeadCell, { flex: 1 }]}>{isTe ? "కొలత" : "Dimension"}</Text>
        </View>
        {[
          [isTe ? "తూర్పు సెట్-బ్యాక్" : "East Setback", `${state.eastOpen} ft`],
          [isTe ? "పడమర సెట్-బ్యాక్" : "West Setback", `${state.westOpen} ft`],
          [isTe ? "ఉత్తర సెట్-బ్యాక్" : "North Setback", `${state.northOpen} ft`],
          [isTe ? "దక్షిణ సెట్-బ్యాక్" : "South Setback", `${state.southOpen} ft`],
          [
            isTe ? "స్థలం సరిహద్దు గోడలు" : "Plot Boundary Walls",
            isTe
              ? `ఉ ${plotWalls.north}" · ద ${plotWalls.south}" · తూ ${plotWalls.east}" · ప ${plotWalls.west}"`
              : `N ${plotWalls.north}" · S ${plotWalls.south}" · E ${plotWalls.east}" · W ${plotWalls.west}"`,
          ],
        ].map(([label, val], idx, arr) => (
          <View
            key={idx}
            style={[
              styles.sheetTableRow,
              { backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAF8F4' },
              idx === arr.length - 1 && { borderBottomWidth: 0 },
            ]}
          >
            <Text style={styles.sheetTableCellLabel}>{label}</Text>
            <Text style={[styles.sheetTableCellValue, styles.monoVal]}>{val}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.sheetSectionTitle, { marginTop: 26 }]}>{isTe ? "ఇతర నిర్మాణ స్థానాలు (Utilities)" : "Utility Placements"}</Text>

      <View style={styles.sheetTable}>
        <View style={styles.tableHeadRow}>
          <Text style={[styles.tableHeadCell, { flex: 1 }]}>{isTe ? "నిర్మాణం" : "Utility"}</Text>
          <Text style={[styles.tableHeadCell, { flex: 1 }]}>{isTe ? "దిశ" : "Direction"}</Text>
        </View>
        {[
          [isTe ? "మెట్లు" : "Stairs", state.stairsLocation],
          [isTe ? "నీటి సంప్" : "Underground Sump", state.sumpLocation],
          [isTe ? "బోర్-వెల్" : "Borewell", state.boreLocation],
          [isTe ? "సెప్టిక్ ట్యాంక్" : "Septic Tank", state.septicLocation],
          [isTe ? "బయటి టాయిలెట్" : "Outside Toilet", state.outsideBtLocation],
        ].map(([lbl, val], i, arr) => (
          <View
            key={i}
            style={[
              styles.sheetTableRow,
              { backgroundColor: i % 2 === 0 ? '#FFFFFF' : '#FAF8F4' },
              i === arr.length - 1 && { borderBottomWidth: 0 },
            ]}
          >
            <Text style={styles.sheetTableCellLabel}>{lbl}</Text>
            <Text style={styles.sheetTableCellValue}>{val}</Text>
          </View>
        ))}
      </View>
    </SheetShell>
  );

  // Page 3 — Centered Full-Width Aya & Vyaya Matrix (zero overflow borders!)
  const renderPage3 = () => (
    <SheetShell pageNum={3}>
      <Text style={styles.sheetSectionTitle}>{isTe ? "3. గదుల వైశాల్య ఆయ వ్యయ పట్టిక" : "3. Room Vastu Aya & Vyaya Matrix"}</Text>

      <View style={styles.summaryBarRow}>
        {[
          [isTe ? "మొత్తం గదులు" : "Total Rooms", `${roomAnalyses.length}`],
          [isTe ? "గదుల వైశాల్యం" : "Room Area", `${totalRoomArea} Sft`],
          [isTe ? "అనుకూల గదులు" : "Compliant", `${compliantRooms}`],
          [isTe ? "సరిదిద్దాలి" : "Review", `${roomsNeedingReview.length}`],
        ].map(([lbl, val], i) => (
          <View key={i} style={styles.summaryBox}>
            <Text style={styles.summaryBoxLabel}>{lbl}</Text>
            <Text style={styles.summaryBoxVal}>{val}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.reportMatrixTable, { marginTop: 22 }]}>
        <View style={styles.matrixHeaderRow}>
          <Text style={[styles.matrixHeaderCell, { flex: 1.9 }]}>{isTe ? "గది పేరు" : "Room"}</Text>
          <Text style={[styles.matrixHeaderCell, { flex: 1.15 }]}>{isTe ? "సైజు" : "Size"}</Text>
          <Text style={[styles.matrixHeaderCell, { flex: 0.75 }]}>{isTe ? "ఆదాయం" : "Aya"}</Text>
          <Text style={[styles.matrixHeaderCell, { flex: 0.75 }]}>{isTe ? "వ్యయం" : "Vyaya"}</Text>
          <Text style={[styles.matrixHeaderCell, { flex: 0.75 }]}>{isTe ? "యోని" : "Yoni"}</Text>
          <Text style={[styles.matrixHeaderCell, { flex: 1.25 }]}>{isTe ? "ఫలితం" : "Status"}</Text>
        </View>

        {roomAnalyses.map(({ room, res: roomRes }, idx) => {
          const ok = roomRes.status === 'success';
          return (
            <View
              key={room.id}
              style={[
                styles.matrixDataRow,
                { backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAF8F4' },
                idx === roomAnalyses.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <Text style={[styles.matrixDataCell, { flex: 1.9, fontWeight: '600', color: '#141D26' }]} numberOfLines={2}>
                {room.name}
              </Text>
              <Text style={[styles.matrixDataCell, styles.monoVal, { flex: 1.15 }]}>
                {room.width}×{room.length} ft
              </Text>
              <Text style={[styles.matrixDataCell, styles.monoVal, { flex: 0.75, color: '#15803D', fontWeight: '700' }]}>
                {roomRes.aya}
              </Text>
              <Text style={[styles.matrixDataCell, styles.monoVal, { flex: 0.75, color: '#B91C1C', fontWeight: '700' }]}>
                {roomRes.vyaya}
              </Text>
              <Text style={[styles.matrixDataCell, styles.monoVal, { flex: 0.75 }]}>
                {roomRes.yoni}
              </Text>
              <View style={{ flex: 1.25, alignItems: 'center', justifyContent: 'center' }}>
                <View style={[styles.matrixStatusPill, { backgroundColor: ok ? '#ECFDF3' : '#FEF2F2' }]}>
                  <Text style={[styles.matrixStatusText, { color: ok ? '#15803D' : '#B91C1C' }]}>
                    {ok ? (isTe ? "ఉత్తమం" : "Compliant") : (isTe ? "మధ్యమం" : "Correction")}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      <View style={[styles.noteStrip, { marginTop: 22 }]}>
        <Ionicons name="compass-outline" size={16} color="#8B1E32" />
        <Text style={styles.noteStripText}>
          {isTe
            ? "సూత్రం: శుభ గృహానికి ఆదాయం (Aya) వ్యయం (Vyaya) కంటే ఎక్కువగా ఉండాలి మరియు బేసి యోని సంఖ్యలు (1, 3, 5, 7) శుభప్రదం."
            : "Principle: For auspicious balance, Aya (Income) should exceed Vyaya (Expense) and odd Yoni values (1, 3, 5, 7) are preferred."}
        </Text>
      </View>
    </SheetShell>
  );

  // Page 4 — Auspicious Rules, Corrections (if any), Setback Check, Disclaimer & Signature Block
  const renderPage4 = () => (
    <SheetShell pageNum={4}>
      <Text style={styles.sheetSectionTitle}>{isTe ? "4. ముఖ్యమైన సూచనలు" : "4. Auspicious Vastu Rules"}</Text>

      <View style={styles.tipsList}>
        {getVastuTips().map((tip, idx) => (
          <View key={idx} style={styles.tipCard}>
            <View style={styles.tipNumber}>
              <Text style={styles.tipNumberText}>0{idx + 1}</Text>
            </View>
            <Text style={styles.tipListText}>{tip}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.sheetSectionTitle, { marginTop: 26 }]}>{isTe ? "సెట్-బ్యాక్ పరిశీలన" : "Setback Compliance Notes"}</Text>
      <View style={styles.sheetTable}>
        <View style={styles.sheetTableRow}>
          <Text style={styles.sheetTableCellLabel}>{isTe ? "స్థితి" : "Overall Status"}</Text>
          <View style={{ flex: 1.4, alignItems: 'center' }}>
            <View style={[styles.inlineBadge, { backgroundColor: spacesResult.status === 'success' ? '#ECFDF3' : '#FFF7ED' }]}>
              <Text style={[styles.inlineBadgeText, { color: spacesResult.status === 'success' ? '#15803D' : '#B45309' }]}>
                {spacesResult.status === 'success' ? (isTe ? 'అనుకూలం' : 'Ideal Proportions') : (isTe ? 'గమనించండి' : 'Review Recommended')}
              </Text>
            </View>
          </View>
        </View>
        <View style={[styles.sheetTableRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.sheetTableCellValue}>
            {[...(spacesResult.errors || []), ...(spacesResult.warnings || [])].length === 0
              ? (isTe ? "అన్ని వైపులా వాస్తు నియమాలకు అనుగుణంగా సరైన ఖాళీ స్థలాలు ఉన్నాయి." : "All directional setbacks follow ideal Vastu proportions.")
              : [...(spacesResult.errors || []), ...(spacesResult.warnings || [])].map((m) => (isTe ? m.te : m.en)).join(' · ')}
          </Text>
        </View>
      </View>

      {roomsNeedingReview.length > 0 && (
        <>
          <Text style={[styles.sheetSectionTitle, { marginTop: 24 }]}>{isTe ? "ప్రత్యామ్నాయ పరిమాణాలు" : "Recommended Corrections"}</Text>
          <View style={styles.sheetTable}>
            {roomsNeedingReview.slice(0, 4).map(({ room, res }, idx, arr) => (
              <View key={room.id} style={[styles.sheetTableRow, idx === arr.length - 1 && { borderBottomWidth: 0 }]}>
                <Text style={[styles.sheetTableCellLabel, { fontWeight: '700', color: '#141D26' }]}>{room.name}</Text>
                <Text style={[styles.sheetTableCellValue, styles.monoVal]}>
                  {res.alternatives.slice(0, 2).map((a) => `${a.width}×${a.length}′`).join('  |  ')}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}

      <Text style={[styles.sheetSectionTitle, { marginTop: 26 }]}>{isTe ? "గమనిక / Disclaimer" : "Disclaimer"}</Text>
      <View style={styles.disclaimerBox}>
        <Ionicons name="information-circle-outline" size={18} color="#8B1E32" style={{ marginTop: 2 }} />
        <Text style={styles.disclaimerContentText}>
          {isTe
            ? "గమనిక: ఈ నివేదిక మీ పేరు మరియు నక్షత్రం ఆధారంగా వాస్తు సిద్ధాంతాల ప్రకారం గణించబడింది. తుది నిర్మాణానికి ముందు అనుభవజ్ఞులైన వాస్తు సిద్ధాంతిని సంప్రదించి స్థలాన్ని ప్రత్యక్షంగా పరిశీలించాల్సిందిగా కోరుతున్నాము."
            : "Note: This Vastu report is computed offline based on static mathematical models. Prior to physical construction, please consult a certified Vastu consultant for direct layout confirmation."}
        </Text>
      </View>

      {/* Formal Architectural Sign-Off Block */}
      <View style={styles.signatureRow}>
        <View style={styles.sigBlock}>
          <View style={styles.sigLine} />
          <Text style={styles.sigLabel}>{isTe ? "యజమాని సంతకం" : "Client Signature"}</Text>
        </View>
        <View style={styles.sigBlock}>
          <View style={styles.sigLine} />
          <Text style={styles.sigLabel}>{isTe ? "వాస్తు సిద్ధాంతి" : "Vastu Consultant"}</Text>
        </View>
      </View>
    </SheetShell>
  );

  const pageLabels = [
    isTe ? 'వివరాలు' : 'Profile',
    isTe ? 'ప్లాన్' : 'Plan',
    isTe ? 'ఆయ-వ్యయ' : 'Matrix',
    isTe ? 'సూచనలు' : 'Notes',
  ];

  return (
    <View style={styles.container}>
      {Platform.OS === 'web' && (
        <style>{`
          @keyframes pdfRise {
            0% { opacity: 0; transform: translate3d(0, 10px, 0); }
            100% { opacity: 1; transform: translate3d(0, 0, 0); }
          }
        `}</style>
      )}

      {/* Sleek Studio Toolbar */}
      <View style={styles.toolbarWrap}>
        {isCompact ? (
          <View style={styles.mobileToolbar}>
            {/* All 5 report tabs visible at once — zero hidden horizontal scrolling! */}
            <View style={styles.mobileTabsRow}>
              {[1, 2, 3, 4].map((p) => {
                const active = !viewAll && selectedPage === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[styles.mobileTabBtn, active && styles.pageTabActive]}
                    onPress={() => { setViewAll(false); setSelectedPage(p); }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.mobileTabNum, active && styles.pageTabNumActive]}>0{p}</Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.mobileTabLabel, active && styles.pageTabLabelActive]}
                    >
                      {pageLabels[p - 1]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={[styles.mobileTabBtn, viewAll && styles.pageTabActive]}
                onPress={() => setViewAll(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="layers-outline" size={13} color={viewAll ? (isDark ? '#3E0F1A' : '#FFFFFF') : c.textSecondary} />
                <Text
                  numberOfLines={1}
                  style={[styles.mobileTabLabel, viewAll && styles.pageTabLabelActive]}
                >
                  {isTe ? 'అన్నీ' : 'All'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Clean full-width mobile action buttons */}
            <View style={styles.mobileActionsRow}>
              <TouchableOpacity style={[styles.secondaryActionBtn, { flex: 1, justifyContent: 'center' }]} onPress={triggerPrint} activeOpacity={0.8}>
                <Ionicons name="print-outline" size={16} color={c.text} />
                <Text style={styles.secondaryActionText}>{isTe ? 'ప్రింట్' : 'Print'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryActionBtn, { flex: 1.3, justifyContent: 'center' }]} onPress={triggerDownload} activeOpacity={0.85}>
                <Ionicons name="cloud-download-outline" size={16} color={isDark ? '#3E0F1A' : '#FFFFFF'} />
                <Text style={styles.primaryActionText}>{isTe ? 'PDF డౌన్‌లోడ్' : 'Download PDF'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.toolbarInner}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbsScroll}>
              {[1, 2, 3, 4].map((p) => {
                const active = !viewAll && selectedPage === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[styles.pageTab, active && styles.pageTabActive]}
                    onPress={() => { setViewAll(false); setSelectedPage(p); }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.pageTabNum, active && styles.pageTabNumActive]}>0{p}</Text>
                    <Text style={[styles.pageTabLabel, active && styles.pageTabLabelActive]}>{pageLabels[p - 1]}</Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={[styles.pageTab, viewAll && styles.pageTabActive]}
                onPress={() => setViewAll(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="layers-outline" size={14} color={viewAll ? (isDark ? '#3E0F1A' : '#FFFFFF') : c.textSecondary} />
                <Text style={[styles.pageTabLabel, viewAll && styles.pageTabLabelActive]}>{isTe ? 'అన్నీ' : 'All'}</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.actionsBar}>
              <TouchableOpacity style={styles.secondaryActionBtn} onPress={triggerPrint} activeOpacity={0.8}>
                <Ionicons name="print-outline" size={16} color={c.text} />
                <Text style={styles.secondaryActionText}>{isTe ? 'ప్రింట్' : 'Print'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryActionBtn} onPress={triggerDownload} activeOpacity={0.85}>
                <Ionicons name="cloud-download-outline" size={16} color={isDark ? '#3E0F1A' : '#FFFFFF'} />
                <Text style={styles.primaryActionText}>{isTe ? 'PDF' : 'Download PDF'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* A4 Sheet Workspace */}
      <View style={{ flex: 1, position: 'relative' }}>
        {Platform.OS === 'web' && (
          <View
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              backgroundImage: `linear-gradient(to right, ${isDark ? 'rgba(235, 220, 195, 0.055)' : 'rgba(122, 24, 43, 0.045)'} 1px, transparent 1px), linear-gradient(to bottom, ${isDark ? 'rgba(235, 220, 195, 0.055)' : 'rgba(122, 24, 43, 0.045)'} 1px, transparent 1px)`,
              backgroundSize: '36px 36px',
            }}
          />
        )}
        <ScrollView style={{ flex: 1, zIndex: 1 }} contentContainerStyle={styles.sheetWorkspace} showsVerticalScrollIndicator={false}>
        {viewAll ? (
          <View style={styles.allPagesStack}>
            {renderPage1()}
            {renderPage2()}
            {renderPage3()}
            {renderPage4()}
          </View>
        ) : (
          <View style={styles.singlePageWrap}>
            {selectedPage === 1 && renderPage1()}
            {selectedPage === 2 && renderPage2()}
            {selectedPage === 3 && renderPage3()}
            {selectedPage === 4 && renderPage4()}
          </View>
        )}

        {Platform.OS === 'web' && (
          <View style={{ width: '100%', alignSelf: 'stretch', marginTop: 48 }}>
            <VastuFooter
              language={language}
              theme={theme}
              activeTheme={theme.name || (isDark ? 'dark' : 'light')}
              style={{ marginTop: 0 }}
            />
          </View>
        )}
      </ScrollView>
      </View>
    </View>
  );
}

const getStyles = (theme, isDark, isCompact) => {
  const c = theme.colors;
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
      ...(Platform.OS === 'web' ? { height: '100%' } : {}),
    },
    toolbarWrap: {
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      paddingHorizontal: isCompact ? 12 : 24,
      paddingTop: Platform.OS === 'web' ? 84 : 10,
      paddingBottom: 10,
      zIndex: 10,
    },
    toolbarInner: {
      width: '100%',
      maxWidth: 1180,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    mobileToolbar: {
      width: '100%',
      gap: 8,
    },
    mobileTabsRow: {
      width: '100%',
      flexDirection: 'row',
      gap: 5,
    },
    mobileTabBtn: {
      flex: 1,
      minWidth: 0,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      paddingVertical: 7,
      paddingHorizontal: 3,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: isDark ? c.background : '#FAF8F4',
    },
    mobileTabNum: {
      fontSize: 9.5,
      fontWeight: '700',
      color: c.accent,
      fontFamily: fontFamilies.mono,
      lineHeight: 11,
    },
    mobileTabLabel: {
      fontSize: 10.5,
      fontWeight: '600',
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
    },
    mobileActionsRow: {
      width: '100%',
      flexDirection: 'row',
      gap: 8,
    },
    thumbsScroll: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    pageTab: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: isDark ? c.background : '#FAF8F4',
    },
    pageTabActive: {
      backgroundColor: isDark ? c.accent : c.primary,
      borderColor: isDark ? c.accent : c.primary,
    },
    pageTabNum: {
      fontSize: 10.5,
      fontWeight: '700',
      color: c.accent,
      fontFamily: fontFamilies.mono,
    },
    pageTabNumActive: {
      color: isDark ? '#3E0F1A' : '#F2E9DA',
    },
    pageTabLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
    },
    pageTabLabelActive: {
      color: isDark ? '#3E0F1A' : '#FFFFFF',
    },
    actionsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexShrink: 0,
    },
    secondaryActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 36,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    secondaryActionText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: c.text,
      fontFamily: fontFamilies.body,
    },
    primaryActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 36,
      paddingHorizontal: 14,
      borderRadius: 8,
      backgroundColor: isDark ? c.accent : c.primary,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255,255,255,0.14)' : c.accent,
    },
    primaryActionText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: isDark ? '#3E0F1A' : '#FFFFFF',
      fontFamily: fontFamilies.body,
    },
    sheetWorkspace: {
      paddingTop: 28,
      paddingBottom: Platform.OS === 'web' ? 0 : 110,
      width: '100%',
      alignItems: 'stretch',
    },
    singlePageWrap: {
      width: '100%',
      maxWidth: 794,
      alignSelf: 'center',
      paddingHorizontal: isCompact ? 10 : 18,
      alignItems: 'center',
    },
    allPagesStack: {
      width: '100%',
      maxWidth: 794,
      alignSelf: 'center',
      paddingHorizontal: isCompact ? 10 : 18,
      gap: 32,
      alignItems: 'center',
    },
    // Strict A4 sheet proportions (210mm x 297mm = 794 x 1123 at 96dpi) — borders never exceed!
    pdfSheet: {
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#C9C1B1',
      borderRadius: 3,
      width: '100%',
      overflow: 'hidden',
      ...(Platform.OS === 'web'
        ? { minHeight: isCompact ? 640 : 1060, boxSizing: 'border-box' }
        : { minHeight: 620 }),
      boxShadow: isDark ? '0 24px 56px rgba(0,0,0,0.55)' : '0 18px 44px rgba(62, 15, 26,0.12)',
    },
    sheetTopBar: {
      height: 5,
      width: '100%',
      backgroundColor: '#7A182B',
      borderBottomWidth: 2,
      borderBottomColor: '#8B1E32',
    },
    sheetInnerFrame: {
      flex: 1,
      margin: isCompact ? 10 : 18,
      borderWidth: 1,
      borderColor: '#D5C3AA',
      padding: isCompact ? 14 : 28,
      justifyContent: 'space-between',
      overflow: 'hidden',
      ...(Platform.OS === 'web' ? { boxSizing: 'border-box' } : {}),
    },
    sheetHeader: {
      alignItems: 'center',
      marginBottom: 22,
      width: '100%',
    },
    sheetMetaRow: {
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
      flexWrap: 'wrap',
      gap: 6,
    },
    sheetMetaText: {
      fontSize: 9,
      fontWeight: '600',
      color: '#52606D',
      fontFamily: fontFamilies.mono,
      letterSpacing: 0.8,
    },
    devotionalText: {
      fontSize: 10.5,
      fontWeight: '600',
      color: '#8B1E32',
      fontFamily: fontFamilies.telugu,
    },
    sheetTitleBlock: {
      alignItems: 'center',
      paddingVertical: 6,
    },
    sheetTitle: {
      fontSize: isCompact ? 16 : 22,
      fontWeight: '700',
      color: '#7A182B',
      fontFamily: fontFamilies.heading,
      textAlign: 'center',
    },
    sheetSubtitle: {
      fontSize: 10,
      fontWeight: '600',
      color: '#8B1E32',
      fontFamily: fontFamilies.mono,
      letterSpacing: 2,
      marginTop: 4,
      textAlign: 'center',
    },
    sheetClientStrip: {
      width: '100%',
      marginTop: 14,
      paddingVertical: 9,
      paddingHorizontal: 12,
      backgroundColor: '#F2E9DA',
      borderWidth: 1,
      borderColor: '#E2D9C8',
      borderRadius: 4,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
    },
    stripItem: {
      fontSize: 10,
      fontWeight: '600',
      color: '#141D26',
      fontFamily: fontFamilies.mono,
    },
    stripKey: {
      color: '#52606D',
    },
    stripDot: {
      color: '#8B1E32',
      fontSize: 10,
    },
    sheetBody: {
      flex: 1,
      width: '100%',
    },
    sheetSectionTitle: {
      fontSize: 11.5,
      fontWeight: '700',
      color: '#7A182B',
      fontFamily: fontFamilies.mono,
      letterSpacing: 0.9,
      textTransform: 'uppercase',
      paddingBottom: 6,
      borderBottomWidth: 1.5,
      borderBottomColor: '#8B1E32',
      marginBottom: 14,
      textAlign: 'center',
    },
    sheetGridCards: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      width: '100%',
    },
    sheetKpiCard: {
      width: isCompact ? '48%' : '31%',
      flexGrow: 1,
      minWidth: 0,
      backgroundColor: '#FAF8F4',
      borderWidth: 1,
      borderColor: '#E2D9C8',
      borderTopWidth: 2.5,
      borderTopColor: '#7A182B',
      borderRadius: 4,
      padding: 12,
      alignItems: 'center',
    },
    sheetKpiLabel: {
      fontSize: 9,
      fontWeight: '600',
      color: '#52606D',
      fontFamily: fontFamilies.mono,
      textTransform: 'uppercase',
      letterSpacing: 0.4,
      marginBottom: 4,
      textAlign: 'center',
    },
    sheetKpiVal: {
      fontSize: 12.5,
      fontWeight: '700',
      color: '#141D26',
      fontFamily: fontFamilies.body,
      textAlign: 'center',
    },
    sheetTable: {
      width: '100%',
      borderWidth: 1,
      borderColor: '#D5C3AA',
      borderRadius: 4,
      overflow: 'hidden',
      backgroundColor: '#FFFFFF',
    },
    tableHeadRow: {
      flexDirection: 'row',
      backgroundColor: '#7A182B',
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderBottomWidth: 2,
      borderBottomColor: '#8B1E32',
      alignItems: 'center',
    },
    tableHeadCell: {
      fontSize: 10,
      fontWeight: '700',
      color: '#FFFFFF',
      fontFamily: fontFamilies.mono,
      textAlign: 'center',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    sheetTableRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: '#ECE7DC',
      paddingVertical: 11,
      paddingHorizontal: 10,
      gap: 8,
    },
    sheetTableCellLabel: {
      flex: 1,
      fontSize: 11.5,
      color: '#52606D',
      fontFamily: fontFamilies.body,
      textAlign: 'center',
    },
    sheetTableCellValue: {
      flex: 1.2,
      fontSize: 11.5,
      fontWeight: '700',
      color: '#141D26',
      textAlign: 'center',
      fontFamily: fontFamilies.body,
    },
    summaryBarRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      width: '100%',
    },
    summaryBox: {
      flex: 1,
      minWidth: 110,
      backgroundColor: '#F2E9DA',
      borderWidth: 1,
      borderColor: '#D5C3AA',
      borderRadius: 4,
      paddingVertical: 12,
      paddingHorizontal: 10,
      alignItems: 'center',
    },
    summaryBoxLabel: {
      fontSize: 9,
      fontWeight: '600',
      color: '#52606D',
      fontFamily: fontFamilies.mono,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 4,
      textAlign: 'center',
    },
    summaryBoxVal: {
      fontSize: 16,
      fontWeight: '700',
      color: '#7A182B',
      fontFamily: fontFamilies.mono,
      textAlign: 'center',
    },
    monoVal: {
      fontFamily: fontFamilies.mono,
    },
    inlineBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    inlineBadgeText: {
      fontSize: 10.5,
      fontWeight: '700',
      fontFamily: fontFamilies.mono,
      textAlign: 'center',
    },
    blueprintSheetCard: {
      width: '100%',
      backgroundColor: '#FAF8F4',
      borderWidth: 1,
      borderColor: '#E2D9C8',
      borderRadius: 6,
      padding: 22,
      alignItems: 'center',
    },
    blueprintMockFrame: {
      width: isCompact ? 180 : 230,
      height: isCompact ? 180 : 230,
      borderWidth: 1.2,
      borderColor: '#64748B',
      borderStyle: 'dashed',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#FFFFFF',
      position: 'relative',
    },
    northIndicatorBadge: {
      position: 'absolute',
      top: 8,
      right: 8,
      backgroundColor: '#F2E9DA',
      borderWidth: 1,
      borderColor: '#8B1E32',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 999,
    },
    northText: {
      fontSize: 9,
      fontWeight: '700',
      color: '#C24130',
      fontFamily: fontFamilies.mono,
    },
    cardinalS: { position: 'absolute', bottom: 4, fontSize: 9, fontWeight: '700', color: '#52606D', fontFamily: fontFamilies.mono },
    cardinalE: { position: 'absolute', right: 6, fontSize: 9, fontWeight: '700', color: '#52606D', fontFamily: fontFamilies.mono },
    cardinalW: { position: 'absolute', left: 6, fontSize: 9, fontWeight: '700', color: '#52606D', fontFamily: fontFamilies.mono },
    blueprintTitleLabel: {
      fontSize: 9,
      color: '#52606D',
      fontFamily: fontFamilies.mono,
      marginBottom: 8,
      textAlign: 'center',
    },
    blueprintMainBuilding: {
      width: isCompact ? 110 : 140,
      height: isCompact ? 110 : 140,
      borderWidth: 2,
      borderColor: '#7A182B',
      backgroundColor: 'rgba(122, 24, 43, 0.055)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    blueprintMainLabel: {
      fontSize: 10.5,
      fontWeight: '700',
      color: '#7A182B',
      fontFamily: fontFamilies.mono,
      textAlign: 'center',
      lineHeight: 17,
    },
    blueprintDetailsLine: {
      fontSize: 11,
      color: '#52606D',
      marginTop: 14,
      fontWeight: '600',
      fontFamily: fontFamilies.mono,
      textAlign: 'center',
    },
    pdfEditBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#7A182B',
      borderWidth: 1,
      borderColor: '#8B1E32',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 6,
      marginTop: 12,
    },
    pdfEditBtnText: {
      fontSize: 11.5,
      fontWeight: '600',
      color: '#FFFFFF',
      fontFamily: fontFamilies.body,
    },
    reportMatrixTable: {
      width: '100%',
      borderWidth: 1,
      borderColor: '#D5C3AA',
      borderRadius: 4,
      overflow: 'hidden',
    },
    matrixHeaderRow: {
      flexDirection: 'row',
      backgroundColor: '#7A182B',
      paddingVertical: 11,
      paddingHorizontal: 4,
      alignItems: 'center',
      borderBottomWidth: 2,
      borderBottomColor: '#8B1E32',
    },
    matrixHeaderCell: {
      color: '#FFFFFF',
      fontSize: isCompact ? 8.5 : 10,
      fontWeight: '700',
      textAlign: 'center',
      fontFamily: fontFamilies.mono,
    },
    matrixDataRow: {
      flexDirection: 'row',
      paddingVertical: 11,
      paddingHorizontal: 4,
      borderBottomWidth: 1,
      borderBottomColor: '#ECE7DC',
      alignItems: 'center',
    },
    matrixDataCell: {
      fontSize: isCompact ? 9.5 : 11,
      color: '#141D26',
      textAlign: 'center',
      fontFamily: fontFamilies.body,
      paddingHorizontal: 2,
    },
    matrixStatusPill: {
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 999,
    },
    matrixStatusText: {
      fontSize: isCompact ? 8 : 9.5,
      fontWeight: '700',
      fontFamily: fontFamilies.mono,
      textAlign: 'center',
    },
    noteStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: '#FAF8F4',
      borderWidth: 1,
      borderColor: '#E2D9C8',
      borderRadius: 4,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    noteStripText: {
      flex: 1,
      fontSize: 11,
      color: '#52606D',
      fontFamily: fontFamilies.body,
      lineHeight: 17,
      textAlign: 'center',
    },
    tipsList: {
      gap: 12,
      width: '100%',
    },
    tipCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      backgroundColor: '#FAF8F4',
      borderWidth: 1,
      borderColor: '#E2D9C8',
      borderLeftWidth: 3,
      borderLeftColor: '#8B1E32',
      borderRadius: 4,
      padding: 14,
    },
    tipNumber: {
      width: 26,
      height: 26,
      borderRadius: 5,
      backgroundColor: '#7A182B',
      justifyContent: 'center',
      alignItems: 'center',
      flexShrink: 0,
    },
    tipNumberText: {
      fontSize: 10.5,
      fontWeight: '700',
      color: '#E5C57B',
      fontFamily: fontFamilies.mono,
    },
    tipListText: {
      fontSize: 12.5,
      color: '#141D26',
      lineHeight: 19,
      flex: 1,
      fontFamily: fontFamilies.body,
    },
    disclaimerBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: '#F2E9DA',
      borderWidth: 1,
      borderColor: '#D5C3AA',
      borderRadius: 4,
      padding: 14,
      width: '100%',
    },
    disclaimerContentText: {
      flex: 1,
      fontSize: 11.5,
      color: '#52606D',
      fontStyle: 'italic',
      lineHeight: 18,
      fontFamily: fontFamilies.body,
    },
    signatureRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 40,
      gap: 32,
      paddingHorizontal: 12,
    },
    sigBlock: {
      flex: 1,
      alignItems: 'center',
    },
    sigLine: {
      width: '100%',
      height: 1,
      backgroundColor: '#7A182B',
      opacity: 0.45,
      marginBottom: 6,
    },
    sigLabel: {
      fontSize: 10,
      fontWeight: '600',
      color: '#52606D',
      fontFamily: fontFamilies.mono,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    sheetFooter: {
      marginTop: 28,
      paddingTop: 10,
      width: '100%',
    },
    sheetFooterLine: {
      width: '100%',
      height: 1,
      backgroundColor: '#D5C3AA',
      marginBottom: 10,
    },
    sheetFooterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    footerAddressText: {
      fontSize: 9.5,
      color: '#52606D',
      fontFamily: fontFamilies.body,
    },
    footerCellText: {
      fontSize: 9.5,
      fontWeight: '700',
      color: '#7A182B',
      fontFamily: fontFamilies.mono,
      marginTop: 2,
    },
    pageStamp: {
      borderWidth: 1,
      borderColor: '#8B1E32',
      backgroundColor: '#FAF8F4',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 4,
      flexShrink: 0,
    },
    pageNumberText: {
      fontSize: 9.5,
      fontWeight: '700',
      color: '#7A182B',
      fontFamily: fontFamilies.mono,
    },
  });
};
