import React, { useState } from 'react';
import { darkTheme, fontFamilies } from '../constants/theme';
import VastuLogo from './VastuLogo';

export default function VastuFooter({ language, theme: propTheme, activeTheme, style }) {
  const isTe = language === 'te';
  const [email, setEmail] = useState('');

  const currentTheme = propTheme || darkTheme;
  const c = currentTheme.colors;
  const isDark =
    activeTheme === 'dark' ||
    activeTheme === 'crimson' ||
    currentTheme.name === 'dark' ||
    currentTheme.name === 'crimson' ||
    c.background === '#3E0F1A';

  // Signature rounded-top contrasting sheet (inspired by user reference, tailored to Maroon & Beige)
  // Dark maroon page -> warm beige footer sheet; Light beige page -> deep maroon footer sheet
  const sheetBg = isDark ? '#F2E9DA' : '#4F1522';
  const ink = isDark ? '#2E1016' : '#F8F2E8';
  const muted = isDark ? '#664B4F' : '#D5C2B4';
  const accent = isDark ? '#7A182B' : '#EBDCC3';
  const divider = isDark ? 'rgba(122, 24, 43, 0.18)' : 'rgba(235, 220, 195, 0.20)';
  const inputBg = isDark ? '#FBF7F0' : '#3A0E18';
  const inputBorder = isDark ? '#D5C3AA' : '#732535';
  const btnBg = isDark ? '#7A182B' : '#EBDCC3';
  const btnInk = isDark ? '#FBF7F0' : '#3E0F1A';
  const strokeColor = isDark ? 'rgba(122, 24, 43, 0.22)' : 'rgba(235, 220, 195, 0.22)';

  const handleSubscribe = () => {
    if (email.trim()) {
      alert(isTe ? `చందా విజయవంతమైంది: ${email}` : `Successfully subscribed: ${email}`);
      setEmail('');
    }
  };

  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024);
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1080;
  const marginTop = style && style.marginTop !== undefined ? `${style.marginTop}px` : '0px';

  const socialIconStyle = {
    color: muted,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'color 180ms ease, transform 180ms ease',
    textDecoration: 'none',
  };

  const handleIconOver = (e) => {
    e.currentTarget.style.color = accent;
    e.currentTarget.style.transform = 'translateY(-1px)';
  };
  const handleIconOut = (e) => {
    e.currentTarget.style.color = muted;
    e.currentTarget.style.transform = 'translateY(0)';
  };

  return (
    <div
      style={{
        width: '100%',
        alignSelf: 'stretch',
        margin: 0,
        marginTop,
        paddingTop: isMobile ? '28px' : '44px',
        paddingLeft: 0,
        paddingRight: 0,
        boxSizing: 'border-box',
        backgroundColor: 'transparent',
      }}
    >
      <footer
        style={{
          width: '100%',
          boxSizing: 'border-box',
          backgroundColor: sheetBg,
          color: ink,
          borderTopLeftRadius: isMobile ? '22px' : '32px',
          borderTopRightRadius: isMobile ? '22px' : '32px',
          borderTop: `1px solid ${divider}`,
          overflow: 'hidden',
          paddingTop: isMobile ? '36px' : '56px',
          paddingLeft: isMobile ? '20px' : isTablet ? '36px' : '64px',
          paddingRight: isMobile ? '20px' : isTablet ? '36px' : '64px',
          fontFamily: fontFamilies.body,
        }}
      >
        {/* Main Upper Split Grid */}
        <div
          style={{
            maxWidth: '1320px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr' : '1.15fr 1.35fr',
            gap: isMobile ? '32px' : '48px',
            alignItems: 'start',
          }}
        >
          {/* Left Half: Original Brand Logo, Name, Description & Social Row */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#6B7785',
                  border: `1px solid ${divider}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <VastuLogo size={26} />
              </div>
              <span
                style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: ink,
                  fontFamily: fontFamilies.heading,
                  letterSpacing: '-0.3px',
                }}
              >
                {isTe ? 'వాస్తు సర్వస్వం' : 'Vastu Sarvaswam'}
              </span>
            </div>

            <p
              style={{
                fontSize: '14px',
                lineHeight: '22px',
                color: muted,
                margin: 0,
                maxWidth: '390px',
              }}
            >
              {isTe
                ? 'వాస్తు సర్వస్వం అనేది వేద వాస్తు శాస్త్ర మరియు ఆయ-వ్యయ గణనలతో కూడిన ఉచిత మరియు స్వయం చాలిత లేఅవుట్ ప్లానర్.'
                : 'Vastu Sarvaswam is a free and open-source Vastu Auto-Layout system with Vedic Aya calculations and optimal plotting.'}
            </p>

            {/* Social Icons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginTop: '4px' }}>
              {/* X */}
              <a href="#" aria-label="X" style={socialIconStyle} onMouseOver={handleIconOver} onMouseOut={handleIconOut}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
                </svg>
              </a>
              {/* GitHub */}
              <a href="#" aria-label="GitHub" style={socialIconStyle} onMouseOver={handleIconOver} onMouseOut={handleIconOut}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                  <path d="M9 18c-4.51 2-5-2-7-2" />
                </svg>
              </a>
              {/* LinkedIn */}
              <a href="#" aria-label="LinkedIn" style={socialIconStyle} onMouseOver={handleIconOver} onMouseOut={handleIconOut}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect width="4" height="12" x="2" y="9" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
              {/* YouTube */}
              <a href="#" aria-label="YouTube" style={socialIconStyle} onMouseOver={handleIconOver} onMouseOut={handleIconOut}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3z" />
                </svg>
              </a>
              {/* Instagram */}
              <a href="#" aria-label="Instagram" style={socialIconStyle} onMouseOver={handleIconOver} onMouseOut={handleIconOut}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
            </div>
          </div>

          {/* Right Half: 3 Clean Balanced Columns (Company · Legal · Newsletter) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr 1fr' : '0.8fr 0.8fr 1.4fr',
              gap: isMobile ? '28px 20px' : '32px',
              alignItems: 'start',
            }}
          >
            {/* Company */}
            <div>
              <h3
                style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: ink,
                  fontFamily: fontFamilies.body,
                  margin: '0 0 14px 0',
                  letterSpacing: '0.2px',
                }}
              >
                {isTe ? 'కంపెనీ' : 'Company'}
              </h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {['About us', 'Careers', 'Contact us', 'Privacy policy'].map((link, idx) => {
                  const labelTe = ['మా గురించి', 'ఉద్యోగాలు', 'సంప్రదించండి', 'గోప్యతా విధానం'][idx];
                  return (
                    <li key={idx}>
                      <a
                        href="#"
                        style={{
                          fontSize: '13.5px',
                          color: muted,
                          textDecoration: 'none',
                          transition: 'color 160ms ease',
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.color = accent)}
                        onMouseOut={(e) => (e.currentTarget.style.color = muted)}
                      >
                        {isTe ? labelTe : link}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h3
                style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: ink,
                  fontFamily: fontFamilies.body,
                  margin: '0 0 14px 0',
                  letterSpacing: '0.2px',
                }}
              >
                {isTe ? 'నిబంధనలు' : 'Legal'}
              </h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {['Privacy Policy', 'Terms of Service', 'Cookie Policy'].map((link, idx) => {
                  const labelTe = ['గోప్యతా పాలసీ', 'నిబంధనలు', 'కుకీ పాలసీ'][idx];
                  return (
                    <li key={idx}>
                      <a
                        href="#"
                        style={{
                          fontSize: '13.5px',
                          color: muted,
                          textDecoration: 'none',
                          transition: 'color 160ms ease',
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.color = accent)}
                        onMouseOut={(e) => (e.currentTarget.style.color = muted)}
                      >
                        {isTe ? labelTe : link}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Newsletter */}
            <div style={{ gridColumn: isMobile ? '1 / -1' : 'auto' }}>
              <h3
                style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: ink,
                  fontFamily: fontFamilies.body,
                  margin: '0 0 10px 0',
                  letterSpacing: '0.2px',
                }}
              >
                {isTe ? 'వార్తాలేఖకు చందా' : 'Subscribe to our newsletter'}
              </h3>
              <p
                style={{
                  fontSize: '13px',
                  lineHeight: '19px',
                  color: muted,
                  margin: '0 0 14px 0',
                }}
              >
                {isTe
                  ? 'తాజా వార్తలు, వాస్తు చిట్కాలు మరియు లేఅవుట్ వనరులు ప్రతి వారం మీ ఇన్‌బాక్స్‌కు పొందండి.'
                  : 'The latest news, Vastu tips, and layout resources, sent to your inbox weekly.'}
              </p>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="email"
                  placeholder={isTe ? 'ఈమెయిల్ నమోదు చేయండి' : 'Enter your email'}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: '40px',
                    padding: '0 13px',
                    borderRadius: '8px',
                    border: `1px solid ${inputBorder}`,
                    outline: 'none',
                    fontSize: '13px',
                    color: ink,
                    backgroundColor: inputBg,
                    fontFamily: fontFamilies.body,
                    boxSizing: 'border-box',
                  }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button
                  style={{
                    height: '40px',
                    padding: '0 16px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: btnBg,
                    color: btnInk,
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    fontFamily: fontFamilies.body,
                    whiteSpace: 'nowrap',
                    transition: 'opacity 160ms ease',
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.opacity = '0.88')}
                  onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
                  onClick={handleSubscribe}
                >
                  {isTe ? 'చందా' : 'Subscribe'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Hairline Copyright Row */}
        <div
          style={{
            maxWidth: '1320px',
            margin: isMobile ? '32px auto 0' : '48px auto 0',
            paddingTop: '16px',
            paddingBottom: '10px',
            borderTop: `1px solid ${divider}`,
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: isMobile ? 'flex-start' : 'center',
            gap: '6px',
          }}
        >
          <p style={{ margin: 0, fontSize: '12.5px', color: muted, fontFamily: fontFamilies.body }}>
            {isTe ? 'కాపీరైట్ 2026 © వాస్తు సర్వస్వం.' : 'Copyright 2026 © Vastu Sarvaswam.'}
          </p>
          <p style={{ margin: 0, fontSize: '12.5px', color: muted, fontFamily: fontFamilies.body }}>
            {isTe ? 'అన్ని హక్కులు రిజర్వ్ చేయబడ్డాయి.' : 'All Rights Reserved.'}
          </p>
        </div>

        {/* Signature Oversized Outlined Brand Wordmark */}
        <div
          aria-hidden="true"
          style={{
            position: 'relative',
            maxWidth: '1320px',
            margin: '10px auto 0',
            userSelect: 'none',
            pointerEvents: 'none',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              textAlign: 'center',
              fontFamily: "'Outfit', 'DM Sans', 'Noto Sans Telugu', system-ui, sans-serif",
              fontWeight: 800,
              fontSize: isMobile ? 'clamp(2.1rem, 10.5vw, 3.6rem)' : 'clamp(3rem, 8.8vw, 8.2rem)',
              lineHeight: 0.9,
              letterSpacing: '-0.035em',
              color: 'transparent',
              WebkitTextStroke: `1.5px ${strokeColor}`,
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              marginBottom: isMobile ? '-6px' : '-12px',
            }}
          >
            {isTe ? 'వాస్తు సర్వస్వం' : 'Vastu Sarvaswam'}
          </div>
        </div>
      </footer>
    </div>
  );
}
