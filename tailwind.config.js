/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Manrope"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Warmes Graphit (Hausstil "Machined Graphite", warmer Unterton).
        // Je höher die Ebene, desto heller: 950 Grund → 700 erhabene Fläche.
        grund: { 950: '#0d0c0b', 900: '#131210', 800: '#1b1a17', 700: '#25231f', 600: '#302d28' },
        // EIN Akzent: gedämpfter Bernstein (Sättigung < 80 %). Bewusst KEIN
        // Blau/Lila-Glow — das ist der typische KI-Webseiten-Look.
        akzent: { 200: '#f3e2c8', 300: '#ecc489', 400: '#e0a65a', 500: '#c98b3c', 600: '#a8712d', 700: '#865923' },
        // "cyber" → neutrales Warmgrau (Alt-Verwendungen ohne Blaustich)
        cyber: { 400: '#a39b8f', 500: '#776f64' },
        signal: { rot: '#f1646c', gelb: '#f5b544', gruen: '#34d399' },
      },
      boxShadow: {
        // Weiche, mehrlagige Elevation — Apple-Materialität statt harter Glows
        'tief-1': '0 1px 2px rgba(0,0,0,0.30), 0 1px 1px rgba(0,0,0,0.20)',
        'tief-2': '0 4px 12px rgba(0,0,0,0.28), 0 1px 3px rgba(0,0,0,0.24)',
        'tief-3': '0 12px 32px rgba(0,0,0,0.34), 0 4px 10px rgba(0,0,0,0.22)',
        'tief-4': '0 24px 64px rgba(0,0,0,0.42), 0 8px 20px rgba(0,0,0,0.24)',
        // Akzent-Aura — sehr subtil, kein Neon
        'aura': '0 0 0 1px rgba(201,139,60,0.16), 0 20px 60px rgba(0,0,0,0.35)',
      },
      // Kantige Radius-Skala (Hausstil): nichts über 8px, keine weichen Kissen.
      // Überschreibt bewusst die Tailwind-Standards, damit ALLE Alt-Klassen
      // (rounded-xl/2xl/3xl) seitenweit mitziehen. rounded-full bleibt für Punkte.
      borderRadius: {
        'md': '4px',
        'lg': '4px',
        'xl': '6px',
        '2xl': '8px',
        '3xl': '8px',
        'xl2': '6px',
        '2xl2': '8px',
        '3xl2': '8px',
      },
      transitionTimingFunction: {
        sanft: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
        expressiv: 'cubic-bezier(0.16, 1, 0.3, 1)',
        praezise: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      animation: {
        'puls-langsam': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'einblenden': 'einblenden 0.6s cubic-bezier(0.16,1,0.3,1) forwards',
        'aurora-drift': 'aurora-drift 28s ease-in-out infinite',
        'band-laufen': 'band-laufen 40s linear infinite',
      },
      keyframes: {
        einblenden: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'aurora-drift': {
          '0%, 100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(2%, -2%, 0) scale(1.06)' },
        },
        'band-laufen': {
          '0%': { transform: 'translate3d(0,0,0)' },
          '100%': { transform: 'translate3d(-50%,0,0)' },
        },
      },
    },
  },
  plugins: [],
}
