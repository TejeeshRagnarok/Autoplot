# Vastu Sarvaswam — Autoplot

A bilingual (**English & Telugu**) architectural **Vastu Shastra auto-layout planner** built with Expo, React Native Web, and Three.js. Enter plot dimensions, facing direction, owner birth details, and room requirements to generate Vastu-aligned 2D floor plans, interactive 3D previews, Vedic Aya–Vyaya compliance analyses, reference tables, and print-ready A4 PDF reports — 100% client-side with zero backend required.

---

## Features

- **Landing Experience & Interactive 3D Hero**
  - Smooth SVG blueprint & compass startup intro matched to the Beige & Maroon architectural palette.
  - Scroll-morphing header bar that transitions smoothly from a full-width top bar into a translucent rounded pill on scroll.
  - Interactive **3D Vastu House (`Three.js`)** with a **3D View ↔ 2D Blueprint** toggle, accurate per-room hover tooltips, cardinal compass indicators, and energy-flow visualization.
  - Ambient left-side **3D Floating Villa** exploded architectural backdrop (`HeroBackdrop3D.web.js`) with automatic offscreen `IntersectionObserver` pausing.
  - Upgraded Auto-Layout visual console, 3D coverflow workflow carousel, FAQ accordion, newsletter card, and a full-width rounded-top contrasting **Maroon & Beige** footer featuring an outlined `Outfit` display wordmark.
- **Bilingual Support (English & తెలుగు)**
  - Instant header language switcher (`EN / తె`) across all redesigned modules.
  - Typography pairs **`Lora`** (headings), **`DM Sans`** (body/UI), **`IBM Plex Mono`** (dimensions & numeric tables with `tabular-nums`), **`Outfit`** (footer display wordmark), and **`Noto Sans Telugu`** fallback across every text stack.
- **Auth UI (Client-Side Preview)**
  - Split-panel **Sign In / Sign Up** experience with a 2D-to-3D isometric architectural drafting animation (`LoginBlueprintPanel.web.js`) and GPU-composited slide/cross-fade transitions on desktop and mobile web.
- **Input Details & Live 2D/3D Site Preview**
  - Numbered drafting sheets covering owner/astrological details, site geometry, facing/road/door directions, setbacks, utilities (stairs, sump, bore, septic, BT), and custom room lists.
  - Sticky live **Site Preview Panel** (`SitePreviewPanel.web.js` + `SitePreview3D.web.js`) featuring a real walled **Three.js 3D maquette** with drag-orbit, play/pause auto-orbit toggle, rotation slider, and smooth-morphing 2D schematic view.
- **Vastu Core Analysis Dashboard**
  - Animated SVG Vastu harmony ring, KPI summary strip, Tara Balam astrology card, Name Varga & Yoni card, setback compliance bars, and responsive room-by-room Aya/Vyaya balance cards with compliant alternative dimensions.
- **2D Plan & Full CAD Layout Editor**
  - Interactive 2D architectural floor plan generator and multi-floor CAD layout editor supporting walls, thickness controls, doors/windows, staircases, trim/extend/offset/mirror/rotate/scale commands, undo/redo history, SVG/PDF export, and local persistence (`localStorage`).
- **Master Reference Tables & Charts**
  - Centered, searchable-layout reference library covering **27 Nakshatras**, **8 Telugu Varga Padam**, **32 Padas**, and **5 Panchabhoota** elements.
- **Print-Ready A4 PDF Reports**
  - Multi-page A4 sheet studio (`01 Profile`, `02 Plan`, `03 Matrix`, `04 Notes`, `All`) with strict A4 framing, centered tables, client summary strips, print view, and direct PDF download.

---

## Visual Design

