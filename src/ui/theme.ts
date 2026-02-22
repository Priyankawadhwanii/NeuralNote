export const Theme = {
    colors: {
        primary: '#7C4DFF',
        primaryDark: '#4527A0',
        primaryLight: '#B39DDB',
        secondary: '#00BCD4',
        secondaryDark: '#006064',
        background: '#0D0D1A',
        surface: '#1A1A30',
        surfaceVariant: '#252545',
        textPrimary: '#E8E8FF',
        textSecondary: '#B0B0D0',
        error: '#CF6679',
        success: '#00E676'
    },
    typography: {
        h1: { fontSize: 32, fontWeight: '700' as const, color: '#E8E8FF' },
        h2: { fontSize: 24, fontWeight: '600' as const, color: '#E8E8FF' },
        h3: { fontSize: 20, fontWeight: '600' as const, color: '#E8E8FF' },
        body: { fontSize: 16, fontWeight: '400' as const, color: '#E8E8FF', lineHeight: 24 },
        caption: { fontSize: 12, fontWeight: '400' as const, color: '#B0B0D0' },
    },
    spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32,
    },
    radius: {
        sm: 8,
        md: 12,
        lg: 16,
        pill: 9999,
    }
};
