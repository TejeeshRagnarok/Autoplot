import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  FlatList,
  Dimensions,
  Image,
  Platform,
  useWindowDimensions
} from 'react-native';
import { lightTheme as staticTheme, fontFamilies } from '../constants/theme';
import { NAKSHATRAS, calculateOptimalRoomDimensions } from '../constants/vastuData';
import { getSourceKey } from './editor/layoutBridge';
import { Ionicons } from '@expo/vector-icons';
import VastuFooter from './VastuFooter';

const SitePreviewPanel = Platform.OS === 'web'
  ? require('./SitePreviewPanel.web').default
  : () => null;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const FACING_OPTIONS = ["East", "West", "North", "South"];
const ROAD_OPTIONS = [
  "East Road",
  "West Road",
  "North Road",
  "South Road",
  "Corner E+N",
  "Corner W+S"
];
const ROOM_NAMES = [
  "Pooja Room",
  "Kitchen",
  "Master Bedroom",
  "Bathroom/Toilet",
  "Dining Room",
  "Study Room",
  "Guest Room",
  "Living Room",
  "Office Room",
  "Gym Room"
];

const DIRECTION_OPTIONS = ["East", "West", "North", "South", "Northeast", "Southeast", "Southwest", "Northwest"];

export default function InputModule({ language, state, updateState, theme: propTheme, setActiveTab, onCalculate, hideFooter = false }) {
  const { width: winWidth } = useWindowDimensions();
  const isWideWeb = Platform.OS === 'web' && winWidth >= 1024;
  const theme = propTheme || staticTheme;
  const c = theme.colors;
  const isDark = theme.name === 'dark' || theme.name === 'crimson' || c.background === '#3E0F1A' || c.background === '#3E0F1A' || c.background === '#000000';
  const styles = getStyles(theme, isDark, isWideWeb);
  const scrollRef = useRef(null);
  const isTe = language === 'te';
  const [sliderIndex, setSliderIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const sliderWidth = SCREEN_WIDTH - 32;

  // Automatically calculate optimal, Vastu-compliant room dimensions when footprint or room count changes
  useEffect(() => {
    if (state.lastEditedLayout?.syncedSourceKey === getSourceKey(state)) return;
    if (state.customRooms && state.customRooms.length > 0) {
      const optimizedRooms = calculateOptimalRoomDimensions(
        state.customRooms,
        state.siteLength,
        state.siteWidth,
        state.eastOpen,
        state.westOpen,
        state.northOpen,
        state.southOpen
      );
      const hasChanged = optimizedRooms.some((r, idx) => r.width !== state.customRooms[idx]?.width || r.length !== state.customRooms[idx]?.length);
      if (hasChanged) {
        updateState('customRooms', optimizedRooms);
      }
    }
  }, [
    state.siteLength,
    state.siteWidth,
    state.eastOpen,
    state.westOpen,
    state.northOpen,
    state.southOpen,
    state.customRooms.length
  ]);

  const sliderImages = [
    {
      url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
      titleEn: "Auspicious Vastu Architecture",
      titleTe: "శుభప్రదమైన వాస్తు ప్రణాళికలు",
      descEn: "Designing spaces for health, wealth & harmony.",
      descTe: "ఆరోగ్యం, ఐశ్వర్యం మరియు శాంతి కొరకు గృహాల అమరిక."
    },
    {
      url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
      titleEn: "Ancient Wisdom, Modern Living",
      titleTe: "పురాతన విజ్ఞానం - ఆధునిక జీవనం",
      descEn: "Aligning energy grids (Mandala) with modern building tech.",
      descTe: "ఆధునిక గృహ కొలతలతో శాస్త్రీయ అనుసంధానం."
    },
    {
      url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80",
      titleEn: "Eeshanya (Northeast) Pooja Zone",
      titleTe: "ఈశాన్య దిశ - దైవ సన్నిధి",
      descEn: "Auspicious water element placement for clear intellect.",
      descTe: "ఆరోప్యవృద్ధి మరియు ప్రశాంతతకు జల స్థాన ప్రణాళిక."
    },
    {
      url: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=800&q=80",
      titleEn: "Agneya (Southeast) Energy Kitchen",
      titleTe: "ఆగ్నేయ మూల - అగ్ని స్థానం",
      descEn: "Auspicious positioning of cooktops for family health.",
      descTe: "కుటుంబ ఆరోగ్య క్షేమాల కొరకు వంటగది అమరిక."
    },
    {
      url: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80",
      titleEn: "Nairutya (Southwest) Master Suite",
      titleTe: "నైరుతి దిశ - యజమాని నివాసం",
      descEn: "Earth element placement for strength, stability & leadership.",
      descTe: "స్థిరత్వం మరియు నాయకత్వ వృద్ధి కొరకు నైరుతి బెడ్ రూమ్."
    }
  ];

  const handleScroll = (event) => {
    const activeWidth = containerWidth || sliderWidth;
    const slide = Math.round(event.nativeEvent.contentOffset.x / activeWidth);
    if (slide !== sliderIndex) {
      setSliderIndex(slide);
    }
  };

  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerData, setPickerData] = useState([]);
  const [pickerField, setPickerField] = useState("");
  const [pickerTitle, setPickerTitle] = useState("");

  const openPicker = (field, title, data) => {
    setPickerField(field);
    setPickerTitle(title);
    setPickerData(data);
    setPickerVisible(true);
  };

  const selectValue = (val) => {
    if (pickerField === 'nakshatra') {
      updateState('nakshatra', val);
      const matched = NAKSHATRAS.find(n => n.nameEn === val || n.nameTe === val);
      if (matched) {
        updateState('rashi', isTe ? matched.rashiTe : matched.rashiEn);
      }
    } else if (pickerField === 'roadDirection') {
      updateState('roadDirection', val);
      let suggestedDoor = "East";
      if (val.includes("East")) suggestedDoor = "East";
      else if (val.includes("West")) suggestedDoor = "West";
      else if (val.includes("North")) suggestedDoor = "North";
      else if (val.includes("South")) suggestedDoor = "South";
      updateState('mainDoorDirection', suggestedDoor);
    } else {
      updateState(pickerField, val);
    }
    setPickerVisible(false);
  };

  const addRoom = () => {
    const newRoom = {
      id: Date.now().toString(),
      name: "Living Room",
      length: "12",
      width: "10"
    };
    updateState('customRooms', [...state.customRooms, newRoom]);
  };

  const deleteRoom = (id) => {
    const updated = state.customRooms.filter(r => r.id !== id);
    updateState('customRooms', updated);
  };

  const updateRoomValue = (id, field, value) => {
    const updated = state.customRooms.map(r => {
      if (r.id === id) {
        return { ...r, [field]: value };
      }
      return r;
    });
    if (field === 'name') {
      const reCalculated = calculateOptimalRoomDimensions(
        updated,
        state.siteLength,
        state.siteWidth,
        state.eastOpen,
        state.westOpen,
        state.northOpen,
        state.southOpen
      );
      updateState('customRooms', reCalculated);
    } else {
      updateState('customRooms', updated);
    }
  };

  const getRoomColor = (name) => {
    const n = name.toLowerCase();
    if (n.includes("pooja")) return c.accent;
    if (n.includes("kitchen")) return '#C24130';
    if (n.includes("master")) return c.primary;
    if (n.includes("toilet") || n.includes("bathroom")) return '#627D98';
    return '#3B6E5C';
  };

  const getRoomIcon = (name) => {
    const n = name.toLowerCase();
    if (n.includes("pooja")) return "flame-outline";
    if (n.includes("kitchen")) return "restaurant-outline";
    if (n.includes("master")) return "bed-outline";
    if (n.includes("toilet") || n.includes("bathroom")) return "water-outline";
    return "grid-outline";
  };

  // Translations (exact original labels preserved)
  const t = {
    ownerHeader: isTe ? "యజమాని జాతక చక్రం" : "Client Horoscope Profile",
    ownerDesc: isTe ? "తారాబలం మరియు నామ వర్గ శోధనల కోసం." : "Astrological coordinates & name matching data.",
    nameLabel: isTe ? "యజమాని పూర్తి పేరు" : "Client Full Name",
    dobLabel: isTe ? "పుట్టిన తేదీ" : "DOB (Date of Birth)",
    nakshatraLabel: isTe ? "జన్మ నక్షత్రం" : "Janma Nakshatra",
    rashiLabel: isTe ? "రాశి" : "Rashi",

    siteHeader: isTe ? "ప్లాట్ కొలతలు & దిశా నిర్ధారణ" : "Plot Geometry & Facing",
    siteDesc: isTe ? "స్థలం యొక్క ఖచ్చితమైన పొడవు, వెడల్పు మరియు వీధుల అమరిక." : "Precise site dimensions, roads, and cardinal facing orientation.",
    siteLength: isTe ? "స్థలం పొడవు (L)" : "Site Length (L - ft)",
    siteWidth: isTe ? "స్థలం వెడల్పు (W)" : "Site Width (W - ft)",
    siteFacing: isTe ? "స్థలం దిశ (Facing)" : "Site Facing",
    roadDirection: isTe ? "రోడ్డు మార్గం (Road)" : "Roadway Facing",
    mainDoor: isTe ? "సింహద్వారం దిశ (Main Entrance)" : "Main Entrance Door Facing",

    openSpaceHeader: isTe ? "నలువైపులా ఖాళీ స్థలాలు (Setbacks)" : "Setback Corridor Margins",
    openSpaceDesc: isTe ? "భవనం చుట్టూ వదలవలసిన ఖాళీ స్థలాల కొలతలు." : "Rear, side, and front clear setback dimensions.",
    eastOpen: isTe ? "తూర్పు ఖాళీ (East)" : "East setback",
    westOpen: isTe ? "పడమర ఖాళీ (West)" : "West setback",
    northOpen: isTe ? "ఉత్తర ఖాళీ (North)" : "North setback",
    southOpen: isTe ? "దక్షిణ ఖాళీ (South)" : "South setback",

    roomBuilderHeader: isTe ? "భవన నిర్మాణ గదుల విభజన" : "Footprint Room Planner",
    roomBuilderDesc: isTe ? "వివిధ గదుల సైజులు మరియు వాటి సంఖ్యలను జోడించండి." : "Configure lengths, widths, and counts for individual rooms.",
    addRoomBtn: isTe ? "+ గదిని జోడించు" : "+ Add Room Module",

    othersHeader: isTe ? "ఇతర నిర్మాణ స్థానాలు (Utilities)" : "Utility & System Placements",
    othersDesc: isTe ? "సంప్, బోర్, మెట్లు మరియు సెప్టిక్ ట్యాంక్ స్థానాలు." : "Set cardinal directions for stairs, sumps, and borewells.",
    stairsLabel: isTe ? "మెట్లు (Stairs)" : "Outside Stairs",
    sumpLabel: isTe ? "నీటి సంప్ (Sump)" : "Underground Sump",
    boreLabel: isTe ? "బోర్-వెల్ (Borewell)" : "Borewell Location",
    septicLabel: isTe ? "సెప్టిక్ ట్యాంక్" : "Septic Tank",
    outsideBt: isTe ? "బయటి టాయిలెట్" : "Outside Toilet",
    eventDate: isTe ? "గృహారంభ తేదీ" : "Groundbreaking Date"
  };

  const renderSectionHeader = (num, icon, title, desc) => (
    <View style={styles.cardHeaderRow}>
      <View style={styles.sectionNumBadge}>
        <Text style={styles.sectionNumText}>{num}</Text>
      </View>
      <View style={styles.cardHeaderText}>
        <View style={styles.cardTitleLine}>
          <Ionicons name={icon} size={15} color={c.accent} style={{ marginRight: 6 }} />
          <Text style={styles.cardTitle}>{title}</Text>
        </View>
        <Text style={styles.cardDesc}>{desc}</Text>
      </View>
    </View>
  );

  const formContent = (
    <View style={styles.formColumn}>
      {/* SECTION 01: OWNER DETAILS */}
      <View style={[styles.blueprintCard, Platform.OS === 'web' && { animation: 'apCardRise 500ms cubic-bezier(0.22, 1, 0.36, 1) 60ms both' }]}>
        {renderSectionHeader('01', 'person-outline', t.ownerHeader, t.ownerDesc)}

        <View style={styles.formGroup}>
          <Text style={styles.fieldLabel}>{t.nameLabel}</Text>
          <View style={styles.inputShell}>
            <View style={styles.inputIconWrap}>
              <Ionicons name="person-outline" size={15} color={c.textSecondary} />
            </View>
            <TextInput
              style={styles.inputField}
              value={state.ownerName}
              onChangeText={(val) => updateState('ownerName', val)}
              placeholderTextColor={c.textSecondary}
            />
          </View>
        </View>

        <View style={styles.formRow}>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.dobLabel}</Text>
            <View style={styles.inputShell}>
              <View style={styles.inputIconWrap}>
                <Ionicons name="calendar-outline" size={15} color={c.textSecondary} />
              </View>
              <TextInput
                style={[styles.inputField, styles.monoField]}
                value={state.dob}
                onChangeText={(val) => updateState('dob', val)}
                placeholder="DD-MM-YYYY"
                placeholderTextColor={c.textSecondary}
              />
            </View>
          </View>

          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.rashiLabel}</Text>
            <View style={[styles.inputShell, styles.disabledField]}>
              <View style={styles.inputIconWrap}>
                <Ionicons name="sparkles-outline" size={15} color={c.accent} />
              </View>
              <TextInput
                style={[styles.inputField, { color: c.textSecondary }]}
                value={state.rashi}
                editable={false}
              />
            </View>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.fieldLabel}>{t.nakshatraLabel}</Text>
          <TouchableOpacity
            style={styles.selectShell}
            activeOpacity={0.8}
            onPress={() => openPicker('nakshatra', t.nakshatraLabel, NAKSHATRAS.map(n => isTe ? n.nameTe : n.nameEn))}
          >
            <View style={styles.selectLeft}>
              <Ionicons name="star-outline" size={15} color={c.accent} />
              <Text style={styles.selectValText} numberOfLines={1}>{state.nakshatra}</Text>
            </View>
            <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* SECTION 02: SITE DETAILS */}
      <View style={[styles.blueprintCard, Platform.OS === 'web' && { animation: 'apCardRise 500ms cubic-bezier(0.22, 1, 0.36, 1) 120ms both' }]}>
        {renderSectionHeader('02', 'business-outline', t.siteHeader, t.siteDesc)}

        <View style={styles.formRow}>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.siteLength}</Text>
            <View style={styles.inputShell}>
              <View style={styles.inputIconWrap}>
                <Text style={styles.unitTag}>L</Text>
              </View>
              <TextInput
                style={[styles.inputField, styles.monoField]}
                keyboardType="numeric"
                value={state.siteLength}
                onChangeText={(val) => updateState('siteLength', val)}
              />
              <Text style={styles.unitSuffix}>ft</Text>
            </View>
          </View>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.siteWidth}</Text>
            <View style={styles.inputShell}>
              <View style={styles.inputIconWrap}>
                <Text style={styles.unitTag}>W</Text>
              </View>
              <TextInput
                style={[styles.inputField, styles.monoField]}
                keyboardType="numeric"
                value={state.siteWidth}
                onChangeText={(val) => updateState('siteWidth', val)}
              />
              <Text style={styles.unitSuffix}>ft</Text>
            </View>
          </View>
        </View>

        <View style={styles.formRow}>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.siteFacing}</Text>
            <TouchableOpacity style={styles.selectShell} activeOpacity={0.8} onPress={() => openPicker('siteFacing', t.siteFacing, FACING_OPTIONS)}>
              <View style={styles.selectLeft}>
                <Ionicons name="compass-outline" size={15} color={c.accent} />
                <Text style={styles.selectValText} numberOfLines={1}>{state.siteFacing}</Text>
              </View>
              <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.roadDirection}</Text>
            <TouchableOpacity style={styles.selectShell} activeOpacity={0.8} onPress={() => openPicker('roadDirection', t.roadDirection, ROAD_OPTIONS)}>
              <View style={styles.selectLeft}>
                <Ionicons name="navigate-outline" size={15} color={c.textSecondary} />
                <Text style={styles.selectValText} numberOfLines={1}>{state.roadDirection}</Text>
              </View>
              <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.formGroup, { marginBottom: 0 }]}>
          <Text style={styles.fieldLabel}>{t.mainDoor}</Text>
          <TouchableOpacity style={styles.selectShell} activeOpacity={0.8} onPress={() => openPicker('mainDoorDirection', t.mainDoor, DIRECTION_OPTIONS)}>
            <View style={styles.selectLeft}>
              <Ionicons name="log-in-outline" size={15} color={c.accent} />
              <Text style={styles.selectValText} numberOfLines={1}>{state.mainDoorDirection}</Text>
            </View>
            <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* SECTION 03: SETBACKS */}
      <View style={[styles.blueprintCard, Platform.OS === 'web' && { animation: 'apCardRise 500ms cubic-bezier(0.22, 1, 0.36, 1) 180ms both' }]}>
        {renderSectionHeader('03', 'scan-outline', t.openSpaceHeader, t.openSpaceDesc)}

        <View style={styles.formRow}>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.eastOpen}</Text>
            <View style={styles.inputShell}>
              <View style={styles.inputIconWrap}>
                <Text style={styles.unitTag}>E</Text>
              </View>
              <TextInput style={[styles.inputField, styles.monoField]} keyboardType="numeric" value={state.eastOpen} onChangeText={(val) => updateState('eastOpen', val)} />
              <Text style={styles.unitSuffix}>ft</Text>
            </View>
          </View>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.westOpen}</Text>
            <View style={styles.inputShell}>
              <View style={styles.inputIconWrap}>
                <Text style={styles.unitTag}>W</Text>
              </View>
              <TextInput style={[styles.inputField, styles.monoField]} keyboardType="numeric" value={state.westOpen} onChangeText={(val) => updateState('westOpen', val)} />
              <Text style={styles.unitSuffix}>ft</Text>
            </View>
          </View>
        </View>

        <View style={[styles.formRow, { marginBottom: 0 }]}>
          <View style={[styles.formGroup, styles.formCol, { marginBottom: 0 }]}>
            <Text style={styles.fieldLabel}>{t.northOpen}</Text>
            <View style={styles.inputShell}>
              <View style={styles.inputIconWrap}>
                <Text style={[styles.unitTag, { color: '#C24130' }]}>N</Text>
              </View>
              <TextInput style={[styles.inputField, styles.monoField]} keyboardType="numeric" value={state.northOpen} onChangeText={(val) => updateState('northOpen', val)} />
              <Text style={styles.unitSuffix}>ft</Text>
            </View>
          </View>
          <View style={[styles.formGroup, styles.formCol, { marginBottom: 0 }]}>
            <Text style={styles.fieldLabel}>{t.southOpen}</Text>
            <View style={styles.inputShell}>
              <View style={styles.inputIconWrap}>
                <Text style={styles.unitTag}>S</Text>
              </View>
              <TextInput style={[styles.inputField, styles.monoField]} keyboardType="numeric" value={state.southOpen} onChangeText={(val) => updateState('southOpen', val)} />
              <Text style={styles.unitSuffix}>ft</Text>
            </View>
          </View>
        </View>
      </View>

      {/* SECTION 04: ROOM PLANNERS */}
      <View style={[styles.blueprintCard, Platform.OS === 'web' && { animation: 'apCardRise 500ms cubic-bezier(0.22, 1, 0.36, 1) 240ms both' }]}>
        {renderSectionHeader('04', 'grid-outline', t.roomBuilderHeader, t.roomBuilderDesc)}

        {state.customRooms.map((room) => {
          const roomColor = getRoomColor(room.name);
          const icon = getRoomIcon(room.name);
          return (
            <View key={room.id} style={[styles.roomScheduleRow, { borderLeftColor: roomColor }]}>
              <TouchableOpacity
                style={styles.roomNameBtn}
                activeOpacity={0.75}
                onPress={() => openPicker(`roomName_${room.id}`, isTe ? "గది ఎంచుకోండి" : "Select Room", ROOM_NAMES)}
              >
                <View style={[styles.roomIconDot, { backgroundColor: roomColor + '18' }]}>
                  <Ionicons name={icon} size={14} color={roomColor} />
                </View>
                <Text style={styles.roomNameText} numberOfLines={1}>{room.name}</Text>
                <Ionicons name="chevron-down-outline" size={13} color={c.textSecondary} />
              </TouchableOpacity>

              <View style={styles.roomDimGroup}>
                <View style={styles.coordInput}>
                  <Text style={styles.coordLabel}>L</Text>
                  <TextInput
                    style={styles.coordText}
                    keyboardType="numeric"
                    value={room.length}
                    onChangeText={(val) => updateRoomValue(room.id, 'length', val)}
                  />
                </View>
                <Text style={styles.dimTimes}>×</Text>
                <View style={styles.coordInput}>
                  <Text style={styles.coordLabel}>W</Text>
                  <TextInput
                    style={styles.coordText}
                    keyboardType="numeric"
                    value={room.width}
                    onChangeText={(val) => updateRoomValue(room.id, 'width', val)}
                  />
                </View>
                <TouchableOpacity style={styles.deleteRoomBtn} onPress={() => deleteRoom(room.id)}>
                  <Ionicons name="trash-outline" size={15} color={c.danger} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        <TouchableOpacity style={styles.addRoomBtn} onPress={addRoom} activeOpacity={0.82}>
          <Ionicons name="add-circle-outline" size={17} color={isDark ? c.accent : c.primary} style={{ marginRight: 6 }} />
          <Text style={styles.addRoomText}>{t.addRoomBtn}</Text>
        </TouchableOpacity>
      </View>

      {/* SECTION 05: UTILITIES */}
      <View style={[styles.blueprintCard, Platform.OS === 'web' && { animation: 'apCardRise 500ms cubic-bezier(0.22, 1, 0.36, 1) 300ms both' }]}>
        {renderSectionHeader('05', 'options-outline', t.othersHeader, t.othersDesc)}

        <View style={styles.formRow}>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.stairsLabel}</Text>
            <TouchableOpacity style={styles.selectShell} activeOpacity={0.8} onPress={() => openPicker('stairsLocation', t.stairsLabel, DIRECTION_OPTIONS)}>
              <View style={styles.selectLeft}>
                <Text style={styles.selectValText} numberOfLines={1}>{state.stairsLocation}</Text>
              </View>
              <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.sumpLabel}</Text>
            <TouchableOpacity style={styles.selectShell} activeOpacity={0.8} onPress={() => openPicker('sumpLocation', t.sumpLabel, DIRECTION_OPTIONS)}>
              <View style={styles.selectLeft}>
                <Text style={styles.selectValText} numberOfLines={1}>{state.sumpLocation}</Text>
              </View>
              <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.formRow}>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.boreLabel}</Text>
            <TouchableOpacity style={styles.selectShell} activeOpacity={0.8} onPress={() => openPicker('boreLocation', t.boreLabel, DIRECTION_OPTIONS)}>
              <View style={styles.selectLeft}>
                <Text style={styles.selectValText} numberOfLines={1}>{state.boreLocation}</Text>
              </View>
              <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={[styles.formGroup, styles.formCol]}>
            <Text style={styles.fieldLabel}>{t.septicLabel}</Text>
            <TouchableOpacity style={styles.selectShell} activeOpacity={0.8} onPress={() => openPicker('septicLocation', t.septicLabel, DIRECTION_OPTIONS)}>
              <View style={styles.selectLeft}>
                <Text style={styles.selectValText} numberOfLines={1}>{state.septicLocation}</Text>
              </View>
              <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.formRow, { marginBottom: 0 }]}>
          <View style={[styles.formGroup, styles.formCol, { marginBottom: 0 }]}>
            <Text style={styles.fieldLabel}>{t.outsideBt}</Text>
            <TouchableOpacity style={styles.selectShell} activeOpacity={0.8} onPress={() => openPicker('outsideBtLocation', t.outsideBt, DIRECTION_OPTIONS)}>
              <View style={styles.selectLeft}>
                <Text style={styles.selectValText} numberOfLines={1}>{state.outsideBtLocation}</Text>
              </View>
              <Ionicons name="chevron-down-outline" size={15} color={c.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={[styles.formGroup, styles.formCol, { marginBottom: 0 }]}>
            <Text style={styles.fieldLabel}>{t.eventDate}</Text>
            <View style={styles.inputShell}>
              <View style={styles.inputIconWrap}>
                <Ionicons name="calendar-outline" size={15} color={c.textSecondary} />
              </View>
              <TextInput
                style={[styles.inputField, styles.monoField]}
                placeholder="DD-MM-YYYY"
                placeholderTextColor={c.textSecondary}
                value={state.eventDate}
                onChangeText={(val) => updateState('eventDate', val)}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Mobile/Tablet Live Preview (so smaller viewports get the exact same preview!) */}
      {Platform.OS === 'web' && !isWideWeb && (
        <View style={{ marginBottom: 20 }}>
          <SitePreviewPanel
            state={state}
            theme={theme}
            isTe={isTe}
            onCalculate={() => onCalculate && onCalculate()}
          />
        </View>
      )}

      {/* Primary Generate Button (hidden only on web where SitePreviewPanel already includes it) */}
      {Platform.OS !== 'web' && (
        <TouchableOpacity
          style={styles.calculateBtn}
          onPress={() => onCalculate && onCalculate()}
          activeOpacity={0.85}
        >
          <Ionicons name="calculator-outline" size={18} color={isDark ? '#3E0F1A' : '#FFFFFF'} style={{ marginRight: 8 }} />
          <Text style={styles.calculateBtnText}>
            {isTe ? "లెక్కించి 2D ప్లాన్ చూపించు" : "CALCULATE & GENERATE 2D PLAN"}
          </Text>
          <Ionicons name="arrow-forward" size={16} color={isDark ? '#3E0F1A' : c.accent} style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.pageRoot}>
      {/* Minimal Architectural Drafting Grid & Corner Mandala Watermark (Web) */}
      {Platform.OS === 'web' && (
        <>
          <style>{`
            @keyframes apCardRise {
              0% { opacity: 0; transform: translate3d(0, 14px, 0); }
              100% { opacity: 1; transform: translate3d(0, 0, 0); }
            }
            @media (prefers-reduced-motion: reduce) {
              .ap-in-card { animation-duration: 0.01ms !important; animation-delay: 0ms !important; }
            }
          `}</style>
          <View
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              backgroundImage: `linear-gradient(to right, ${isDark ? 'rgba(235, 220, 195,0.045)' : 'rgba(122, 24, 43,0.04)'} 1px, transparent 1px), linear-gradient(to bottom, ${isDark ? 'rgba(235, 220, 195,0.045)' : 'rgba(122, 24, 43,0.04)'} 1px, transparent 1px)`,
              backgroundSize: '36px 36px',
            }}
          />
          {/* Subtle top-right engraved Vastu compass watermark */}
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              top: 72,
              right: -90,
              width: 340,
              height: 340,
              opacity: isDark ? 0.055 : 0.045,
              pointerEvents: 'none',
              zIndex: 0,
            }}
          >
            <svg width="340" height="340" viewBox="0 0 340 340" fill="none">
              <circle cx="170" cy="170" r="150" stroke={isDark ? '#EBDCC3' : '#7A182B'} strokeWidth="1" />
              <circle cx="170" cy="170" r="118" stroke={c.accent} strokeWidth="0.9" strokeDasharray="4 4" />
              <rect x="85" y="85" width="170" height="170" stroke={isDark ? '#EBDCC3' : '#7A182B'} strokeWidth="0.9" />
              <rect x="110" y="110" width="120" height="120" transform="rotate(45 170 170)" stroke={c.accent} strokeWidth="0.9" />
              <line x1="170" y1="10" x2="170" y2="330" stroke={isDark ? '#EBDCC3' : '#7A182B'} strokeWidth="0.7" />
              <line x1="10" y1="170" x2="330" y2="170" stroke={isDark ? '#EBDCC3' : '#7A182B'} strokeWidth="0.7" />
            </svg>
          </div>
        </>
      )}

      <ScrollView ref={scrollRef} style={styles.container} contentContainerStyle={styles.scrollOuter} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
        {/* SWIPEABLE IMAGE SLIDER (NATIVE ONLY) */}
        {Platform.OS !== 'web' && (
          <View
            style={styles.sliderContainer}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0 && w !== containerWidth) setContainerWidth(w);
            }}
          >
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              style={styles.sliderScroll}
            >
              {sliderImages.map((slide, idx) => (
                <View key={idx} style={[styles.slideCard, { width: containerWidth || sliderWidth }]}>
                  <Image source={{ uri: slide.url }} style={styles.slideImage} />
                  <View style={styles.slideOverlay} />
                  <View style={styles.slideTextContainer}>
                    <Text style={styles.slideTitle}>{isTe ? slide.titleTe : slide.titleEn}</Text>
                    <Text style={styles.slideDesc}>{isTe ? slide.descTe : slide.descEn}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
            <View style={styles.sliderDots}>
              {sliderImages.map((_, idx) => (
                <View key={idx} style={[styles.sliderDot, sliderIndex === idx ? styles.activeDot : styles.inactiveDot]} />
              ))}
            </View>
          </View>
        )}

        {/* ARCHITECTURAL GREETING / TITLE HEADER */}
        <View style={[styles.greetingCard, Platform.OS === 'web' && { animation: 'apCardRise 480ms cubic-bezier(0.22, 1, 0.36, 1) 0ms both' }]}>
          <View style={styles.greetingAccentBar} />
          <View style={styles.greetingBody}>
            <View style={styles.greetingHeaderRow}>
              <Ionicons name="compass-outline" size={18} color={c.accent} style={{ marginRight: 8 }} />
              <Text style={styles.greetingTitle}>
                {isTe ? "శుభమస్తు / Vastu Sarvaswam" : "Shubhamastu / Vastu Sarvaswam"}
              </Text>
            </View>
            <Text style={styles.greetingText}>
              {isTe
                ? "మీ కలల గృహ నిర్మాణానికి వాస్తు నియమాలను మరియు అనుకూలమైన ఆయ-వ్యయ కొలతలను క్రింది వివరాల ద్వారా సులభంగా గణించండి."
                : "Calculate auspicious proportions and Vastu-compliant layout metrics for your dream home by completing the details below."}
            </Text>
          </View>
        </View>

        {/* RESPONSIVE TWO-COLUMN STUDIO WORKSPACE */}
        {isWideWeb ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'stretch',
              gap: 24,
              width: '100%',
              position: 'relative',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              {formContent}
            </div>
            <div style={{ width: 380, flexShrink: 0, position: 'relative' }}>
              <div style={{ position: 'sticky', top: 18, zIndex: 5 }}>
                <SitePreviewPanel
                  state={state}
                  theme={theme}
                  isTe={isTe}
                  onCalculate={() => onCalculate && onCalculate()}
                />
              </div>
            </div>
          </div>
        ) : (
          <View style={styles.workspaceGrid}>
            {formContent}
          </View>
        )}

        {/* Vastu Footer (Web only) */}
        </View>
        {Platform.OS === 'web' && !hideFooter && (
          <VastuFooter
            language={language}
            theme={theme}
            activeTheme={theme.name || (isDark ? 'dark' : 'light')}
            style={{ marginTop: 48 }}
          />
        )}
      </ScrollView>

      {/* SLEEK THEME-SYNCED DROPDOWN PICKER MODAL */}
      <Modal visible={pickerVisible} transparent={true} animationType="fade" onRequestClose={() => setPickerVisible(false)}>
        <TouchableOpacity activeOpacity={1} style={styles.modalOverlay} onPress={() => setPickerVisible(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{pickerTitle}</Text>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setPickerVisible(false)}>
                <Ionicons name="close" size={18} color={c.text} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={pickerData}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.pickerItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    if (pickerField.startsWith("roomName_")) {
                      const id = pickerField.split("_")[1];
                      updateRoomValue(id, 'name', item);
                      setPickerVisible(false);
                    } else {
                      selectValue(item);
                    }
                  }}
                >
                  <Text style={styles.pickerItemText}>{item}</Text>
                  <Ionicons name="chevron-forward" size={14} color={c.textSecondary} style={{ opacity: 0.5 }} />
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={styles.modalDivider} />}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const getStyles = (theme, isDark, isWideWeb) => {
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
      paddingHorizontal: Platform.OS === 'web' ? 24 : 16,
      paddingTop: Platform.OS === 'web' ? 88 : 16,
      paddingBottom: 0,
      width: '100%',
      maxWidth: Platform.OS === 'web' ? 1240 : undefined,
      alignSelf: 'center',
    },
    greetingCard: {
      flexDirection: 'row',
      backgroundColor: c.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 24,
      overflow: 'hidden',
      boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.3)' : '0 4px 18px rgba(62, 15, 26,0.05)',
    },
    greetingAccentBar: {
      width: 4,
      backgroundColor: c.accent,
    },
    greetingBody: {
      flex: 1,
      paddingVertical: 18,
      paddingHorizontal: 22,
    },
    greetingHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
    },
    greetingTitle: {
      color: c.text,
      fontSize: 20,
      fontWeight: '700',
      fontFamily: fontFamilies.heading,
      letterSpacing: -0.3,
    },
    greetingText: {
      color: c.textSecondary,
      fontSize: 13.5,
      lineHeight: 21,
      fontFamily: fontFamilies.body,
      maxWidth: 740,
    },
    workspaceGrid: {
      flexDirection: isWideWeb ? 'row' : 'column',
      alignItems: 'flex-start',
      gap: isWideWeb ? 24 : 0,
      width: '100%',
    },
    formColumn: {
      flex: isWideWeb ? 1.55 : undefined,
      width: isWideWeb ? undefined : '100%',
      minWidth: 0,
    },
    previewColumn: {
      flex: 1,
      width: '100%',
      maxWidth: 380,
      alignSelf: 'stretch',
    },
    blueprintCard: {
      backgroundColor: c.surface,
      borderRadius: 14,
      padding: Platform.OS === 'web' ? 24 : 18,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: c.border,
      boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.28)' : '0 4px 16px rgba(62, 15, 26,0.045)',
    },
    cardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
      paddingBottom: 14,
      marginBottom: 18,
    },
    sectionNumBadge: {
      width: 34,
      height: 34,
      borderRadius: 8,
      backgroundColor: isDark ? 'rgba(235, 220, 195,0.14)' : c.primaryLight,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(235, 220, 195,0.32)' : c.border,
      justifyContent: 'center',
      alignItems: 'center',
      flexShrink: 0,
    },
    sectionNumText: {
      fontSize: 12,
      fontWeight: '700',
      color: isDark ? c.accent : c.primary,
      fontFamily: fontFamilies.mono,
    },
    cardHeaderText: {
      flex: 1,
      minWidth: 0,
    },
    cardTitleLine: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    cardTitle: {
      fontSize: 15.5,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.heading,
      letterSpacing: -0.2,
    },
    cardDesc: {
      fontSize: 12.5,
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
      marginTop: 2,
    },
    formGroup: {
      marginBottom: 15,
    },
    formCol: {
      flex: 1,
      minWidth: 0,
      justifyContent: 'flex-end',
    },
    formRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: Platform.OS === 'web' ? 16 : 12,
    },
    fieldLabel: {
      fontSize: 11.5,
      fontWeight: '600',
      color: c.textSecondary,
      fontFamily: fontFamilies.body,
      marginBottom: 6,
      letterSpacing: 0.1,
    },
    inputShell: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? c.background : '#FCFAF6',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 9,
      height: 46,
      overflow: 'hidden',
      ...(Platform.OS === 'web' ? { transition: 'border-color 160ms ease, box-shadow 160ms ease' } : {}),
    },
    inputIconWrap: {
      width: 38,
      height: '100%',
      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : c.primaryLight + '88',
      borderRightWidth: 1,
      borderRightColor: c.divider,
      justifyContent: 'center',
      alignItems: 'center',
    },
    unitTag: {
      fontSize: 11,
      fontWeight: '700',
      color: isDark ? c.accent : c.primary,
      fontFamily: fontFamilies.mono,
    },
    unitSuffix: {
      fontSize: 11,
      fontWeight: '600',
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
      paddingRight: 12,
    },
    inputField: {
      flex: 1,
      minWidth: 0,
      height: '100%',
      paddingHorizontal: 12,
      fontSize: 13.5,
      fontWeight: '600',
      color: c.text,
      fontFamily: fontFamilies.body,
      ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
    },
    monoField: {
      fontFamily: fontFamilies.mono,
    },
    disabledField: {
      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : c.surfaceAlt || c.primaryLight,
    },
    selectShell: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: isDark ? c.background : '#FCFAF6',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 9,
      paddingHorizontal: 13,
      height: 46,
      ...(Platform.OS === 'web' ? { transition: 'border-color 160ms ease, background-color 160ms ease' } : {}),
    },
    selectLeft: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      marginRight: 8,
    },
    selectValText: {
      flexShrink: 1,
      fontSize: 13.5,
      fontWeight: '600',
      color: c.text,
      fontFamily: fontFamilies.body,
    },
    roomScheduleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: isDark ? c.background : '#FCFAF6',
      borderWidth: 1,
      borderColor: c.border,
      borderLeftWidth: 3.5,
      borderRadius: 9,
      paddingVertical: 8,
      paddingHorizontal: 10,
      marginBottom: 9,
      gap: 8,
    },
    roomNameBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
      gap: 8,
      paddingVertical: 4,
    },
    roomIconDot: {
      width: 28,
      height: 28,
      borderRadius: 7,
      justifyContent: 'center',
      alignItems: 'center',
      flexShrink: 0,
    },
    roomNameText: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: c.text,
      fontFamily: fontFamilies.body,
    },
    roomDimGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flexShrink: 0,
    },
    coordInput: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 6,
      height: 34,
      width: Platform.OS === 'web' ? 68 : 48,
      backgroundColor: c.surface,
      overflow: 'hidden',
    },
    coordLabel: {
      fontSize: 9.5,
      fontWeight: '700',
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
      width: 18,
      textAlign: 'center',
      borderRightWidth: 1,
      borderRightColor: c.divider,
      height: '100%',
      lineHeight: 32,
    },
    coordText: {
      flex: 1,
      height: '100%',
      textAlign: 'center',
      fontSize: 12,
      fontWeight: '600',
      color: c.text,
      fontFamily: fontFamilies.mono,
      minWidth: 0,
      ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
    },
    dimTimes: {
      fontSize: 11,
      color: c.textSecondary,
      fontFamily: fontFamilies.mono,
    },
    deleteRoomBtn: {
      width: 30,
      height: 30,
      borderRadius: 6,
      justifyContent: 'center',
      alignItems: 'center',
    },
    addRoomBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.accent,
      backgroundColor: isDark ? 'rgba(235, 220, 195,0.08)' : 'rgba(139, 30, 50,0.07)',
      borderRadius: 9,
      height: 46,
      marginTop: 8,
    },
    addRoomText: {
      color: isDark ? c.accent : c.primary,
      fontSize: 13,
      fontWeight: '700',
      fontFamily: fontFamilies.body,
    },
    calculateBtn: {
      backgroundColor: isDark ? c.accent : c.primary,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255,255,255,0.14)' : c.accent,
      borderRadius: 11,
      paddingVertical: 16,
      paddingHorizontal: 24,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 6,
      marginBottom: 24,
      boxShadow: isDark ? '0 8px 24px rgba(235, 220, 195,0.22)' : '0 8px 22px rgba(62, 15, 26,0.18)',
    },
    calculateBtnText: {
      color: isDark ? '#3E0F1A' : '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.9,
      fontFamily: fontFamilies.body,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(62, 15, 26, 0.55)',
      justifyContent: Platform.OS === 'web' ? 'center' : 'flex-end',
      alignItems: Platform.OS === 'web' ? 'center' : 'stretch',
      padding: Platform.OS === 'web' ? 20 : 0,
      ...(Platform.OS === 'web' ? { backdropFilter: 'blur(6px)' } : {}),
    },
    modalContent: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: Platform.OS === 'web' ? 14 : 0,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      maxHeight: Platform.OS === 'web' ? '68%' : '52%',
      width: Platform.OS === 'web' ? '100%' : undefined,
      maxWidth: Platform.OS === 'web' ? 420 : undefined,
      padding: 20,
      boxShadow: '0 24px 48px rgba(0,0,0,0.3)',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingBottom: 12,
      marginBottom: 6,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    modalTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: c.text,
      fontFamily: fontFamilies.heading,
    },
    modalCloseBtn: {
      width: 30,
      height: 30,
      borderRadius: 7,
      borderWidth: 1,
      borderColor: c.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    pickerItem: {
      paddingVertical: 12,
      paddingHorizontal: 6,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    pickerItemText: {
      fontSize: 13.5,
      fontWeight: '500',
      color: c.text,
      fontFamily: fontFamilies.body,
    },
    modalDivider: {
      height: 1,
      backgroundColor: c.divider,
    },
    // Native slider styles
    sliderContainer: {
      height: 180,
      borderRadius: 12,
      overflow: 'hidden',
      marginBottom: 20,
      backgroundColor: '#0F172A',
      position: 'relative',
    },
    sliderScroll: { flex: 1 },
    slideCard: { height: 180, position: 'relative', overflow: 'hidden' },
    slideImage: { width: '100%', height: '100%', position: 'absolute' },
    slideOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.45)' },
    slideTextContainer: { position: 'absolute', bottom: 24, left: 16, right: 16 },
    slideTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
    slideDesc: { color: '#E2E8F0', fontSize: 11, fontWeight: '600', marginTop: 4, lineHeight: 15 },
    sliderDots: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
    sliderDot: { width: 6, height: 6, borderRadius: 3 },
    activeDot: { backgroundColor: c.accent, width: 14 },
    inactiveDot: { backgroundColor: 'rgba(255, 255, 255, 0.4)' },
  });
};