- **Primary Palette:** Warm Architectural **Beige** (`#F2E9DA` canvas, `#FBF7F0` cards, `#E6D9C3` recessed controls)
- **Secondary Palette:** Classic Deep **Maroon** (`#7A182B` / `#8B1E32` accents & controls, `#4F1522` rounded-top footer sheet)
- **Design Approach:** Flat, matte, calm drafting aesthetic with continuous `42px` / `36px` blueprint grids and zero neon glows.
- **Performance:** `devicePixelRatio` capped on WebGL scenes, scroll-pause & `IntersectionObserver` pausing for 3D and ambient CSS animations, cached bounding rects in `TiltCard`, lightweight header blur only while scrolled, GPU-composited transitions, and full `prefers-reduced-motion` support.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Expo](https://expo.dev/) `~57.0.26` |
| UI Runtime | React `19.2.3`, React Native `0.86.3`, React Native Web `^0.21.0` |
| 3D Graphics | [Three.js](https://threejs.org/) `^0.187.0` |
| Icons | `@expo/vector-icons` (Ionicons) |
| Utilities | `qrcode` `^1.5.4` |
| Testing | Node.js built-in test runner (`node --test`) |
| Persistence | Browser `window.localStorage` (no backend required) |

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (LTS recommended)
- **npm** 10+

### Installation

```bash
git clone https://github.com/TejeeshRagnarok/Autoplot.git
cd Autoplot
npm install
```

### Run Locally

```bash
# Start web dev server (default: http://localhost:8081)
npm run web

# Or specify port explicitly
npx expo start --web --port 8081

# Native targets
npm start          # Expo Dev Menu / QR
npm run android    # Android emulator/device
npm run ios        # iOS simulator/device
```

> **Note:** On local web development, Expo injects a tiny dev-only Fast Refresh lightning badge (`__expo_fast_refresh`). `App.js` hides it automatically in dev mode; it is never included in production builds.

---

## Testing

Run the automated CAD & geometry test suite:

```bash
npm test
```

> Current baseline: **352 / 353 passing** (1 pre-existing geometry assertion in `tests/roomResize.test.mjs`).

---

## Project Structure

```text
Autoplot/
├── App.js                              # Root state, font loading, routing, tab transitions
├── index.js                            # Expo entry point
├── package.json                        # Scripts & dependencies
├── constants/
│   ├── theme.js                        # Shared Beige & Maroon tokens + font stacks
│   └── vastuData.js                    # Vedic Vastu rules, Nakshatra, Varga, 32 Padas, Panchabhoota data
├── components/
│   ├── VastuHeader.js                  # Scroll-morphing header & EN/TE toggle
│   ├── VastuFooter.web.js              # Rounded-top contrasting Maroon/Beige footer + outlined wordmark
│   ├── VastuLogo.js                    # Brand diamond SVG mark
│   ├── OnboardingSlides.js             # Web SVG blueprint/compass intro + native onboarding slides
│   ├── LandingPage.web.js              # Home page with hero, services, FAQ, newsletter, continuous grid
│   ├── HeroBackdrop3D.web.js           # Ambient 3D floating villa backdrop (offscreen-paused)
│   ├── SmartLayoutSection.js           # Animated auto-layout console & compass
│   ├── PeopleCarousel.js               # 3D perspective autoplay workflow deck
│   ├── NewsletterVisual.web.js         # 3D parallax blueprint card & cursor compass
│   ├── LoginScreen.js                  # Split Sign In / Sign Up with smooth GPU transitions
│   ├── LoginBlueprintPanel.web.js      # 2D-to-3D isometric architectural drafting animation
│   ├── InputModule.js                  # Numbered site/room input sheets + sticky preview layout
│   ├── SitePreviewPanel.web.js         # Live 2D SVG & 3D control panel
│   ├── SitePreview3D.web.js            # Interactive Three.js walled site maquette
│   ├── CoreEngine.js                   # Vastu harmony score, Tara Balam, Varga & room cards
│   ├── MasterTables.js                 # Centered Nakshatras, Varga, 32 Padas & Panchabhoota tables
│   ├── ReportsPDF.js                   # Print-ready 4-page A4 PDF preview & export studio
│   ├── Canvas2D.js                     # 2D architectural floor plan renderer
│   ├── three/
│   │   ├── VastuHouse3D.web.js         # Interactive hero 3D house & 2D blueprint toggle
│   │   ├── FloatingObject3D.web.js     # Service card 3D objects
│   │   └── TiltCard.web.js             # Cached-rect rAF 3D tilt wrapper
│   └── editor/                         # CAD layout editor, geometry engine, floors, storage & exporters
├── assets/                             # Icons, splash, and editorial photography
└── tests/                              # Node unit tests for CAD commands, geometry, walls & PDF export
```

---

## Deployment

Autoplot is a pure frontend Expo Web app and deploys directly to **Vercel** (or any static host):

```bash
npx expo export -p web
```

Deploy the generated `dist/` folder (no backend environment variables or database setup required).

---

## License

See [LICENSE](./LICENSE) for details.
