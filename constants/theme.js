export const lightTheme = {
  colors: {
    background: "#F3EDE2", // Warm beige
    surface: "#FBF8F2", // Cream card
    primary: "#1F3D2B", // Deep forest green
    primaryDark: "#142A1D",
    primaryLight: "#E4EBDF", // Pale sage
    accent: "#C8A24A", // Muted brass
    text: "#1E2A22",
    textSecondary: "#5F6A5E",
    border: "#E2D7C3",
    divider: "#EAE2D3",
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#EF4444",
  },
  spacing: {
    grid: 8,
    gap: 16,
    padding: 24,
    cardGap: 24,
    sectionGap: 32,
    margin: 32,
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    input: 8,
    button: 8,
    card: 12,
    header: 0,
    badge: 100,
  },
  typography: {
    h1: { fontSize: 24, fontWeight: "700", color: "#1E2A22", fontFamily: "System" },
    h2: { fontSize: 20, fontWeight: "600", color: "#1E2A22", fontFamily: "System" },
    h3: { fontSize: 16, fontWeight: "600", color: "#1E2A22", fontFamily: "System" },
    body: { fontSize: 14, fontWeight: "500", color: "#1E2A22", fontFamily: "System" },
    caption: { fontSize: 12, fontWeight: "400", color: "#5F6A5E", fontFamily: "System" },
  },
  elevation: {
    soft: {
      shadowColor: "#000000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 2,
    }
  }
};

export const darkTheme = {
  colors: {
    background: "#000000", // Pure Black
    surface: "#121212", // Pure dark card
    primary: "#1a1a1a", // Dark charcoal primary
    primaryDark: "#0A0A0A",
    primaryLight: "#1F1F1F",
    accent: "#FBBF24", // Same gold accent
    text: "#F9FAFB", // High contrast white text
    textSecondary: "#9CA3AF", // Soft light gray
    border: "#2D2D2D",
    divider: "#1E1E1E",
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#EF4444",
  },
  spacing: lightTheme.spacing,
  radius: lightTheme.radius,
  typography: {
    h1: { fontSize: 24, fontWeight: "700", color: "#F9FAFB", fontFamily: "System" },
    h2: { fontSize: 20, fontWeight: "600", color: "#F9FAFB", fontFamily: "System" },
    h3: { fontSize: 16, fontWeight: "600", color: "#F9FAFB", fontFamily: "System" },
    body: { fontSize: 14, fontWeight: "500", color: "#F9FAFB", fontFamily: "System" },
    caption: { fontSize: 12, fontWeight: "400", color: "#9CA3AF", fontFamily: "System" },
  },
  elevation: {
    soft: {
      shadowColor: "#000000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 2,
    }
  }
};

export const crimsonTheme = {
  colors: {
    background: "#FAF5F5", // Soft rose-white light background
    surface: "#FFFFFF",
    primary: "#990000", // Crimson Red primary color
    primaryDark: "#7A0000",
    primaryLight: "#FFEAEA",
    accent: "#FBBF24", // Same gold accent
    text: "#2D1818",
    textSecondary: "#7A6666",
    border: "#F3E4E4",
    divider: "#FAF0F0",
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#EF4444",
  },
  spacing: lightTheme.spacing,
  radius: lightTheme.radius,
  typography: {
    h1: { fontSize: 24, fontWeight: "700", color: "#2D1818", fontFamily: "System" },
    h2: { fontSize: 20, fontWeight: "600", color: "#2D1818", fontFamily: "System" },
    h3: { fontSize: 16, fontWeight: "600", color: "#2D1818", fontFamily: "System" },
    body: { fontSize: 14, fontWeight: "500", color: "#2D1818", fontFamily: "System" },
    caption: { fontSize: 12, fontWeight: "400", color: "#7A6666", fontFamily: "System" },
  },
  elevation: lightTheme.elevation
};

// Legacy fallback export to avoid import syntax crashes in existing files
export const theme = lightTheme;
