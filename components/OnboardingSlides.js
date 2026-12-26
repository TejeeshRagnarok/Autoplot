import React, { useState } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  Dimensions, 
  SafeAreaView,
  Platform,
  StatusBar,
  Animated,
  Easing
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function OnboardingSlides({ 
  language, 
  setLanguage, 
  theme, 
  onFinish,
  onFadeStart,
  autoStartTransition = false
}) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { width: windowWidth, height: windowHeight } = Dimensions.get('window');
  
  // Responsive layout: On large screens/desktop, center the onboarding inside a beautiful card.
  // On mobile devices, take up the entire screen.
  const isTabletOrDesktop = windowWidth > 768;

  const [isTransitioning, setIsTransitioning] = useState(Boolean(autoStartTransition));
  const [lawnScaleX] = useState(new Animated.Value(0));
  const [groundFloorScaleY] = useState(new Animated.Value(0));
  const [firstFloorScaleY] = useState(new Animated.Value(0));
  const [balconyScaleX] = useState(new Animated.Value(0));
  const [roofScaleY] = useState(new Animated.Value(0));
  const [treeScale] = useState(new Animated.Value(0));
  const [detailsScale] = useState(new Animated.Value(0));
  const [glowOpacity] = useState(new Animated.Value(0));
  const [textFadeAnim] = useState(new Animated.Value(0));
  const [screenFadeAnim] = useState(new Animated.Value(1));

  const slides = [
    {
      type: "layout",
      titleEn: "Smart Plot Layout Planner",
      titleTe: "స్మార్ట్ లేఅవుట్ ప్లానర్",
      descEn: "Generate customized, professional floor plans based on your plot size, facing direction, and requirements in seconds.",
      descTe: "మీ ప్లాట్ పరిమాణం, ముఖభాగం మరియు అవసరాలకు అనుగుణంగా అనుకూలీకరించిన ఇండ్ల ప్లాన్లను క్షణాల్లో రూపొందించుకోండి.",
      color: "#3B82F6"
    },
    {
      type: "vastu",
      titleEn: "Aya & Vyaya Vastu Compliance",
      titleTe: "ఆయ & వ్యయ వాస్తు లెక్కలు",
      descEn: "Ensure spiritual harmony with built-in Vedic mathematics verifying room dimensions, placement compliance, and directional alignments.",
      descTe: "గదుల కొలతలు, సరైన స్థానాలు మరియు దిశా అమరికలను వేద గణిత శాస్త్రం ఆధారంగా సరిచూసుకొని మీ ఇంట్లో సుఖశాంతులను పెంపొందించుకోండి.",
      color: "#EBDCC3"
    },
    {
      type: "export",
      titleEn: "Export 2D Plans & Reports",
      titleTe: "2D ప్లాన్లు మరియు పిడిఎఫ్ నివేదికలు",
      descEn: "Download high-quality PDF reports containing your structural layout, dimension tables, and detailed Vastu analysis instantly.",
      descTe: "మీ ఇండ్ల లేఅవుట్, కొలతల పట్టికలు మరియు సమగ్ర వాస్తు విశ్లేషణతో కూడిన పిడిఎఫ్ నివేదికలను వెంటనే డౌన్‌లోడ్ చేసుకోండి.",
      color: "#10B981"
    }
  ];

  const finishTimerRef = React.useRef(null);
  const pulseTimerRef = React.useRef(null);
  const [webFadeOut, setWebFadeOut] = React.useState(false);
  const [fontsReady, setFontsReady] = React.useState(Platform.OS !== 'web');

  // Wait for Google Fonts (Lora / DM Sans) so intro title never snaps or changes size mid-animation
  React.useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    if (!document.fonts || !document.fonts.ready) {
      setFontsReady(true);
      return undefined;
    }
    let cancelled = false;
    const fallback = setTimeout(() => {
      if (!cancelled) setFontsReady(true);
    }, 600);
    document.fonts.ready.then(() => {
      if (!cancelled) {
        clearTimeout(fallback);
        setFontsReady(true);
      }
    });
    return () => {
      cancelled = true;
      clearTimeout(fallback);
    };
  }, []);

  React.useEffect(() => {
    return () => {
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const startTransition = () => {
    setIsTransitioning(true);
    setWebFadeOut(false);

    if (Platform.OS === 'web') {
      const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const holdMs = reduced ? 300 : 3300;
      const fadeMs = reduced ? 180 : 750;
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
      finishTimerRef.current = setTimeout(() => {
        setWebFadeOut(true);
        if (typeof onFadeStart === 'function') onFadeStart();
        finishTimerRef.current = setTimeout(() => {
          onFinish();
        }, fadeMs);
      }, holdMs);
      return;
    }

    // Reset all animated values (native mobile path unchanged)
    lawnScaleX.setValue(0);
    groundFloorScaleY.setValue(0);
    firstFloorScaleY.setValue(0);
    balconyScaleX.setValue(0);
    roofScaleY.setValue(0);
    treeScale.setValue(0);
    detailsScale.setValue(0);
    glowOpacity.setValue(0);
    textFadeAnim.setValue(0);
    screenFadeAnim.setValue(1);

    // Staggered timeline sequence representing "Building a Complex Modern Indian House"
    Animated.sequence([
      // 1. Foundation baseline lawn expands
      Animated.timing(lawnScaleX, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      // 2. Ground floor structures lift up
      Animated.timing(groundFloorScaleY, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      // 3. First floor structure and balcony slab expand in parallel
      Animated.parallel([
        Animated.timing(firstFloorScaleY, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(balconyScaleX, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        })
      ]),
      // 4. Roof lines scale down and drop into place
      Animated.timing(roofScaleY, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.back(0.8)),
        useNativeDriver: true,
      }),
      // 5. Tree grows on the left side
      Animated.spring(treeScale, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
      // 6. Arched doors, grid windows, chimney, glass railings pop up with spring bounce
      Animated.spring(detailsScale, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      }),
      // 7. Golden aura pulse glow and setup text fade in
      Animated.parallel([
        Animated.timing(glowOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(textFadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        })
      ])
    ]).start();

    // Loop a gentle pulsing effect on the glow after it completes
    pulseTimerRef.current = setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowOpacity, {
            toValue: 0.5,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          })
        ])
      ).start();
    }, 2800);

    // Fade out overlay after 3.8 seconds and finalize redirect to home page
    finishTimerRef.current = setTimeout(() => {
      Animated.timing(screenFadeAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }).start(() => {
        onFinish();
      });
    }, 3800);
  };

  React.useEffect(() => {
    if (autoStartTransition) {
      startTransition();
    }
  }, [autoStartTransition]);

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      startTransition();
    }
  };

  const handleBack = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const isTe = language === 'te';

  // Custom visual illustration builders for high-fidelity UI
  const renderVisualMockup = (type) => {
    switch (type) {
      case "layout":
        return (
          <View style={styles.mockupContainer}>
            {/* Grid background */}
            <View style={styles.gridOverlay}>
              {[...Array(6)].map((_, i) => (
                <View key={`h-${i}`} style={[styles.gridLineH, { top: `${(i + 1) * 16}%` }]} />
              ))}
              {[...Array(6)].map((_, i) => (
                <View key={`v-${i}`} style={[styles.gridLineV, { left: `${(i + 1) * 16}%` }]} />
              ))}
            </View>
            
            {/* Architectural Layout Blueprint */}
            <View style={[styles.blueprintFrame, { borderColor: theme.colors.primary }]}>
              <View style={[styles.blueprintRoom, { top: 10, left: 10, width: 80, height: 60, borderColor: theme.colors.primary }]}>
                <Text style={styles.blueprintText}>Kitchen</Text>
              </View>
              <View style={[styles.blueprintRoom, { top: 10, right: 10, width: 90, height: 90, borderColor: theme.colors.primary }]}>
                <Text style={styles.blueprintText}>Bedroom</Text>
              </View>
              <View style={[styles.blueprintRoom, { bottom: 10, left: 10, width: 110, height: 80, borderColor: theme.colors.primary }]}>
                <Text style={styles.blueprintText}>Living Room</Text>
              </View>
              <View style={[styles.blueprintRoom, { bottom: 10, right: 10, width: 60, height: 50, borderColor: theme.colors.primary }]}>
                <Text style={styles.blueprintText}>Pooja</Text>
              </View>
            </View>
            
            {/* Floating golden ruler scale */}
            <View style={styles.floatingScale}>
              <Ionicons name="resize-outline" size={20} color="#7A182B" />
              <Text style={styles.scaleText}>40' × 30'</Text>
            </View>
          </View>
        );

      case "vastu":
        return (
          <View style={styles.mockupContainer}>
            {/* Vastu Mandala Compass Circle */}
            <View style={[styles.mandalaOuter, { borderColor: theme.colors.border }]}>
              <View style={[styles.mandalaInner, { borderColor: theme.colors.accent }]}>
                {/* Compass Needle */}
                <View style={styles.compassNeedleContainer}>
                  <View style={[styles.needleNorth, { borderBottomColor: theme.colors.danger }]} />
                  <View style={[styles.needleSouth, { borderTopColor: theme.colors.primary }]} />
                </View>
                {/* Cardinal directions */}
                <Text style={[styles.dirText, styles.dirN, { color: theme.colors.text }]}>N</Text>
                <Text style={[styles.dirText, styles.dirE, { color: theme.colors.text }]}>E</Text>
                <Text style={[styles.dirText, styles.dirS, { color: theme.colors.text }]}>S</Text>
                <Text style={[styles.dirText, styles.dirW, { color: theme.colors.text }]}>W</Text>
              </View>
            </View>

            {/* Vastu Status Badges */}
            <View style={[styles.floatingBadge, { top: 20, right: 10, backgroundColor: theme.colors.success }]}>
              <Ionicons name="checkmark-circle" size={14} color="#FFF" />
              <Text style={styles.badgeText}>Yoni Matches</Text>
            </View>
            <View style={[styles.floatingBadge, { bottom: 20, left: 10, backgroundColor: theme.colors.accent }]}>
              <Ionicons name="star" size={14} color="#7A182B" />
              <Text style={[styles.badgeText, { color: '#7A182B' }]}>Aya Compliance</Text>
            </View>
          </View>
        );

      case "export":
        return (
          <View style={styles.mockupContainer}>
            {/* Report Document Mockup */}
            <View style={[styles.documentCard, theme.elevation.soft]}>
              <View style={[styles.docHeader, { backgroundColor: theme.colors.primary }]}>
                <Ionicons name="document-text" size={18} color="#FFF" />
                <Text style={styles.docTitle}>Vastu Layout Report.pdf</Text>
              </View>
              <View style={styles.docContent}>
                <View style={[styles.docLine, { width: '80%' }]} />
                <View style={[styles.docLine, { width: '90%' }]} />
                <View style={[styles.docLine, { width: '60%' }]} />
                
                {/* Table representation */}
                <View style={styles.docTable}>
                  <View style={[styles.tableRow, { borderBottomColor: theme.colors.border }]} />
                  <View style={[styles.tableRow, { borderBottomColor: theme.colors.border }]} />
                </View>
              </View>
            </View>

            {/* Floating download circle */}
            <View style={[styles.downloadCircle, { backgroundColor: theme.colors.success }]}>
              <Ionicons name="cloud-download" size={32} color="#FFF" />
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  const currentData = slides[currentSlide];

  if (isTransitioning) {
    // Ultra-smooth 60fps GPU-accelerated SVG Blueprint & Brass Compass intro for Web
    if (Platform.OS === 'web') {
      const ticks = Array.from({ length: 36 }, (_, i) => i);
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#F2E9DA',
            overflow: 'hidden',
            opacity: webFadeOut ? 0 : 1,
            transform: webFadeOut ? 'scale(1.02)' : 'scale(1)',
            transition: 'opacity 750ms cubic-bezier(0.22, 1, 0.36, 1), transform 750ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'opacity, transform',
            pointerEvents: webFadeOut ? 'none' : 'auto',
          }}
        >
          <style>{`
            @keyframes apGridIn {
              0% { opacity: 0; }
              100% { opacity: 1; }
            }
            @keyframes apDraw {
              0% { stroke-dashoffset: var(--ap-len, 600); opacity: 0; }
              15% { opacity: 1; }
              100% { stroke-dashoffset: 0; opacity: 1; }
            }
            @keyframes apFadeRise {
              0% { opacity: 0; transform: translateY(14px); }
              100% { opacity: 1; transform: translateY(0); }
            }
            @keyframes apCompassSettle {
              0% { opacity: 0; transform: rotate(-68deg) scale(0.88); }
              22% { opacity: 1; }
              55% { transform: rotate(14deg) scale(1); }
              74% { transform: rotate(-5deg) scale(1); }
              88% { transform: rotate(2deg) scale(1); }
              100% { opacity: 1; transform: rotate(0deg) scale(1); }
            }
            @keyframes apRingTurn {
              0% { opacity: 0; transform: rotate(-28deg) scale(0.94); }
              100% { opacity: 1; transform: rotate(0deg) scale(1); }
            }
            @keyframes apGlowBreath {
              0% { opacity: 0; transform: scale(0.86); }
              50% { opacity: 1; transform: scale(1.04); }
              100% { opacity: 0.65; transform: scale(1); }
            }
            @keyframes apProgress {
              0% { transform: scaleX(0); }
              100% { transform: scaleX(1); }
            }
            @media (prefers-reduced-motion: reduce) {
              .ap-anim { animation-duration: 0.01ms !important; animation-delay: 0ms !important; }
            }
          `}</style>

          {/* Subtle architectural blueprint drafting grid */}
          <div
            className="ap-anim"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'linear-gradient(to right, rgba(122, 24, 43, 0.065) 1px, transparent 1px), linear-gradient(to bottom, rgba(122, 24, 43, 0.065) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
              animation: 'apGridIn 900ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
          />

          {/* Soft ambient brass glow */}
          <div
            className="ap-anim"
            aria-hidden="true"
            style={{
              position: 'absolute',
              width: '420px',
              height: '420px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(122, 24, 43, 0.12) 0%, rgba(122, 24, 43, 0.02) 48%, transparent 72%)',
              animation: 'apGlowBreath 2600ms cubic-bezier(0.22, 1, 0.36, 1) 400ms both',
              pointerEvents: 'none',
            }}
          />

          {/* Center Architectural Mandala & Brass Compass */}
          <div style={{ position: 'relative', width: '240px', height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="240" height="240" viewBox="0 0 240 240" fill="none" style={{ overflow: 'visible' }}>
              {/* Outer circular degree ring */}
              <g className="ap-anim" style={{ transformOrigin: '120px 120px', animation: 'apRingTurn 1400ms cubic-bezier(0.22, 1, 0.36, 1) 100ms both' }}>
                <circle
                  cx="120"
                  cy="120"
                  r="104"
                  stroke="#7A182B"
                  strokeWidth="1.2"
                  strokeOpacity="0.32"
                  strokeDasharray="654"
                  style={{ '--ap-len': 654, opacity: 0, animation: 'apDraw 1350ms cubic-bezier(0.22, 1, 0.36, 1) 50ms both' }}
                />
                {ticks.map((i) => {
                  const major = i % 9 === 0;
                  const mid = i % 3 === 0;
                  const angle = i * 10;
                  const y1 = major ? 12 : mid ? 16 : 19;
                  const y2 = 24;
                  return (
                    <line
                      key={i}
                      x1="120"
                      y1={y1}
                      x2="120"
                      y2={y2}
                      stroke={major ? '#7A182B' : '#8A6D6F'}
                      strokeWidth={major ? 2.2 : mid ? 1.2 : 0.8}
                      strokeOpacity={major ? 1 : 0.45}
                      strokeLinecap="round"
                      transform={`rotate(${angle} 120 120)`}
                    />
                  );
                })}
                {/* Cardinal Direction Letters */}
                <text x="120" y="7" textAnchor="middle" fill="#7A182B" fontSize="10" fontWeight="700" fontFamily="'IBM Plex Mono', monospace" letterSpacing="1">N</text>
                <text x="234" y="123" textAnchor="middle" fill="#6E5458" fontSize="9" fontWeight="600" fontFamily="'IBM Plex Mono', monospace">E</text>
                <text x="120" y="238" textAnchor="middle" fill="#6E5458" fontSize="9" fontWeight="600" fontFamily="'IBM Plex Mono', monospace">S</text>
                <text x="2" y="123" textAnchor="start" fill="#6E5458" fontSize="9" fontWeight="600" fontFamily="'IBM Plex Mono', monospace">W</text>
              </g>

              {/* Outer Square Plot Frame */}
              <rect
                className="ap-anim"
                x="56"
                y="56"
                width="128"
                height="128"
                rx="3"
                stroke="#7A182B"
                strokeWidth="1.8"
                strokeDasharray="512"
                style={{ '--ap-len': 512, opacity: 0, animation: 'apDraw 1150ms cubic-bezier(0.22, 1, 0.36, 1) 250ms both' }}
              />

              {/* 3x3 Vastu Purusha Mandala Internal Grid */}
              <g stroke="#7A182B" strokeWidth="0.9" strokeOpacity="0.34" strokeDasharray="128">
                <line className="ap-anim" x1="98.6" y1="56" x2="98.6" y2="184" style={{ '--ap-len': 128, opacity: 0, animation: 'apDraw 850ms cubic-bezier(0.22, 1, 0.36, 1) 600ms both' }} />
                <line className="ap-anim" x1="141.3" y1="56" x2="141.3" y2="184" style={{ '--ap-len': 128, opacity: 0, animation: 'apDraw 850ms cubic-bezier(0.22, 1, 0.36, 1) 680ms both' }} />
                <line className="ap-anim" x1="56" y1="98.6" x2="184" y2="98.6" style={{ '--ap-len': 128, opacity: 0, animation: 'apDraw 850ms cubic-bezier(0.22, 1, 0.36, 1) 760ms both' }} />
                <line className="ap-anim" x1="56" y1="141.3" x2="184" y2="141.3" style={{ '--ap-len': 128, opacity: 0, animation: 'apDraw 850ms cubic-bezier(0.22, 1, 0.36, 1) 840ms both' }} />
              </g>

              {/* Rotated Inner Sacred Square */}
              <rect
                className="ap-anim"
                x="82"
                y="82"
                width="76"
                height="76"
                rx="2"
                transform="rotate(45 120 120)"
                stroke="#7A182B"
                strokeWidth="1.3"
                strokeOpacity="0.72"
                strokeDasharray="304"
                style={{ '--ap-len': 304, opacity: 0, animation: 'apDraw 1050ms cubic-bezier(0.22, 1, 0.36, 1) 820ms both' }}
              />

              {/* Architectural Centre Brahmasthan Circle */}
              <circle
                className="ap-anim"
                cx="120"
                cy="120"
                r="22"
                fill="#FBF7F0"
                stroke="#7A182B"
                strokeWidth="1.4"
                strokeDasharray="139"
                style={{ '--ap-len': 139, opacity: 0, animation: 'apDraw 900ms cubic-bezier(0.22, 1, 0.36, 1) 900ms both' }}
              />

              {/* Smoothly settling Brass Compass Needle */}
              <g className="ap-anim" style={{ transformOrigin: '120px 120px', animation: 'apCompassSettle 1900ms cubic-bezier(0.22, 1, 0.36, 1) 750ms both' }}>
                <path d="M120 68 L128.5 120 H111.5 Z" fill="#7A182B" />
                <path d="M120 172 L128.5 120 H111.5 Z" fill="#2E1016" opacity="0.82" />
                <circle cx="120" cy="120" r="6" fill="#FBF7F0" stroke="#7A182B" strokeWidth="2" />
                <circle cx="120" cy="120" r="2.2" fill="#7A182B" />
              </g>
            </svg>
          </div>

          {/* Original Title & Subtitle gliding smoothly in */}
          <div
            className="ap-anim"
            style={{
              marginTop: '28px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              animation: fontsReady ? 'apFadeRise 850ms cubic-bezier(0.22, 1, 0.36, 1) 650ms both' : 'none',
              opacity: fontsReady ? undefined : 0,
              minHeight: '92px',
              position: 'relative',
              zIndex: 2,
            }}
          >
            <h1
              style={{
                margin: 0,
                fontSize: '24px',
                fontWeight: '700',
                letterSpacing: '-0.3px',
                color: '#2E1016',
                fontFamily: "'Lora', 'Noto Sans Telugu', Georgia, serif",
                textAlign: 'center',
              }}
            >
              {isTe ? 'వాస్తు ప్లానర్ సిద్ధమౌతోంది' : 'Building Your Vastu Layout'}
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: '13.5px',
                color: '#6E5458',
                fontFamily: "'DM Sans', 'Noto Sans Telugu', system-ui, sans-serif",
                textAlign: 'center',
                padding: '0 24px',
                lineHeight: '20px',
              }}
            >
              {isTe
                ? 'మీ కోసం అత్యంత ఖచ్చితమైన స్థల నివేదికలను సిద్ధం చేస్తున్నాము...'
                : 'Setting up dimensions & Aya-Vyaya tables...'}
            </p>

            {/* Minimal hairline progress rule */}
            <div
              style={{
                marginTop: '14px',
                width: '148px',
                height: '2px',
                borderRadius: '2px',
                backgroundColor: 'rgba(122, 24, 43, 0.14)',
                overflow: 'hidden',
              }}
            >
              <div
                className="ap-anim"
                style={{
                  width: '100%',
                  height: '100%',
                  backgroundColor: '#7A182B',
                  transformOrigin: 'left center',
                  animation: 'apProgress 3100ms cubic-bezier(0.22, 1, 0.36, 1) 150ms both',
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    // Native mobile transition path (unchanged)
    // Ground floor heights: 70px -> translation 35px
    const groundFloorTranslateY = groundFloorScaleY.interpolate({
      inputRange: [0, 1],
      outputRange: [35, 0]
    });

    // First floor heights: 60px -> translation 30px
    const firstFloorTranslateY = firstFloorScaleY.interpolate({
      inputRange: [0, 1],
      outputRange: [30, 0]
    });

    // Roof drops down from -45px
    const mainRoofTranslateY = roofScaleY.interpolate({
      inputRange: [0, 1],
      outputRange: [-45, 0]
    });

    // Side roof wedge drops down from -25px
    const sideRoofTranslateY = roofScaleY.interpolate({
      inputRange: [0, 1],
      outputRange: [-25, 0]
    });

    const glowScale = glowOpacity.interpolate({
      inputRange: [0, 1],
      outputRange: [0.9, 1.1]
    });

    return (
      <Animated.View style={[styles.container, { backgroundColor: '#F2E9DA', opacity: screenFadeAnim }]}>
        <StatusBar barStyle="dark-content" />
        {/* Architectural Drafting Grid Backdrop */}
        {Platform.OS === 'web' && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'linear-gradient(to right, rgba(122, 24, 43,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(122, 24, 43,0.06) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
        )}
        <View style={styles.animationCentering}>
            <View style={styles.blueprintStageCard}>
            {/* Main House Building Canvas */}
            <View style={styles.houseCanvas}>
              {/* Glow Aura behind the house */}
              <Animated.View style={[
                styles.houseGlow,
                {
                  opacity: glowOpacity,
                  transform: [{ scale: glowScale }]
                }
              ]} />

              {/* Chimney structure on top roof */}
              <Animated.View style={[
                styles.houseChimney,
                {
                  opacity: roofScaleY,
                  transform: [{ translateY: mainRoofTranslateY }, { scale: detailsScale }]
                }
              ]} />

              {/* Main Top Pitch Roof */}
              <Animated.View style={[
                styles.mainTopRoof,
                {
                  opacity: roofScaleY,
                  transform: [{ translateY: mainRoofTranslateY }]
                }
              ]} />

              {/* Peak Vastu Compass Star on Top Roof */}
              <Animated.View style={[
                styles.roofStar,
                {
                  opacity: detailsScale,
                  transform: [{ scale: detailsScale }]
                }
              ]}>
                <Ionicons name="compass" size={18} color="#8B1E32" />
              </Animated.View>

              {/* Asymmetric First Floor Block */}
              <Animated.View style={[
                styles.firstFloorBlock,
                {
                  transform: [
                    { scaleY: firstFloorScaleY },
                    { translateY: firstFloorTranslateY }
                  ]
                }
              ]}>
                {/* First Floor Window */}
                <Animated.View style={[styles.firstFloorWindow, { transform: [{ scale: detailsScale }] }]}>
                  <View style={styles.windowPanesH} />
                  <View style={styles.windowPanesV} />
                </Animated.View>
              </Animated.View>

              {/* Modern Balcony Slab & Glass Railing */}
              <Animated.View style={[
                styles.balconySlab,
                {
                  transform: [{ scaleX: balconyScaleX }]
                }
              ]}>
                <Animated.View style={[
                  styles.balconyRailing,
                  {
                    opacity: detailsScale,
                    transform: [{ scaleY: detailsScale }]
                  }
                ]}>
                  <View style={styles.railingBar} />
                  <View style={styles.railingBar} />
                  <View style={styles.railingBar} />
                </Animated.View>
              </Animated.View>

              {/* Ground Floor Side Slanted Roof Wedge */}
              <Animated.View style={[
                styles.sideSlantedRoof,
                {
                  opacity: roofScaleY,
                  transform: [{ translateY: sideRoofTranslateY }]
                }
              ]} />

              {/* Ground Floor Block */}
              <Animated.View style={[
                styles.groundFloorBlock,
                {
                  transform: [
                    { scaleY: groundFloorScaleY },
                    { translateY: groundFloorTranslateY }
                  ]
                }
              ]}>
                <View style={styles.groundDetailsRow}>
                  <Animated.View style={[styles.groundWindow, { transform: [{ scale: detailsScale }] }]}>
                    <View style={styles.windowPanesH} />
                    <View style={styles.windowPanesV} />
                  </Animated.View>

                  <Animated.View style={[styles.archedDoubleDoor, { transform: [{ scale: detailsScale }] }]}>
                    <View style={styles.doorHandleLeft} />
                    <View style={styles.doorHandleRight} />
                  </Animated.View>
                </View>
              </Animated.View>

              {/* Landscaping Tree on Left Side */}
              <Animated.View style={[
                styles.landscapingTree,
                {
                  transform: [{ scale: treeScale }]
                }
              ]}>
                <View style={styles.treeTrunk} />
                <View style={styles.treeLeaves} />
              </Animated.View>

              {/* Ground Baseline */}
              <Animated.View style={[
                styles.houseFoundation,
                {
                  transform: [{ scaleX: lawnScaleX }]
                }
              ]} />
            </View>
          </View>

          {/* Calibrating Texts */}
          <Animated.View style={{ opacity: textFadeAnim, alignItems: 'center', marginTop: 28, gap: 6 }}>
            <Text style={[styles.animTitle, { color: '#7A182B' }]}>
              {isTe ? "వాస్తు ప్లానర్ సిద్ధమౌతోంది" : "Building Your Vastu Layout"}
            </Text>
            <Text style={[styles.animSubtitle, { color: '#52606D' }]}>
              {isTe 
                ? "మీ కోసం అత్యంత ఖచ్చితమైన స్థల నివేదికలను సిద్ధం చేస్తున్నాము..." 
                : "Setting up dimensions & Aya-Vyaya tables..."}
            </Text>
          </Animated.View>
        </View>
      </Animated.View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: 'rgba(7, 2, 98, 0.4)' }]}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={[
        styles.safeArea, 
        isTabletOrDesktop && styles.desktopWrapper
      ]}>
        <View style={[
          styles.modalBox, 
          { backgroundColor: theme.colors.surface },
          theme.elevation.soft
        ]}>
          
          {/* Header with Language Selector & Skip */}
          <View style={styles.header}>
            <View style={styles.langToggleContainer}>
              <TouchableOpacity 
                style={[styles.langBtn, language === 'en' && { backgroundColor: theme.colors.primaryLight }]}
                onPress={() => setLanguage('en')}
              >
                <Text style={[styles.langText, language === 'en' && { color: theme.colors.primary, fontWeight: '700' }]}>EN</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.langBtn, language === 'te' && { backgroundColor: theme.colors.primaryLight }]}
                onPress={() => setLanguage('te')}
              >
                <Text style={[styles.langText, language === 'te' && { color: theme.colors.primary, fontWeight: '700' }]}>తెలుగు</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.skipBtn} onPress={startTransition}>
              <Text style={[styles.skipText, { color: theme.colors.textSecondary }]}>
                {isTe ? "దాటవేయి" : "Skip"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Main Visual Display */}
          <View style={styles.visualArea}>
            {renderVisualMockup(currentData.type)}
          </View>

          {/* Texts (Title & Subtitle) */}
          <View style={styles.textContainer}>
            <Text style={[styles.slideTitle, { color: theme.colors.text }]}>
              {isTe ? currentData.titleTe : currentData.titleEn}
            </Text>
            <Text style={[styles.slideDesc, { color: theme.colors.textSecondary }]}>
              {isTe ? currentData.descTe : currentData.descEn}
            </Text>
          </View>

          {/* Footer controls: Back, Dot Indicators, Next */}
          <View style={styles.footer}>
            {/* Back Button */}
            <View style={styles.footerBtnWrapper}>
              {currentSlide > 0 && (
                <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
                  <Ionicons name="arrow-back" size={20} color={theme.colors.textSecondary} />
                  <Text style={[styles.backBtnText, { color: theme.colors.textSecondary }]}>
                    {isTe ? "వెనుకకు" : "Back"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Pagination Indicators */}
            <View style={styles.dotsContainer}>
              {slides.map((_, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={[
                    styles.dot, 
                    { backgroundColor: theme.colors.border },
                    currentSlide === index && [styles.activeDot, { backgroundColor: theme.colors.primary }]
                  ]}
                  onPress={() => setCurrentSlide(index)}
                />
              ))}
            </View>

            {/* Next / Get Started Button */}
            <View style={styles.footerBtnWrapper}>
              <TouchableOpacity 
                style={[
                  styles.nextBtn, 
                  { backgroundColor: theme.colors.primary },
                  currentSlide === slides.length - 1 && { backgroundColor: theme.colors.success }
                ]}
                onPress={handleNext}
              >
                <Text style={styles.nextBtnText}>
                  {currentSlide === slides.length - 1 
                    ? (isTe ? "ప్రారంభించండి" : "Get Started") 
                    : (isTe ? "తరువాత" : "Next")}
                </Text>
                <Ionicons 
                  name={currentSlide === slides.length - 1 ? "rocket-outline" : "arrow-forward"} 
                  size={16} 
                  color="#FFF" 
                />
              </TouchableOpacity>
            </View>
          </View>
          
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 99999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  desktopWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBox: {
    flex: 1,
    width: '100%',
    height: '100%',
    borderRadius: 0,
    paddingVertical: 16,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    ...Platform.select({
      web: {
        maxWidth: 480,
        maxHeight: 740,
        borderRadius: 24,
        overflow: 'hidden',
      },
      default: {
        borderRadius: 0,
      }
    })
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: Platform.OS === 'ios' ? 0 : 10,
  },
  langToggleContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    backgroundColor: '#F9FAFB',
  },
  langBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  langText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  visualArea: {
    flex: 1.2,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 16,
  },
  mockupContainer: {
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  gridOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0.1,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#000',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#000',
  },
  blueprintFrame: {
    width: 170,
    height: 150,
    borderWidth: 2.5,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    position: 'relative',
  },
  blueprintRoom: {
    position: 'absolute',
    borderWidth: 1.5,
    borderRadius: 4,
    backgroundColor: 'rgba(7, 2, 98, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderStyle: 'dashed',
  },
  blueprintText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#7A182B',
    opacity: 0.8,
  },
  floatingScale: {
    position: 'absolute',
    bottom: 25,
    right: 25,
    backgroundColor: '#EBDCC3',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  scaleText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#7A182B',
  },
  mandalaOuter: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  mandalaInner: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  compassNeedleContainer: {
    width: 12,
    height: 110,
    justifyContent: 'space-between',
    alignItems: 'center',
    transform: [{ rotate: '45deg' }],
  },
  needleNorth: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderLeftColor: 'transparent',
    borderRightWidth: 6,
    borderRightColor: 'transparent',
    borderBottomWidth: 55,
  },
  needleSouth: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderLeftColor: 'transparent',
    borderRightWidth: 6,
    borderRightColor: 'transparent',
    borderTopWidth: 55,
  },
  dirText: {
    position: 'absolute',
    fontSize: 12,
    fontWeight: '800',
  },
  dirN: { top: 6 },
  dirE: { right: 8 },
  dirS: { bottom: 6 },
  dirW: { left: 8 },
  floatingBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFF',
  },
  documentCard: {
    width: 140,
    height: 170,
    backgroundColor: '#FFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  docHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  docTitle: {
    fontSize: 8,
    color: '#FFF',
    fontWeight: '600',
  },
  docContent: {
    padding: 10,
    gap: 6,
  },
  docLine: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
  },
  docTable: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderRadius: 4,
    padding: 4,
    gap: 4,
  },
  tableRow: {
    height: 6,
    borderBottomWidth: 1,
  },
  downloadCircle: {
    position: 'absolute',
    bottom: 20,
    right: 30,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 5,
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 12,
    marginVertical: 12,
  },
  slideTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 26,
  },
  slideDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 6,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  footerBtnWrapper: {
    width: 105,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  activeDot: {
    width: 18,
    borderRadius: 4,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  nextBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  animationCentering: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  blueprintStageCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5C3AA',
    borderRadius: 16,
    paddingHorizontal: 28,
    paddingTop: 16,
    paddingBottom: 24,
    alignItems: 'center',
    boxShadow: '0 18px 45px rgba(62, 15, 26, 0.08)',
  },
  stageCornerLabel: {
    width: 240,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E3D9',
  },
  stageMonoLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: '#8B1E32',
    ...Platform.select({
      web: { fontFamily: "'IBM Plex Mono', 'Noto Sans Telugu', monospace" },
    }),
  },
  houseCanvas: {
    width: 240,
    height: 220,
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
  },
  houseGlow: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(139, 30, 50, 0.09)',
    bottom: 8,
  },
  houseChimney: {
    width: 14,
    height: 26,
    borderWidth: 2,
    borderColor: '#7A182B',
    backgroundColor: '#8B1E32',
    position: 'absolute',
    bottom: 148,
    left: 52,
  },
  mainTopRoof: {
    width: 0,
    height: 0,
    borderLeftWidth: 54,
    borderRightWidth: 54,
    borderBottomWidth: 32,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#7A182B',
    position: 'absolute',
    bottom: 135,
    left: 40,
  },
  roofStar: {
    position: 'absolute',
    bottom: 168,
    left: 85,
    zIndex: 10,
  },
  firstFloorBlock: {
    width: 90,
    height: 60,
    borderWidth: 3,
    borderColor: '#7A182B',
    borderBottomWidth: 0,
    backgroundColor: '#E6D9C3',
    position: 'absolute',
    bottom: 75,
    left: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  firstFloorWindow: {
    width: 28,
    height: 28,
    borderWidth: 2,
    borderColor: '#7A182B',
    backgroundColor: '#FFFFFF',
    borderRadius: 3,
    position: 'relative',
  },
  windowPanesH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '48%',
    height: 1.8,
    backgroundColor: '#7A182B',
  },
  windowPanesV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '48%',
    width: 1.8,
    backgroundColor: '#7A182B',
  },
  balconySlab: {
    width: 55,
    height: 6,
    backgroundColor: '#8B1E32',
    borderWidth: 2,
    borderColor: '#7A182B',
    position: 'absolute',
    bottom: 75,
    left: 30,
    zIndex: 10,
  },
  balconyRailing: {
    width: 48,
    height: 16,
    borderLeftWidth: 1.8,
    borderRightWidth: 1.8,
    borderTopWidth: 1.8,
    borderColor: '#7A182B',
    position: 'absolute',
    bottom: 6,
    left: 3,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 2,
  },
  railingBar: {
    width: 1.5,
    height: '100%',
    backgroundColor: '#7A182B',
  },
  sideSlantedRoof: {
    width: 0,
    height: 0,
    borderLeftWidth: 40,
    borderRightWidth: 0,
    borderBottomWidth: 18,
    borderLeftColor: 'transparent',
    borderBottomColor: '#7A182B',
    position: 'absolute',
    bottom: 75,
    right: 15,
  },
  groundFloorBlock: {
    width: 140,
    height: 70,
    borderWidth: 3,
    borderColor: '#7A182B',
    borderBottomWidth: 0,
    backgroundColor: '#F2E9DA',
    position: 'absolute',
    bottom: 5,
    right: 15,
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
  },
  groundDetailsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  groundWindow: {
    width: 32,
    height: 32,
    borderWidth: 2,
    borderColor: '#7A182B',
    backgroundColor: '#FFFFFF',
    borderRadius: 3,
    marginBottom: 12,
    position: 'relative',
  },
  archedDoubleDoor: {
    width: 36,
    height: 46,
    borderWidth: 2,
    borderColor: '#7A182B',
    backgroundColor: '#8B1E32',
    borderBottomWidth: 0,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  doorHandleLeft: {
    width: 2,
    height: 8,
    backgroundColor: '#7A182B',
    alignSelf: 'center',
    marginRight: 1,
  },
  doorHandleRight: {
    width: 2,
    height: 8,
    backgroundColor: '#7A182B',
    alignSelf: 'center',
    marginLeft: 1,
  },
  landscapingTree: {
    position: 'absolute',
    bottom: 5,
    left: 10,
    width: 30,
    height: 50,
    alignItems: 'center',
    zIndex: 5,
  },
  treeTrunk: {
    width: 3.5,
    height: 24,
    backgroundColor: '#7A182B',
  },
  treeLeaves: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2.5,
    borderColor: '#7A182B',
    backgroundColor: '#3B6E5C',
    position: 'absolute',
    top: 0,
  },
  houseFoundation: {
    width: 210,
    height: 4,
    backgroundColor: '#7A182B',
    borderRadius: 2,
    position: 'absolute',
    bottom: 0,
  },
  animTitle: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
    ...Platform.select({
      web: { fontFamily: "'Plus Jakarta Sans', 'Noto Sans Telugu', sans-serif" },
    }),
  },
  animSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 20,
    ...Platform.select({
      web: { fontFamily: "'Inter', 'Noto Sans Telugu', sans-serif" },
    }),
  }
});
